import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { loadProject, check, impact, coverage, mainCheckout } from '../scripts/sdd-check.mjs';
import { buildBootstrap } from '../lib/bootstrap.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const example = path.join(here, '..', 'examples', 'user-management');

// Copy the example, apply edits { relPath: (text) => newText }, return issue codes from check().
function checkWith(edits = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-'));
  fs.cpSync(example, dir, { recursive: true });
  for (const [rel, fn] of Object.entries(edits)) {
    const p = path.join(dir, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, fn(fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''));
  }
  const project = loadProject(dir);
  const r = check(project);
  return { project, codes: [...r.errors.map(i => `E:${i.code}`), ...r.warnings.map(i => `W:${i.code}`)] };
}

const REQ = 'docs/specs/REQ-001-user-management.md';
const SCR = 'docs/basic-design/screens/SCR-001-user-list.md';
const FE = 'docs/detailed-design/frontend/FE-001-user-list.md';

test('example project is clean', () => {
  assert.deepEqual(checkWith().codes, []);
});

test('parent revision bump makes children stale', () => {
  const { codes } = checkWith({ [REQ]: t => t.replace('rev: 1', 'rev: 2') });
  assert.ok(codes.filter(c => c === 'W:stale').length >= 3, codes.join());
});

test('approved child of a draft parent breaks the approval order', () => {
  const { codes } = checkWith({ [SCR]: t => t.replace('status: approved', 'status: draft') });
  assert.ok(codes.includes('E:approval-order'));
  assert.ok(codes.includes('W:unapproved-impl'));
});

test('broken references and anchors are errors', () => {
  const { codes } = checkWith({
    [FE]: t => t.replace('related: [API-001]', 'related: [API-999]'),
    'src/web/UserListPage.jsx': t => t.replace('SCR-001#EVT-002', 'SCR-001#EVT-009'),
  });
  assert.ok(codes.includes('E:unknown-ref'));
  assert.ok(codes.includes('E:missing-anchor'));
});

test('structure errors: duplicate id, unknown type, bad parent type, missing parent, cycle', () => {
  const { codes } = checkWith({
    'docs/dup.md': () => '---\nid: REQ-001\ntitle: dup\nstatus: draft\nrev: 1\n---\n',
    'docs/x.md': () => '---\nid: XYZ-001\nstatus: draft\nrev: 1\n---\n',
    'docs/fe2.md': () => '---\nid: FE-002\nstatus: draft\nrev: 1\nparents:\n  - REQ-001@1\n---\n',
    'docs/scr2.md': () => '---\nid: SCR-002\nstatus: draft\nrev: 1\n---\n',
    'docs/c1.md': () => '---\nid: COM-X-001\nstatus: draft\nrev: 1\nuses: [COM-X-002]\n---\n',
    'docs/c2.md': () => '---\nid: COM-X-002\nstatus: draft\nrev: 1\nuses: [COM-X-001]\n---\n',
  });
  for (const c of ['E:duplicate-id', 'E:unknown-type', 'E:bad-parent-type', 'E:missing-parent', 'E:cycle']) {
    assert.ok(codes.includes(c), `${c} missing from ${codes.join()}`);
  }
});

test('impact and coverage', () => {
  const { project } = checkWith({ 'docs/specs/REQ-002.md': () => '---\nid: REQ-002\ntitle: New\nstatus: draft\nrev: 1\n---\n' });
  const r = impact(project, 'SCR-001');
  assert.deepEqual(r.docs.map(d => d.id).sort(), ['API-001', 'FE-001']);
  assert.ok(r.code.some(c => c.file === 'src/web/UserListPage.jsx'));
  assert.deepEqual(coverage(project).noDownstream.map(d => d.id), ['REQ-002']);
});

// ---------- multi-repo ----------

const multi = path.join(here, '..', 'examples', 'multi-repo');
function copyMulti() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-multi-'));
  fs.cpSync(multi, dir, { recursive: true });
  return dir;
}
const codesOf = project => {
  const r = check(project);
  return [...r.errors.map(i => `E:${i.code}`), ...r.warnings.map(i => `W:${i.code}`)];
};
const write = (p, text) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };

