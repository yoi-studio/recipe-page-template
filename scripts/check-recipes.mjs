#!/usr/bin/env node
// Checks that every recipe page agrees with itself.
//
// A recipe page repeats some values so that readers and recipe-saving apps can
// find them before JavaScript runs (<title>, share tags, JSON-LD). This script
// fails if those copies drift apart. No dependencies: run `node scripts/check-recipes.mjs`.

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const recipesDir = join(root, "recipes");
const errors = [];

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const one = (html, re) => {
  const m = html.match(re);
  return m ? decode(m[1]) : null;
};

const listItems = (html, dataList) => {
  const m = html.match(new RegExp(`<(?:ul|ol)[^>]*data-list="${dataList}"[^>]*>([\\s\\S]*?)</(?:ul|ol)>`));
  if (!m) return null;
  return [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((x) => decode(x[1]));
};

function expectEqual(file, label, a, b) {
  const sa = JSON.stringify(a);
  const sb = JSON.stringify(b);
  if (sa !== sb) errors.push(`${file}: ${label} differ\n    page: ${sa}\n    meta: ${sb}`);
}

const slugs = existsSync(recipesDir)
  ? readdirSync(recipesDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  : [];

for (const slug of slugs) {
  const file = `recipes/${slug}/index.html`;
  const path = join(root, file);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");

  const ldRaw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!ldRaw) {
    errors.push(`${file}: missing <script type="application/ld+json"> block`);
    continue;
  }
  let ld;
  try {
    ld = JSON.parse(ldRaw[1]);
  } catch (e) {
    errors.push(`${file}: JSON-LD is not valid JSON (${e.message})`);
    continue;
  }

  const h1 = one(html, /<h1[^>]*>([\s\S]*?)<\/h1>/);
  expectEqual(file, "<h1> and <title>", h1, one(html, /<title>([\s\S]*?)<\/title>/));
  expectEqual(file, "<h1> and og:title", h1, one(html, /<meta property="og:title" content="([^"]*)"/));
  expectEqual(file, "<h1> and JSON-LD name", h1, ld.name);

  const desc = one(html, /<meta name="description" content="([^"]*)"/);
  expectEqual(file, "description and og:description", desc, one(html, /<meta property="og:description" content="([^"]*)"/));
  expectEqual(file, "description and JSON-LD description", desc, ld.description);

  const canonical = one(html, /<link rel="canonical" href="([^"]*)"/);
  expectEqual(file, "canonical and og:url", canonical, one(html, /<meta property="og:url" content="([^"]*)"/));
  expectEqual(file, "canonical and JSON-LD url", canonical, ld.url);
  if (!canonical || !canonical.endsWith(`/recipes/${slug}/`)) {
    errors.push(`${file}: canonical URL should end with /recipes/${slug}/ (got ${canonical})`);
  }

  expectEqual(file, "ingredient list and JSON-LD recipeIngredient", listItems(html, "ingredients"), ld.recipeIngredient);
  expectEqual(
    file,
    "step list and JSON-LD recipeInstructions",
    listItems(html, "steps"),
    (ld.recipeInstructions || []).map((s) => (typeof s === "string" ? s : s.text))
  );
}

if (!slugs.length) errors.push("no recipes found in recipes/");

if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n` + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log(`✓ ${slugs.length} recipe page(s) consistent: ${slugs.join(", ")}`);
