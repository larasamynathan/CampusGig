// server/tests/runAll.js
const { spawnSync } = require("child_process");
const path = require("path");

const tests = [
  "auth.test.js",
  "phase4.test.js",
  "phase5.test.js",
  "phase6.test.js",
  "phase7.test.js",
  "phase8.test.js",
  "phase9.test.js",
  "phase10.test.js",
  "studentDiscovery.test.js",
  "settings.test.js",
];

let failed = 0;

for (const file of tests) {
  const fullPath = path.join(__dirname, file);
  console.log(`\n▶ Running ${file}...`);
  const result = spawnSync(process.execPath, [fullPath], { stdio: "inherit" });
  if (result.status !== 0) {
    failed += 1;
    console.error(`✖ ${file} exited with code ${result.status}`);
  }
}

console.log(`\nSummary: ${tests.length - failed}/${tests.length} test suites passed.`);
process.exit(failed > 0 ? 1 : 0);
