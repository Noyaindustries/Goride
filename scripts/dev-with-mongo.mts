import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

const root = resolve(import.meta.dirname, "..");
const envPath = resolve(root, ".env");

async function run(cmd: string, args: string[], env: NodeJS.ProcessEnv) {
  await new Promise<void>((resolvePromise, reject) => {
    const child = spawn(cmd, args, {
      cwd: root,
      env,
      stdio: "inherit",
      shell: true,
    });
    child.on("exit", (code) =>
      code === 0 ? resolvePromise() : reject(new Error(`${cmd} exited ${code}`))
    );
  });
}

const mongod = await MongoMemoryServer.create({
  binary: { version: "6.0.16" },
});
const uri = mongod.getUri("goride");

writeFileSync(envPath, `DATABASE_URL="${uri}"\n`, "utf8");
console.log(`MongoDB dev démarré : ${uri}`);

const env = { ...process.env, DATABASE_URL: uri };

await run("npx", ["prisma", "db", "push"], env);
await run("npx", ["tsx", "prisma/seed.ts"], env);

console.log("Base initialisée. Lancement de Next.js (Turbopack)…");

const next = spawn("npx", ["next", "dev", "--turbopack"], {
  cwd: root,
  env,
  stdio: "inherit",
  shell: true,
});

const shutdown = async () => {
  next.kill();
  await mongod.stop();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
