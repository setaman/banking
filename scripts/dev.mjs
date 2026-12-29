/**
 * `npm run dev`: starts `next dev` and makes it flush Turbopack's filesystem
 * cache before exiting. Without this, stopping the server shortly after a
 * compile loses the cache and the next start is cold.
 *
 * The flag is internal to Next. If an upgrade drops it, the only effect is
 * slower restarts.
 */
import { createRequire } from "node:module";

process.env.__NEXT_DEV_WAIT_FOR_TURBOPACK_SHUTDOWN ??= "1";

// Next's CLI reads process.argv; extra arguments (e.g. `-p 3111`) pass through.
process.argv.splice(2, 0, "dev");
createRequire(import.meta.url)("next/dist/bin/next");
