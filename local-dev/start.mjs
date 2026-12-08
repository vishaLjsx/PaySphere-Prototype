// Starts a local MongoDB, the backend and the website. Stop with Ctrl+C.
// Data is kept in .paysphere-data in your home folder.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server";

const root = fileURLToPath(new URL("..", import.meta.url));
// Outside the project: MongoDB fails to start on Windows when its folder path is very long.
const dbPath = join(homedir(), ".paysphere-data");
const MONGO_PORT = 27019; // must match MONGODB_URI in .env
mkdirSync(dbPath, { recursive: true });

// Transfers use transactions, which MongoDB only supports in a replica set.
console.log("Starting MongoDB (the first run may download it)...");
const mongo = await MongoMemoryReplSet.create({
  replSet: { name: "rs0", count: 1, ip: "127.0.0.1", storageEngine: "wiredTiger" },
  instanceOpts: [{ port: MONGO_PORT, dbPath, storageEngine: "wiredTiger" }],
});
if (mongo.servers[0].instanceInfo.port !== MONGO_PORT) {
  await mongo.stop({ doCleanup: false });
  throw new Error(`Port ${MONGO_PORT} is already in use`);
}

// The caller's PORT must not leak into the backend, which uses 3000.
const { PORT, ...env } = process.env;
const children = [];
const run = (name, folder, args) => {
  const child = spawn(process.execPath, args, { cwd: join(root, folder), env });
  const log = (data) => String(data).trimEnd().split(/\r?\n/).forEach((l) => console.log(`[${name}] ${l}`));
  child.stdout.on("data", log);
  child.stderr.on("data", log);
  child.on("exit", (code) => log(`stopped (code ${code})`));
  children.push(child);
};

run("api", "backend", ["server.js"]);
run("web", "frontend", ["node_modules/vite/bin/vite.js", "--port", "5173", "--strictPort"]);

let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  children.forEach((c) => c.kill());
  await mongo.stop({ doCleanup: false });
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
