// build.mjs — gabung CSS + seed + engine + UI menjadi SATU fail HTML luar talian
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");

const required = ["src/index.template.html", "src/styles.css", "src/seed.js", "src/engine.js", "src/ui.js"];
for (const f of required) {
  if (!existsSync(join(root, f))) {
    console.error("TIADA: " + f);
    process.exit(1);
  }
}

let html = read("src/index.template.html");
const parts = {
  "/*INLINE_CSS*/": read("src/styles.css"),
  "/*INLINE_SEED*/": read("src/seed.js"),
  "/*INLINE_ENGINE*/": read("src/engine.js"),
  "/*INLINE_UI*/": read("src/ui.js"),
};
for (const [k, v] of Object.entries(parts)) {
  if (!html.includes(k)) {
    console.error("Placeholder hilang dalam template: " + k);
    process.exit(1);
  }
  html = html.split(k).join(v);
}

const out = join(root, "e-training-ipgkda.html");
writeFileSync(out, html, "utf8");

const banned = ["MCP", "Claude"];
for (const b of banned) {
  const hits = html.split(new RegExp(b, "gi")).length - 1;
  if (hits > 0) console.warn("AMARAN: '" + b + "' muncul " + hits + " kali dalam binaan akhir");
}

console.log("Dibina: " + out);
console.log("Saiz: " + (Buffer.byteLength(html, "utf8") / 1024).toFixed(1) + " KB");
