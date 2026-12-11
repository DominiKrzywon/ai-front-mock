import { readFileSync } from "node:fs";

const { tool_input: toolInput } = JSON.parse(readFileSync(0, "utf8"));
const command = toolInput?.command ?? "";
const pushCommands = command.matchAll(/(?:^|[;&|\n])\s*git\s+push(?=\s|$)([^;&|\n]*)/gi);
const forceFlag = /(?:^|\s)(?:--force|-[nquv]*f[nquv]*|"--force"|"-f"|'--force'|'-f')(?=\s|$)/;

for (const [, args] of pushCommands) {
  if (forceFlag.test(args.split(/\s--(?:\s|$)/, 1)[0])) {
    console.error("Blocked git push --force (-f). Use --force-with-lease when a guarded force push is intended.");
    process.exit(2);
  }
}