test('multi-repo: docs repo sees code in every sibling repo', () => {
  const dir = copyMulti();
  const project = loadProject(path.join(dir, 'app_docs'));
  assert.equal(project.mode, 'docs');
  assert.deepEqual(codesOf(project), []);
  const files = impact(project, 'SCR-001').code.map(c => c.file).sort();
  assert.deepEqual(files, ['../app_be/src/users.js', '../app_fe/src/UserListPage.jsx']);
});

test('multi-repo: a code repo checks only its own tags', () => {
  const dir = copyMulti();
  const fe = path.join(dir, 'app_fe', 'src', 'UserListPage.jsx');
  fs.writeFileSync(fe, fs.readFileSync(fe, 'utf8').replace('FE-001', 'FE-999'));
  const be = loadProject(path.join(dir, 'app_be'));
  assert.equal(be.mode, 'code');
  assert.deepEqual(codesOf(be), []);
  assert.ok(codesOf(loadProject(path.join(dir, 'app_fe'))).includes('E:unknown-tag'));
  assert.ok(codesOf(loadProject(path.join(dir, 'app_docs'))).includes('E:unknown-tag'));
});

test('multi-repo: a sibling code folder that is not checked out is a warning', () => {
  const dir = copyMulti();
  fs.rmSync(path.join(dir, 'app_fe'), { recursive: true });
  assert.deepEqual(codesOf(loadProject(path.join(dir, 'app_docs'))), ['W:missing-code-dir']);
  assert.deepEqual(codesOf(loadProject(path.join(dir, 'app_be'))), []);
});

test('multi-repo: a code repo with none of its folders in code.dirs warns', () => {
  const dir = copyMulti();
  const cfg = path.join(dir, 'app_be', '.sdd', 'config.json');
  const json = JSON.parse(fs.readFileSync(cfg, 'utf8'));
  json.code.dirs = ['../app_fe/src'];
  fs.writeFileSync(cfg, JSON.stringify(json));
  assert.deepEqual(codesOf(loadProject(path.join(dir, 'app_be'))), ['W:no-own-code']);
});

test('multi-repo: a code repo whose doc types differ from the docs repo warns', () => {
  const dir = copyMulti();
  const cfg = path.join(dir, 'app_be', '.sdd', 'config.json');
  const json = JSON.parse(fs.readFileSync(cfg, 'utf8'));
  delete json.types.BE;
  fs.writeFileSync(cfg, JSON.stringify(json));
  assert.deepEqual(codesOf(loadProject(path.join(dir, 'app_be'))), ['W:config-drift']);
});

test('multi-repo: docsDir overrides via config.local.json and SDD_DOCS_DIR', () => {
  const dir = copyMulti();
  fs.renameSync(path.join(dir, 'app_docs'), path.join(dir, 'moved_docs'));
  const be = path.join(dir, 'app_be');
  assert.throws(() => loadProject(be), /docs folder not found/);

  process.env.SDD_DOCS_DIR = path.join(dir, 'moved_docs', 'docs');
  try { assert.ok(loadProject(be).docs.has('REQ-001')); } finally { delete process.env.SDD_DOCS_DIR; }

  write(path.join(be, '.sdd', 'config.local.json'), JSON.stringify({ docsDir: '../moved_docs/docs', types: {} }));
  const project = loadProject(be);
  assert.ok(project.docs.has('REQ-001'));
  assert.ok(project.config.types.REQ, 'local file must not override rules');
  assert.deepEqual(codesOf(project), []);
});

