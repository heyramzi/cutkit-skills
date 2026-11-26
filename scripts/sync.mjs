#!/usr/bin/env node
// Copies every skill file getcutkit.com/skills.md links to into skills/, and drops files it no
// longer links. The site is the source: edit the skills there, never here.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const SITE = "https://getcutkit.com";
const ROOT = join(import.meta.dirname, "..", "skills");
const LINK = /https:\/\/getcutkit\.com\/skills\/([a-z0-9-]+\/[A-Za-z0-9_./-]+\.md)/g;

async function get(url) {
  const res = await fetch(url, { headers: { "user-agent": "cutkit-skills-sync" } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
}

const index = await get(`${SITE}/skills.md`);
const paths = [...new Set([...index.matchAll(LINK)].map((m) => m[1]))].sort();
if (!paths.some((p) => p.endsWith("/SKILL.md"))) throw new Error("skills.md links no SKILL.md.");

for (const path of paths) {
  const file = join(ROOT, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, await get(`${SITE}/skills/${path}`));
}

const keep = new Set(paths);
for (const entry of readdirSync(ROOT, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = relative(ROOT, join(entry.parentPath, entry.name));
  if (!keep.has(path)) rmSync(join(ROOT, path));
}
console.log(`Synced ${paths.length} files:\n${paths.join("\n")}`);
