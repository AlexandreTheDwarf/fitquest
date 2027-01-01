import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { createHash } from "node:crypto"

const paths = readdirSync("dist", { recursive: true })
  .map((p) => p.replaceAll("\\", "/"))
  .filter((p) => p !== "sw.js" && statSync("dist/" + p).isFile())
  .sort()
const template = readFileSync("scripts/sw.js", "utf8")
const hash = createHash("sha256").update(template)
for (const file of paths) hash.update(file).update(readFileSync("dist/" + file))
writeFileSync(
  "dist/sw.js",
  template
    .replace("__FILES__", JSON.stringify(paths))
    .replace("__REVISION__", hash.digest("hex").slice(0, 16)),
)
console.log(paths.length + " fichiers dans le cache FitQuest")