test('multi-repo: code.dirs override via config.local.json', () => {
  const dir = copyMulti();
  fs.renameSync(path.join(dir, 'app_be', 'src'), path.join(dir, 'app_be', 'server'));
  const docs = path.join(dir, 'app_docs');
  assert.deepEqual(codesOf(loadProject(docs)), ['W:missing-code-dir']);
  write(path.join(docs, '.sdd', 'config.local.json'), JSON.stringify({ code: { dirs: ['../app_be/server', '../app_fe/src'] } }));
  assert.deepEqual(codesOf(loadProject(docs)), []);
});

test('multi-repo: a worktree elsewhere finds docs through its main checkout and is scanned itself', () => {
  const dir = copyMulti();
  const main = path.join(dir, 'app_be');
  const gitdir = path.join(main, '.git', 'worktrees', 'wt1');
  fs.mkdirSync(gitdir, { recursive: true });
  fs.writeFileSync(path.join(gitdir, 'commondir'), '../..\n');
  const wt = path.join(dir, 'far', 'away', 'wt1');
  fs.cpSync(path.join(main, '.sdd'), path.join(wt, '.sdd'), { recursive: true });
  write(path.join(wt, '.git'), `gitdir: ${gitdir}\n`);
  write(path.join(wt, 'src', 'users.js'), '// @sdd API-001\n// @sdd API-777\n');

  assert.equal(path.resolve(mainCheckout(wt)), path.resolve(main));
  const project = loadProject(wt);
  assert.ok(project.docs.has('REQ-001'));
  assert.ok(codesOf(project).includes('E:unknown-tag'), 'tags come from the worktree, not the main checkout');
  assert.ok(project.context.codeDirs.includes('src'), project.context.codeDirs.join());
  assert.ok(impact(project, 'SCR-001').code.some(c => c.file.endsWith('app_fe/src/UserListPage.jsx')));
});

test('every manifest carries the same version', async () => {
  const root = path.join(here, '..');
  const json = rel => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
  const { VERSION } = await import('../scripts/sdd-check.mjs');
  const versions = {
    'package.json': json('package.json').version,
    '.claude-plugin/plugin.json': json('.claude-plugin/plugin.json').version,
    '.claude-plugin/marketplace.json': json('.claude-plugin/marketplace.json').plugins[0].version,
    '.codex-plugin/plugin.json': json('.codex-plugin/plugin.json').version,
    '.antigravity-plugin/plugin.json': json('.antigravity-plugin/plugin.json').version,
    '.cursor-plugin/plugin.json': json('.cursor-plugin/plugin.json').version,
    'templates/project/.sdd/config.json': json('templates/project/.sdd/config.json').sddVersion,
    'examples/multi-repo/app_docs/.sdd/config.json': json('examples/multi-repo/app_docs/.sdd/config.json').sddVersion,
    'examples/multi-repo/app_be/.sdd/config.json': json('examples/multi-repo/app_be/.sdd/config.json').sddVersion,
    'scripts/sdd-check.mjs': VERSION,
  };
  for (const [file, v] of Object.entries(versions)) assert.equal(v, versions['package.json'], `${file} has ${v}`);
  assert.match(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'), new RegExp(`## ${versions['package.json'].replace(/\./g, '\\.')}`));
});

test('session-start hook prints each host\'s output shape', () => {
  const run = file => JSON.parse(execFileSync(process.execPath, [path.join(here, '..', 'hooks', file)], { encoding: 'utf8' }));
  assert.ok(run('session-start.mjs').hookSpecificOutput.additionalContext.includes('sdd-framework:sdd-specs'));
  assert.ok(run('antigravity-session-start.mjs').injectSteps[0].userMessage.includes('sdd-framework:sdd-specs'));
  assert.ok(run('cursor-session-start.mjs').additional_context.includes('"sdd-specs"'));
});

test('bootstrap embeds the entry skill without frontmatter', () => {
  const b = buildBootstrap();
  assert.ok(b.includes('# Spec-driven development (SDD)'));
  assert.ok(!b.includes('description: Spec-driven'));
  assert.ok(b.includes('sdd-framework:sdd-specs'));
  assert.ok(!buildBootstrap('bare').includes('sdd-framework:sdd-specs'));
});
