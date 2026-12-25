// Builds the always-on SDD context that every agent adapter injects at session start.
// One source for all hosts, so Claude Code, Codex, OpenCode, Antigravity and Cursor see the same rules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SDD_HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VERSION = JSON.parse(fs.readFileSync(path.join(SDD_HOME, 'package.json'), 'utf8')).version;
export const MARKER = '<sdd-framework>';

const stripFrontmatter = text => text.replace(/^﻿?---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');

// skillNames: how the host names plugin skills. 'namespaced' (sdd-framework:sdd-specs) or 'bare' (sdd-specs).
export function buildBootstrap(skillNames = 'namespaced') {
  const skill = stripFrontmatter(fs.readFileSync(path.join(SDD_HOME, 'skills', 'sdd', 'SKILL.md'), 'utf8')).trim();
  const skillRef = skillNames === 'bare' ? '"sdd-specs"' : '"sdd-framework:sdd-specs"';
  return `${MARKER}
SDD framework ${VERSION} is installed. SDD_HOME (templates, checker, CHANGELOG): ${SDD_HOME}
The entry skill "sdd" is below and already loaded; don't load it again. Load the other SDD skills by name when it routes you there (for example ${skillRef}).

${skill}
</sdd-framework>`;
}
