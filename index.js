// OpenCode (V2, 2.0.4+) plugin: registers the SDD skills and injects the SDD bootstrap
// into each top-level session. Install with "plugins": ["sdd-framework@git+https://github.com/catan271/sdd-framework.git"].
import fs from 'node:fs';
import path from 'node:path';
import { SDD_HOME, MARKER, buildBootstrap } from './lib/bootstrap.mjs';

const SKILLS_DIR = path.join(SDD_HOME, 'skills');
const log = (...a) => console.error('[sdd-framework]', ...a);

function readSkills() {
  const skills = [];
  for (const entry of fs.readdirSync(SKILLS_DIR, { withFileTypes: true })) {
    const file = path.join(SKILLS_DIR, entry.name, 'SKILL.md');
    if (!entry.isDirectory() || !fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const m = text.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const meta = {};
    for (const line of (m ? m[1] : '').split(/\r?\n/)) {
      const kv = line.match(/^(\w+):\s*(.*)$/);
      if (kv) meta[kv[1]] = kv[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    }
    skills.push({ id: entry.name, name: meta.name || entry.name, description: meta.description, path: file, content: m ? m[2] : text });
  }
  return skills;
}

// Subagent (child) sessions skip the bootstrap: the parent already owns the workflow.
const childCache = new Map();
async function isChild(ctx, sessionID) {
  if (!sessionID || typeof ctx.session.get !== 'function') return false;
  if (childCache.has(sessionID)) return childCache.get(sessionID);
  try {
    const s = await ctx.session.get({ sessionID });
    const child = Boolean(s && (s.data ?? s).parentID);
    if (childCache.size > 500) childCache.clear();
    childCache.set(sessionID, child);
    return child;
  } catch {
    return false;
  }
}

async function setup(ctx) {
  if (!ctx?.skill?.transform || !ctx?.session?.hook) return; // not an OpenCode V2 host

  try {
    const skills = readSkills();
    await ctx.skill.transform(draft => {
      for (const s of skills) {
        try { draft.add(s); } catch (err) { log(`skill ${s.id} rejected:`, err); }
      }
    });
  } catch (err) {
    log('skill registration failed:', err);
  }

  let bootstrap = null;
  const inject = async event => {
    try {
      if (!event?.messages) return;
      const first = event.messages.find(m => m.role === 'user');
      if (first?.content?.some(p => p.type === 'text' && p.text?.startsWith(MARKER))) return;
      if (await isChild(ctx, event.sessionID)) return;
      bootstrap ??= buildBootstrap('opencode');
      if (first?.content) first.content.unshift({ type: 'text', text: bootstrap });
      else event.messages.push({ role: 'user', content: [{ type: 'text', text: bootstrap }] });
    } catch (err) {
      log('bootstrap injection failed:', err);
    }
  };
  for (const name of ['context', 'compaction', 'generate']) {
    try { await ctx.session.hook(name, inject); } catch (err) { log(`hook ${name} failed:`, err); }
  }
}

export default { id: 'sdd-framework', setup };
