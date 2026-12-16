#!/usr/bin/env node
// sdd-check: structural checks and traceability queries for SDD docs.
// Zero dependencies. Every project rule comes from <project>/.sdd/config.json,
// so adapting the framework to a project never requires editing this file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '0.1.0';

const USAGE = `sdd-check ${VERSION}
Usage: node sdd-check.mjs <command> [ID] [--root <dir>] [--json]

Commands:
  check          errors and warnings in docs and @sdd code tags (exit 1 on errors)
  impact <ID>    docs and code files that depend on <ID>, directly or indirectly
  trace <ID>     what <ID> derives from, what depends on it, and the code tagged with it
  coverage       docs nothing builds on yet, and code-required docs without @sdd tags
  version        print the checker version

--root defaults to the nearest folder (upward from the current one) holding .sdd/config.json.`;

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

export function loadConfig(root) {
  const file = path.join(root, '.sdd', 'config.json');
  const cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!cfg.types || typeof cfg.types !== 'object') throw new Error(`${file}: "types" is required`);
  return {
    docsDir: cfg.docsDir || 'docs',
    approvalRule: cfg.approvalRule === 'warn' ? 'warn' : 'error',
    types: cfg.types,
    code: { ...DEFAULT_CODE, ...(cfg.code || {}) },
  };
}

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

export function loadProject(root) {
  const config = loadConfig(root);
  const issues = [];
  const docs = new Map();
  const rel = p => path.relative(root, p).split(path.sep).join('/');
  const add = (level, code, file, msg, extra = {}) => issues.push({ level, code, file, msg, ...extra });

  walk(path.join(root, config.docsDir), file => {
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
  const tagRe = new RegExp(`${config.code.tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+([^\\n]*)`, 'g');
  for (const d of config.code.dirs) {
    walk(path.join(root, d), file => {
      if (!config.code.extensions.includes(path.extname(file))) return;
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      lines.forEach((line, i) => {
        for (const m of line.matchAll(tagRe)) {
          for (const tok of m[1].split(/[\s,]+/)) {
            const rm = tok.match(REF_RE);
            if (!rm) break; // refs end at the first token that is not one
            tags.push({ id: rm[1], anchor: rm[2] || null, raw: tok, file: rel(file), line: i + 1 });
          }
        }
      });
    }, config.code.exclude);
  }
  return { root, config, docs, tags, issues };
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

  for (const tag of tags) {
    const at = { file: tag.file, line: tag.line };
    const target = docs.get(tag.id);
    if (!target) { issues.push({ level: 'error', code: 'unknown-tag', ...at, msg: `${config.code.tag} ${tag.raw}: ${tag.id} does not exist` }); continue; }
    if (tag.anchor && !hasAnchor(target, tag.anchor)) issues.push({ level: 'error', code: 'missing-anchor', ...at, msg: `${config.code.tag} ${tag.raw}: ${tag.anchor} not found in ${tag.id}` });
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

function printText(cmd, r) {
  const out = [];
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
  try {
    const project = loadProject(projectRoot);
    result = cmd === 'check' ? check(project) : cmd === 'coverage' ? coverage(project)
      : cmd === 'impact' ? impact(project, id) : trace(project, id);
  } catch (err) {
    console.error(`sdd-check: ${err.message}`);
    return 2;
  }
  if (json) console.log(JSON.stringify({ version: VERSION, command: cmd, ...result }, null, 2));
  else printText(cmd, result);
  return cmd === 'check' && result.errors.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
