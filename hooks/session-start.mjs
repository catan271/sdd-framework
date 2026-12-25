// SessionStart hook in the common hookSpecificOutput shape (Claude Code, Codex): prints the SDD bootstrap
// as additional context. Hosts with another shape get their own <host>-session-start.mjs.
// Never fail the session over this hook.
import { buildBootstrap } from '../lib/bootstrap.mjs';

try {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: buildBootstrap() },
  }));
} catch (err) {
  process.stderr.write(`[sdd-framework] bootstrap failed: ${err.message}\n`);
}
