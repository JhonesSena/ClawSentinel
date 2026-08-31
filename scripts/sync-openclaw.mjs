#!/usr/bin/env node
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const bin = process.env.OPENCLAW_BIN || "openclaw";
const apiUrl = (process.env.CLAW_SENTINEL_API_URL || "http://localhost:8080").replace(/\/$/, "");
const apiKey = process.env.CLAW_SENTINEL_API_KEY;

if (!apiKey) {
  console.error("CLAW_SENTINEL_API_KEY is required");
  process.exit(1);
}

async function runJson(args) {
  try {
    const { stdout } = await execFileAsync(bin, args, { maxBuffer: 10 * 1024 * 1024 });
    return JSON.parse(stdout);
  } catch (error) {
    return {
      error: true,
      command: [bin, ...args].join(" "),
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

const snapshot = {
  collectedAt: new Date().toISOString(),
  source: "openclaw-cli",
  agents: await runJson(["agents", "list", "--json"]),
  bindings: await runJson(["agents", "bindings", "--json"]),
  sessions: await runJson(["sessions", "--all-agents", "--json"]),
};

const response = await fetch(`${apiUrl}/v1/snapshots/openclaw`, {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "x-clawsentinel-key": apiKey,
  },
  body: JSON.stringify(snapshot),
});

if (!response.ok) {
  console.error(`ClawSentinel returned ${response.status}: ${await response.text()}`);
  process.exit(1);
}

console.log(JSON.stringify(await response.json(), null, 2));
