// sessionStart hook for Cursor: adds the SDD bootstrap to the conversation's initial system context.
// Never fail the session over this hook.
import { buildBootstrap } from '../lib/bootstrap.mjs';

try {
  process.stdout.write(JSON.stringify({ additional_context: buildBootstrap('bare') }));
} catch (err) {
  process.stderr.write(`[sdd-framework] bootstrap failed: ${err.message}\n`);
}
