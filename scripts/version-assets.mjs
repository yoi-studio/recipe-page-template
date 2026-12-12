#!/usr/bin/env node
// Keeps asset links fresh after you change a CSS, JS or icon file.
//
// GitHub Pages lets browsers reuse files for 10 minutes. Without a version on
// the link, a visitor right after a deploy can get the new HTML with the old
// stylesheet, and the page looks broken. Every link to assets/ therefore ends
// in ?v=<fingerprint of the file's contents>, so a changed file gets a new URL.
//
//   node scripts/version-assets.mjs           check every link (used in CI)
//   node scripts/version-assets.mjs --write   update the links after editing assets

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const write = process.argv.includes("--write");

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name.startsWith(".") || name === "node_modules") return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

const fingerprint = (path) => createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 10);

// href="…assets/x.css" or src="…assets/x.js", with or without an existing ?v=
const LINK = /((?:href|src)=")((?:\.\.\/)*assets\/[^"?#]+)(?:\?v=[^"#]*)?(")/g;

const problems = [];
let changedFiles = 0;

for (const file of htmlFiles(root)) {
  const html = readFileSync(file, "utf8");
  const rel = relative(root, file);
  const updated = html.replace(LINK, (match, before, url, after) => {
    const asset = resolve(dirname(file), url);
    if (!existsSync(asset)) {
      problems.push(`${rel}: links to ${url}, which does not exist`);
      return match;
    }
    const wanted = `${before}${url}?v=${fingerprint(asset)}${after}`;
    if (wanted !== match) problems.push(`${rel}: ${url} needs ?v=${fingerprint(asset)}`);
    return wanted;
  });
  if (write && updated !== html) {
    writeFileSync(file, updated);
    changedFiles++;
  }
}

if (write) {
  const missing = problems.filter((p) => p.includes("does not exist"));
  if (missing.length) {
    console.error(missing.map((p) => "✗ " + p).join("\n"));
    process.exit(1);
  }
  console.log(`✓ asset links up to date (${changedFiles} file(s) updated)`);
} else if (problems.length) {
  console.error(
    `✗ ${problems.length} asset link(s) out of date:\n` +
      problems.map((p) => "  - " + p).join("\n") +
      "\n  Run: node scripts/version-assets.mjs --write"
  );
  process.exit(1);
} else {
  console.log("✓ asset links up to date");
}
