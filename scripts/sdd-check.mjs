#!/usr/bin/env node
// sdd-check: structural checks and traceability queries for SDD docs.
// Zero dependencies. Every project rule comes from <project>/.sdd/config.json,
// so adapting the framework to a project never requires editing this file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '0.1.1';

const USAGE = `sdd-check ${VERSION}
Usage: node sdd-check.mjs <command> [ID] [--root <dir>] [--json]

Commands:
  check          errors and warnings in docs and @sdd code tags (exit 1 on errors)
  impact <ID>    docs and code files that depend on <ID>, directly or indirectly
  trace <ID>     what <ID> derives from, what depends on it, and the code tagged with it
  coverage       docs nothing builds on yet, and code-required docs without @sdd tags
  version        print the checker version

--root defaults to the nearest folder (upward from the current one) holding .sdd/config.json.

Multi-repo: docsDir and code.dirs may point into sibling repos ("../app_docs/docs",
"../app_be/src"). A repo whose docs folder is elsewhere checks only the tags in its own
folders. Paths can be overridden in .sdd/config.local.json (gitignored: "docsDir",
"code.dirs"), and the docs folder also with the SDD_DOCS_DIR environment variable. In a git worktree, relative paths that don't exist
are retried from the main checkout.`;

const STATUSES = ['draft', 'review', 'approved', 'deprecated'];
const ID_RE = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+$/;
const REF_RE = /^([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)(?:#([A-Za-z0-9_-]+))?(?:@(\d+))?$/;
const DEFAULT_CODE = {
  dirs: ['src'],
  exclude: ['node_modules', '.git', 'dist', 'build', 'out', 'target', 'vendor', 'coverage'],
  extensions: ['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.vue', '.svelte', '.py', '.java', '.kt', '.cs',
    '.go', '.rb', '.php', '.rs', '.swift', '.dart', '.sql', '.html', '.css', '.scss', '.yaml', '.yml'],
  tag: '@sdd',
};

// ---------- loading ----------

export function findRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.sdd', 'config.json'))) return dir;
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

const configFile = dir => path.join(dir, '.sdd', 'config.json');
const hasConfig = dir => fs.existsSync(configFile(dir));
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const codeConfig = code => ({ ...DEFAULT_CODE, ...(code || {}) });
const norm = p => { try { p = fs.realpathSync(p); } catch { p = path.resolve(p); } return process.platform === 'win32' ? p.toLowerCase() : p; };
// Path of `child` inside `parent`, or null when it is outside.
const inside = (child, parent) => {
  const r = path.relative(norm(parent), norm(child));
  return r.startsWith('..') || path.isAbsolute(r) ? null : r;
};

// Every repo has a full config. docsDir and code.dirs are relative to the repo and may point
// into sibling repos ("../app_docs/docs", "../app_be/src").
export function loadConfig(root) {
  const file = configFile(root);
  const cfg = readJson(file);
  if (!cfg.types || typeof cfg.types !== 'object') throw new Error(`${file}: "types" is required`);
  return {
    docsDir: cfg.docsDir || 'docs',
    approvalRule: cfg.approvalRule === 'warn' ? 'warn' : 'error',
    types: cfg.types,
    code: codeConfig(cfg.code),
  };
}

// Inside a git worktree, .git is a file pointing into the main checkout's .git folder.
// Returns the main checkout's folder, or null when `dir` is not a linked worktree.
export function mainCheckout(dir) {
  const dotgit = path.join(dir, '.git');
  try { if (!fs.statSync(dotgit).isFile()) return null; } catch { return null; }
  const m = fs.readFileSync(dotgit, 'utf8').match(/^gitdir:\s*(.+)$/m);
  if (!m) return null;
  const gitdir = path.resolve(dir, m[1].trim());
  const commondir = path.join(gitdir, 'commondir');
  const common = fs.existsSync(commondir)
    ? path.resolve(gitdir, fs.readFileSync(commondir, 'utf8').trim())
    : path.resolve(gitdir, '..', '..');
  return path.basename(common) === '.git' ? path.dirname(common) : null; // submodules are not worktrees
}

// Local overrides (gitignored) may only change paths, never rules.
function readLocal(dir) {
  const file = path.join(dir, '.sdd', 'config.local.json');
  if (!fs.existsSync(file)) return {};
  const { docsDir, code } = readJson(file);
  return { docsDir, codeDirs: code?.dirs };
}

// A configured path, relative to the repo. In a worktree, a path that doesn't exist next to
// the worktree is retried from the main checkout.
function resolveFrom(bases, p) {
  const candidates = bases.map(b => path.resolve(b, p));
  return candidates.find(c => fs.existsSync(c)) ?? candidates[0];
}

// Key-order-independent JSON, to compare configs.
const canonical = v => (Array.isArray(v) ? `[${v.map(canonical).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`
    : JSON.stringify(v));

// Frontmatter subset: `key: scalar`, `key: [a, b]`, or `key:` followed by `  - item` lines.
export function parseFrontmatter(text) {
  const m = text.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return null;
  const data = {};
  let listKey = null;
  for (const raw of m[1].split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '');
    if (!line.trim()) continue;
    const item = line.match(/^\s+-\s*(.*)$/);
    if (item && listKey) { data[listKey].push(unquote(item[1])); continue; }
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const [, key, value] = kv;
    listKey = null;
    if (value === '') { data[key] = []; listKey = key; }
    else if (value.startsWith('[') && value.endsWith(']')) {
      data[key] = value.slice(1, -1).split(',').map(s => unquote(s)).filter(Boolean);
    } else data[key] = unquote(value);
  }
  return { data, bodyStart: m[0].length };
}

const unquote = s => s.trim().replace(/^(['"])(.*)\1$/, '$2');
const asList = v => (v == null ? [] : Array.isArray(v) ? v : [v]);

function walk(dir, onFile, exclude = []) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || exclude.includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, onFile, exclude);
    else if (e.isFile()) onFile(p);
  }
}

// A repo either owns the docs (docsDir is inside it) or is a code repo whose docsDir points
// into the docs repo ("../app_docs/docs"). Either way its code.dirs may point into sibling repos.
//   docs  checks every doc and every tag it can see
//   code  checks every doc, but only the tags in its own folders
// Paths in results are relative to `base`, the repo the checker runs in.
export function loadProject(start) {
  const base = path.resolve(start);
  const config = loadConfig(base);
  const issues = [];
  const add = (level, code, file, msg, extra = {}) => issues.push({ level, code, file, msg, ...extra });
  const rel = p => path.relative(base, p).split(path.sep).join('/') || '.';

  const bases = [base, mainCheckout(base)].filter(Boolean);
  const pickLocal = key => {
    for (const b of bases) { const v = readLocal(b)[key]; if (v) return { base: b, value: v }; }
    return null;
  };

  // Docs folder: SDD_DOCS_DIR, then config.local.json, then config.json.
  const localDocs = pickLocal('docsDir');
  const docsPath = process.env.SDD_DOCS_DIR ? path.resolve(process.env.SDD_DOCS_DIR)
    : localDocs ? path.resolve(localDocs.base, localDocs.value)
      : resolveFrom(bases, config.docsDir);
  const mode = bases.some(b => inside(docsPath, b) != null) ? 'docs' : 'code';
  if (mode === 'code' && !fs.existsSync(docsPath)) {
    throw new Error(`docs folder not found: ${docsPath}. Fix "docsDir", or override it in .sdd/config.local.json or SDD_DOCS_DIR.`);
  }

  // Code folders. Folders inside this repo (or inside its main checkout, when this is a
  // worktree) are scanned here and marked as this repo's own.
  const localCode = pickLocal('codeDirs');
  const dirs = localCode ? localCode.value.map(d => path.resolve(localCode.base, d))
    : config.code.dirs.map(d => resolveFrom(bases, d));
  const sources = [];
  for (const dir of dirs) {
    const own = bases.find(b => inside(dir, b) != null);
    if (own) { sources.push({ dir: path.join(base, inside(dir, own)), self: true }); continue; }
    if (!fs.existsSync(dir)) {
      if (mode === 'docs') add('warning', 'missing-code-dir', rel(dir), 'code folder not found (is that repo checked out?), so its @sdd tags are not checked');
      continue;
    }
    sources.push({ dir, self: false });
  }

  if (mode === 'code') {
    if (!sources.some(s => s.self)) add('warning', 'no-own-code', '.sdd/config.json', 'code.dirs lists no folder in this repo, so none of its code is checked');
    // Each repo carries a full copy of the config; the docs repo's copy is the reference.
    const docsRepo = findRoot(docsPath);
    if (docsRepo && !bases.some(b => inside(docsRepo, b) === '')) {
      const ref = loadConfig(docsRepo);
      if (canonical(ref.types) !== canonical(config.types) || ref.approvalRule !== config.approvalRule) {
        add('warning', 'config-drift', '.sdd/config.json', `doc types or approvalRule differ from ${rel(configFile(docsRepo))}; copy them from the docs repo`);
      }
    }
  }

  const docs = new Map();
  walk(docsPath, file => {
    if (!file.endsWith('.md')) return;
    const text = fs.readFileSync(file, 'utf8');
    const fm = parseFrontmatter(text);
    if (!fm) return; // index pages and free-form notes carry no frontmatter
    const f = rel(file);
    const { data } = fm;
    if (!data.id) return add('warning', 'no-id', f, 'frontmatter without an id; the checker ignores this file');
    const id = data.id;
    if (!ID_RE.test(id)) return add('error', 'bad-id', f, `"${id}" is not a valid ID (PREFIX-NNN)`);
    const type = id.split('-')[0];
    if (!config.types[type]) return add('error', 'unknown-type', f, `prefix "${type}" is not in .sdd/config.json types`, { id });
    if (docs.has(id)) return add('error', 'duplicate-id', f, `${id} is also defined in ${docs.get(id).file}`, { id });
    const refs = {};
    for (const kind of ['parents', 'uses', 'related']) {
      refs[kind] = [];
      for (const r of asList(data[kind])) {
        const rm = String(r).match(REF_RE);
        if (!rm) { add('error', 'bad-ref', f, `${kind}: "${r}" is not ID[#ANCHOR][@REV]`, { id }); continue; }
        refs[kind].push({ id: rm[1], anchor: rm[2] || null, rev: rm[3] ? Number(rm[3]) : null, raw: String(r) });
      }
    }
    docs.set(id, {
      id, type, file: f, title: data.title || '', status: data.status, rev: Number(data.rev),
      rawRev: data.rev, body: text.slice(fm.bodyStart), ...refs,
    });
  });

  const tags = [];
  for (const src of sources) {
    const tagRe = new RegExp(`${config.code.tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+([^\\n]*)`, 'g');
    walk(src.dir, file => {
      if (!config.code.extensions.includes(path.extname(file))) return;
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      lines.forEach((line, i) => {
        for (const m of line.matchAll(tagRe)) {
          for (const tok of m[1].split(/[\s,]+/)) {
            const rm = tok.match(REF_RE);
            if (!rm) break; // refs end at the first token that is not one
            tags.push({ id: rm[1], anchor: rm[2] || null, raw: tok, tag: config.code.tag, self: src.self, file: rel(file), line: i + 1 });
          }
        }
      });
    }, config.code.exclude);
  }
  return {
    root: base, mode, docsPath, config, docs, tags, issues,
    context: { mode, docsDir: rel(docsPath), codeDirs: sources.map(s => rel(s.dir)) },
  };
}

// ---------- check ----------

const hasAnchor = (doc, anchor) => new RegExp(`(^|[^A-Za-z0-9_-])${anchor}([^A-Za-z0-9_-]|$)`).test(doc.body);

export function check(project) {
  const { config, docs, tags } = project;
  const issues = [...project.issues];
  const add = (level, code, doc, msg) => issues.push({ level, code, file: doc.file, id: doc.id, msg });

  for (const doc of docs.values()) {
    const t = config.types[doc.type];
    if (!STATUSES.includes(doc.status)) add('error', 'bad-status', doc, `status "${doc.status ?? ''}" must be one of ${STATUSES.join(', ')}`);
    if (!Number.isInteger(doc.rev) || doc.rev < 1) add('error', 'bad-rev', doc, `rev "${doc.rawRev ?? ''}" must be a whole number >= 1`);
    if (t.requireParent && doc.parents.length === 0) add('error', 'missing-parent', doc, `${doc.type} docs need at least one parent (${(t.parents || []).join(', ')})`);

    for (const kind of ['parents', 'uses', 'related']) {
      for (const ref of doc[kind]) {
        const target = docs.get(ref.id);
        if (!target) { add('error', 'unknown-ref', doc, `${kind}: ${ref.raw} does not exist`); continue; }
        if (ref.anchor && !hasAnchor(target, ref.anchor)) add('error', 'missing-anchor', doc, `${kind}: ${ref.anchor} not found in ${ref.id}`);
        if (kind === 'parents' && t.parents && !t.parents.includes(target.type)) {
          add('error', 'bad-parent-type', doc, `${doc.type} cannot have a ${target.type} parent (allowed: ${t.parents.join(', ') || 'none'})`);
        }
        if (kind === 'related') continue;
        if (kind === 'parents' && ref.rev == null) add('warning', 'unpinned', doc, `parent ${ref.id} has no @rev pin, so changes to it go unnoticed`);
        if (ref.rev != null && Number.isInteger(target.rev)) {
          if (ref.rev < target.rev) add('warning', 'stale', doc, `based on ${ref.id}@${ref.rev}, but ${ref.id} is now rev ${target.rev}: review this doc, then update the pin`);
          if (ref.rev > target.rev) add('error', 'bad-pin', doc, `pins ${ref.id}@${ref.rev}, but ${ref.id} is only rev ${target.rev}`);
        }
        if (doc.status === 'approved' && target.status !== 'approved' && target.status !== 'deprecated') {
          add(config.approvalRule, 'approval-order', doc, `approved while ${kind === 'parents' ? 'parent' : 'used doc'} ${ref.id} is ${target.status}`);
        }
        if (target.status === 'deprecated' && doc.status !== 'deprecated') add('warning', 'deprecated-ref', doc, `${kind}: ${ref.id} is deprecated`);
      }
    }
  }

  // Cycles over parents + uses
  const state = new Map();
  const visit = (id, stack) => {
    state.set(id, 1);
    const doc = docs.get(id);
    for (const ref of [...doc.parents, ...doc.uses]) {
      if (!docs.has(ref.id)) continue;
      if (state.get(ref.id) === 1) {
        const cycle = [...stack.slice(stack.indexOf(ref.id)), ref.id].join(' -> ');
        issues.push({ level: 'error', code: 'cycle', file: doc.file, id, msg: `dependency cycle: ${cycle}` });
      } else if (!state.has(ref.id)) visit(ref.id, [...stack, ref.id]);
    }
    state.set(id, 2);
  };
  for (const id of docs.keys()) if (!state.has(id)) visit(id, [id]);

  // From a code repo, report only that repo's tags; the docs repo checks the others.
  for (const tag of tags.filter(t => project.mode !== 'code' || t.self)) {
    const at = { file: tag.file, line: tag.line };
    const target = docs.get(tag.id);
    if (!target) { issues.push({ level: 'error', code: 'unknown-tag', ...at, msg: `${tag.tag} ${tag.raw}: ${tag.id} does not exist` }); continue; }
    if (tag.anchor && !hasAnchor(target, tag.anchor)) issues.push({ level: 'error', code: 'missing-anchor', ...at, msg: `${tag.tag} ${tag.raw}: ${tag.anchor} not found in ${tag.id}` });
    if (target.status === 'deprecated') issues.push({ level: 'warning', code: 'deprecated-tag', ...at, msg: `${tag.id} is deprecated but still tagged in code` });
    else if (target.status !== 'approved') issues.push({ level: 'warning', code: 'unapproved-impl', ...at, msg: `code implements ${tag.id}, which is ${target.status}, not approved` });
  }

  return {
    errors: issues.filter(i => i.level === 'error'),
    warnings: issues.filter(i => i.level === 'warning'),
  };
}

// ---------- graph queries ----------

function dependents(docs) {
  const map = new Map([...docs.keys()].map(id => [id, []]));
  for (const doc of docs.values()) {
    for (const ref of [...doc.parents, ...doc.uses]) map.get(ref.id)?.push({ id: doc.id, rev: ref.rev });
  }
  return map;
}

function bfs(start, next) {
  const seen = new Map([[start, 0]]);
  const out = [];
  const queue = [start];
  while (queue.length) {
    const id = queue.shift();
    for (const n of next(id)) {
      if (seen.has(n.id)) continue;
      seen.set(n.id, seen.get(id) + 1);
      out.push({ ...n, depth: seen.get(id) + 1, via: id });
      queue.push(n.id);
    }
  }
  return out;
}

const summary = (docs, id) => {
  const d = docs.get(id);
  return { id, title: d.title, status: d.status, rev: d.rev, file: d.file };
};

function codeFor(tags, ids) {
  const files = new Map();
  for (const t of tags) {
    if (!ids.has(t.id)) continue;
    const key = t.file;
    if (!files.has(key)) files.set(key, { file: t.file, lines: [], refs: new Set() });
    if (!files.get(key).lines.includes(t.line)) files.get(key).lines.push(t.line);
    files.get(key).refs.add(t.raw);
  }
  return [...files.values()].map(f => ({ file: f.file, lines: f.lines, refs: [...f.refs] }));
}

function requireDoc(docs, id) {
  const bare = String(id || '').split(/[#@]/)[0];
  if (!docs.has(bare)) throw new Error(id ? `${bare} does not exist` : 'an ID is required');
  return bare;
}

export function impact(project, rawId) {
  const { docs, tags } = project;
  const id = requireDoc(docs, rawId);
  const deps = dependents(docs);
  const docsOut = bfs(id, x => deps.get(x)).map(n => ({ ...summary(docs, n.id), depth: n.depth, via: n.via }));
  return { target: summary(docs, id), docs: docsOut, code: codeFor(tags, new Set([id, ...docsOut.map(d => d.id)])) };
}

export function trace(project, rawId) {
  const { docs, tags } = project;
  const id = requireDoc(docs, rawId);
  const up = bfs(id, x => [...docs.get(x).parents, ...docs.get(x).uses].filter(r => docs.has(r.id)))
    .map(n => ({ ...summary(docs, n.id), depth: n.depth, via: n.via }));
  const { docs: down } = impact(project, id);
  return { target: summary(docs, id), upstream: up, downstream: down, code: codeFor(tags, new Set([id])) };
}

export function coverage(project) {
  const { config, docs, tags } = project;
  // Docs of a type other types derive from (REQ, SCR by default) should have something below them.
  // Types implemented in code (code: true) are covered by their @sdd tags instead.
  const parentTypes = new Set(Object.values(config.types).flatMap(t => t.parents || []));
  const hasChild = new Set([...docs.values()].flatMap(d => d.parents.map(r => r.id)));
  const tagged = new Set(tags.map(t => t.id));
  const live = [...docs.values()].filter(d => d.status !== 'deprecated');
  return {
    noDownstream: live.filter(d => parentTypes.has(d.type) && !config.types[d.type].code && !hasChild.has(d.id))
      .map(d => summary(docs, d.id)),
    notImplemented: live.filter(d => config.types[d.type].code && !tagged.has(d.id)).map(d => summary(docs, d.id)),
  };
}

// ---------- CLI ----------

const fmtIssue = i => `${i.level === 'error' ? 'ERROR' : 'WARN '} [${i.code}] ${i.file}${i.line ? `:${i.line}` : ''}${i.id ? ` (${i.id})` : ''}: ${i.msg}`;
const fmtDoc = d => `${d.depth ? '  ' : ''}${d.id} [${d.status} r${d.rev}] ${d.title}  (${d.file})${d.depth > 1 ? `  via ${d.via}` : ''}`;
const fmtCode = c => `  ${c.file}:${c.lines.join(',')}  ${c.refs.join(' ')}`;

function printText(cmd, r, ctx) {
  const out = [];
  if (ctx.mode === 'code' || ctx.docsDir.startsWith('..') || ctx.codeDirs.some(d => d.startsWith('..'))) {
    out.push(`[${ctx.mode} repo] docs: ${ctx.docsDir}; code: ${ctx.codeDirs.join(', ') || '(none)'}`);
  }
  if (cmd === 'check') {
    for (const i of [...r.errors, ...r.warnings]) out.push(fmtIssue(i));
    out.push(`${r.errors.length} error(s), ${r.warnings.length} warning(s)`);
  } else if (cmd === 'impact') {
    out.push(`Impact of ${fmtDoc(r.target)}`, 'Docs:');
    out.push(...(r.docs.length ? r.docs.map(fmtDoc) : ['  (none)']), 'Code:');
    out.push(...(r.code.length ? r.code.map(fmtCode) : ['  (none)']));
  } else if (cmd === 'trace') {
    out.push(`Trace of ${fmtDoc(r.target)}`, 'Derives from:');
    out.push(...(r.upstream.length ? r.upstream.map(fmtDoc) : ['  (none)']), 'Depended on by:');
    out.push(...(r.downstream.length ? r.downstream.map(fmtDoc) : ['  (none)']), 'Code tagged with it:');
    out.push(...(r.code.length ? r.code.map(fmtCode) : ['  (none)']));
  } else if (cmd === 'coverage') {
    out.push('Nothing derived from it yet:', ...(r.noDownstream.length ? r.noDownstream.map(d => fmtDoc({ ...d, depth: 1 })) : ['  (none)']));
    out.push('Not tagged in code:', ...(r.notImplemented.length ? r.notImplemented.map(d => fmtDoc({ ...d, depth: 1 })) : ['  (none)']));
  }
  console.log(out.join('\n'));
}

function main(argv) {
  const args = [];
  let root = null;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--json') json = true;
    else if (argv[i] === '--root') root = argv[++i];
    else args.push(argv[i]);
  }
  const [cmd, id] = args;
  if (cmd === 'version') return console.log(VERSION), 0;
  if (!['check', 'impact', 'trace', 'coverage'].includes(cmd)) return console.error(USAGE), 2;

  const projectRoot = root ? path.resolve(root) : findRoot(process.cwd());
  if (!projectRoot || !fs.existsSync(path.join(projectRoot, '.sdd', 'config.json'))) {
    console.error('No .sdd/config.json found. Run this inside an SDD project, or pass --root.');
    return 2;
  }
  let result;
  let project;
  try {
    project = loadProject(projectRoot);
    result = cmd === 'check' ? check(project) : cmd === 'coverage' ? coverage(project)
      : cmd === 'impact' ? impact(project, id) : trace(project, id);
  } catch (err) {
    console.error(`sdd-check: ${err.message}`);
    return 2;
  }
  if (json) console.log(JSON.stringify({ version: VERSION, command: cmd, context: project.context, ...result }, null, 2));
  else printText(cmd, result, project.context);
  return cmd === 'check' && result.errors.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
