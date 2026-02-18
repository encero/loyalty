#!/usr/bin/env node
import { execSync } from "node:child_process";
import * as readline from "node:readline";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((res) => rl.question(q, res));

function run(fn, args = "{}") {
  try {
    execSync(`npx convex run ${fn} '${args}'`, { stdio: "inherit" });
  } catch {
    process.exitCode = 1;
  }
}

const commands = {
  "reset-password": async () => {
    const username = await ask("Username: ");
    const newPassword = await ask("New password: ");
    if (!username || !newPassword) { console.log("Aborted."); return; }
    run("cleanup:resetPassword", JSON.stringify({ username, newPassword }));
  },
  "delete-anonymous": async () => {
    const confirm = await ask("Delete ALL anonymous users and their data? [y/N] ");
    if (confirm.toLowerCase() !== "y") { console.log("Aborted."); return; }
    run("cleanup:deleteAnonymousUsers");
  },
  "generate-invites": async () => {
    const count = await ask("How many invite codes? [1] ");
    run("inviteCodes:create", JSON.stringify({ count: Number(count) || 1 }));
  },
};

const cmd = process.argv[2];

if (!cmd || !commands[cmd]) {
  console.log("Usage: node cli.mjs <command>\n");
  console.log("Commands:");
  console.log("  reset-password     Reset a user's password");
  console.log("  delete-anonymous   Delete all anonymous users and their data");
  console.log("  generate-invites   Generate invite codes");
  rl.close();
  process.exit(cmd ? 1 : 0);
}

await commands[cmd]();
rl.close();
