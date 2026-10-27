// Startup file for the cPanel "Setup Node.js App" (CloudLinux + LiteSpeed).
// Loads the secrets kept in .env next to this file — DATABASE_URL,
// SESSION_SECRET, UPLOAD_DIR, TZ — then starts the standalone Next.js server.
const fs = require("node:fs");
const path = require("node:path");

const envFile = path.join(__dirname, ".env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

// Shared hosts often export the machine name as HOSTNAME; the web server only
// needs to reach the app locally.
process.env.HOSTNAME = "127.0.0.1";

require("./server.js");
