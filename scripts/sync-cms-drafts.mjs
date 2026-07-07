import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

function runGit(args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function runGitInherit(args) {
  execFileSync("git", args, { stdio: "inherit" });
}

export function syncCmsDrafts() {
  try {
    runGitInherit(["fetch", "origin", "--prune"]);
  } catch (error) {
    console.warn(
      "Could not fetch from origin. Draft sync skipped:",
      error instanceof Error ? error.message : error
    );
    return { ok: false, reason: "fetch_failed" };
  }

  let remoteBranches = [];
  try {
    remoteBranches = runGit(["branch", "-r", "--list", "origin/cms/*"])
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.replace(/^origin\//, ""));
  } catch {
    remoteBranches = [];
  }

  const synced = [];

  for (const branch of remoteBranches) {
    try {
      runGitInherit(["fetch", "origin", `${branch}:${branch}`, "--force"]);
      synced.push(branch);
      console.log(`Synced draft branch ${branch}`);
    } catch (error) {
      console.warn(
        `Could not sync ${branch}:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  try {
    runGitInherit(["fetch", "origin", "main"]);
    runGitInherit(["merge", "--ff-only", "origin/main"]);
    console.log("Updated local main from origin/main");
  } catch (error) {
    console.warn(
      "Could not fast-forward main (local changes may exist):",
      error instanceof Error ? error.message : error
    );
  }

  if (synced.length === 0) {
    console.log("No GitHub CMS draft branches to sync.");
  }

  return { ok: true, synced };
}

const isDirectRun =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  syncCmsDrafts();
}
