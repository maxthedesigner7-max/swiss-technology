// Startup file for the cPanel "Setup Node.js App" (CloudLinux + LiteSpeed).
// Loads the secrets kept in .env next to this file — DATABASE_URL,
// SESSION_SECRET, UPLOAD_DIR, TZ — then starts the standalone Next.js server.
const fs = require("node:fs");
const path = require("node:path");
const { parseEnv } = require("node:util");

// .env wins over the environment LiteSpeed starts us with. process.loadEnvFile
// would skip variables that are already set — which silently kept the
// server's own TZ (US time) instead of Asia/Dubai.
const envFile = path.join(__dirname, ".env");
if (fs.existsSync(envFile)) Object.assign(process.env, parseEnv(fs.readFileSync(envFile, "utf8")));

// Shared hosts often export the machine name as HOSTNAME; the web server only
// needs to reach the app locally.
process.env.HOSTNAME = "127.0.0.1";

// CloudLinux hides /etc/os-release from accounts, so Prisma can't detect the
// OS and looks for a Debian engine. Point it at the bundled CloudLinux 9 one.
const engine = path.join(__dirname, "node_modules/.prisma/client/libquery_engine-rhel-openssl-3.0.x.so.node");
if (!process.env.PRISMA_QUERY_ENGINE_LIBRARY && fs.existsSync(engine)) {
  process.env.PRISMA_QUERY_ENGINE_LIBRARY = engine;
}

// The host has 128 cores and Prisma's engine starts one worker thread per
// core, which runs the account into its process limit: queries then hang
// waiting for threads that can't be created. A small shop needs very few.
process.env.TOKIO_WORKER_THREADS ??= "2";
process.env.UV_THREADPOOL_SIZE ??= "4";

require("./server.js");
