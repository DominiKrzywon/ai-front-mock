import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));

for (const script of ["typecheck", "check"]) {
  const result = spawnSync(`npm run ${script}`, { cwd: projectRoot, encoding: "utf8", shell: true });
  if (result.status !== 0) {
    console.error(`npm run ${script} failed.`);
    process.stderr.write(result.stdout ?? "");
    process.stderr.write(result.stderr ?? "");
    if (result.error) console.error(result.error.message);
    process.exit(2);
  }
}

console.log("{}");
