// SessionStart hook for Claude Code and Codex: prints the SDD bootstrap as additional context.
// Both hosts accept the same hookSpecificOutput shape. Never fail the session over this hook.
import { buildBootstrap } from '../lib/bootstrap.mjs';

try {
  const host = process.argv.includes('--codex') ? 'codex' : 'claude';
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: buildBootstrap(host) },
  }));
} catch (err) {
  process.stderr.write(`[sdd-framework] bootstrap failed: ${err.message}\n`);
}
