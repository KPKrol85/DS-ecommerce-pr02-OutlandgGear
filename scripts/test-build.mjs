import { spawnSync } from "node:child_process";
import { lstatSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const buildTestDirectory = path.join(root, "tests", "build");

function* discoverTests(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* discoverTests(entryPath);
    } else if (entry.isFile() && entry.name.endsWith(".test.mjs")) {
      yield entryPath;
    }
  }
}

function runBuildTests() {
  let testFiles;
  try {
    if (!lstatSync(buildTestDirectory).isDirectory()) {
      throw new Error("Expected a regular directory.");
    }
    testFiles = [...discoverTests(buildTestDirectory)].sort();
  } catch (error) {
    console.error(
      `Could not read build tests in ${buildTestDirectory}: ${error.message}`,
    );
    return 1;
  }

  if (testFiles.length === 0) {
    console.error("No .test.mjs files found in tests/build/.");
    return 1;
  }

  const { error, status, signal } = spawnSync(
    process.execPath,
    ["--test", ...testFiles],
    {
      cwd: root,
      stdio: "inherit",
    },
  );
  if (error) {
    console.error(`Could not start the Node.js build test runner: ${error.message}`);
    return 1;
  }
  if (signal) {
    console.error(`The Node.js build test runner was terminated by ${signal}.`);
  }
  return status ?? 1;
}

process.exitCode = runBuildTests();
