// SessionStart hook for Antigravity's native hooks.json: injects the SDD bootstrap as a startup step.
// Never fail the session over this hook.
import { buildBootstrap } from '../lib/bootstrap.mjs';

try {
  process.stdout.write(JSON.stringify({ injectSteps: [{ userMessage: buildBootstrap() }] }));
} catch (err) {
  process.stderr.write(`[sdd-framework] bootstrap failed: ${err.message}\n`);
}
