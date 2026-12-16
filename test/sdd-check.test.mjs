import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProject, check, impact, coverage } from '../scripts/sdd-check.mjs';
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
    'src/web/UserListPage.jsx': t => t.replace('SCR-001#EVT-2', 'SCR-001#EVT-9'),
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

test('every manifest carries the same version', async () => {
  const root = path.join(here, '..');
  const json = rel => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
  const { VERSION } = await import('../scripts/sdd-check.mjs');
  const versions = {
    'package.json': json('package.json').version,
    '.claude-plugin/plugin.json': json('.claude-plugin/plugin.json').version,
    '.claude-plugin/marketplace.json': json('.claude-plugin/marketplace.json').plugins[0].version,
    '.codex-plugin/plugin.json': json('.codex-plugin/plugin.json').version,
    'templates/project/.sdd/config.json': json('templates/project/.sdd/config.json').sddVersion,
    'scripts/sdd-check.mjs': VERSION,
  };
  for (const [file, v] of Object.entries(versions)) assert.equal(v, versions['package.json'], `${file} has ${v}`);
  assert.match(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'), new RegExp(`## ${versions['package.json'].replace(/\./g, '\\.')}`));
});

test('bootstrap embeds the entry skill without frontmatter', () => {
  const b = buildBootstrap('claude');
  assert.ok(b.includes('# Spec-driven development (SDD)'));
  assert.ok(!b.includes('description: Spec-driven'));
  assert.ok(b.includes('sdd-framework:sdd-specs'));
});
