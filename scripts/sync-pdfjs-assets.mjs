import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const srcBase = path.join(root, "node_modules", "pdfjs-dist");
const destBase = path.join(root, "public", "vendor", "pdfjs");

if (!fs.existsSync(srcBase)) {
  console.log("[sync-pdfjs-assets] pdfjs-dist not installed; skipping.");
  process.exit(0);
}

fs.mkdirSync(destBase, { recursive: true });
fs.copyFileSync(
  path.join(srcBase, "legacy", "build", "pdf.mjs"),
  path.join(destBase, "pdf.mjs")
);
fs.copyFileSync(
  path.join(srcBase, "legacy", "build", "pdf.worker.min.mjs"),
  path.join(destBase, "pdf.worker.min.mjs")
);

for (const dir of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  const srcDir = path.join(srcBase, dir);
  const destDir = path.join(destBase, dir);
  if (!fs.existsSync(srcDir)) continue;
  fs.cpSync(srcDir, destDir, { recursive: true });
}

console.log("[sync-pdfjs-assets] Synced worker, cmaps, standard_fonts, wasm, and iccs to public/vendor/pdfjs/");
