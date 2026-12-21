import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const root = new URL("../public/", import.meta.url);
const html = readFileSync(new URL("index.html", root), "utf8");

test("every local asset referenced by index.html exists", () => {
  const refs = new Set();
  for (const m of html.matchAll(/(?:src|href)="(\/[^"#?]*)"/g)) refs.add(m[1]);
  for (const m of html.matchAll(/(?:srcset|imagesrcset)="([^"]+)"/g)) m[1].split(",").forEach((p) => refs.add(p.trim().split(" ")[0]));
  const css = readFileSync(new URL("assets/css/main.css", root), "utf8");
  for (const m of css.matchAll(/url\((\/[^)]+)\)/g)) refs.add(m[1]);
  assert.ok(refs.size > 10);
  for (const r of refs) {
    if (r === "/") continue;
    assert.ok(existsSync(new URL("." + r, root)), `missing ${r}`);
  }
});

test("both supplied photos are used on the page", () => {
  assert.match(html, /saif-portrait-707\.(webp|avif)/);
  assert.match(html, /saif-secondary-725\.(webp|avif)/);
});

test("CSP hash matches the inline head script", () => {
  const headers = readFileSync(new URL("_headers", root), "utf8");
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(inline.length, 1);
  const hash = createHash("sha256").update(inline[0]).digest("base64");
  assert.ok(headers.includes(`'sha256-${hash}'`), "update the sha256 in public/_headers");
});

test("every translatable key has an Arabic translation", () => {
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(new URL("assets/js/i18n.js", root), "utf8"), ctx);
  const ar = ctx.window.I18N.ar;
  const keys = new Set([...html.matchAll(/data-i18n(?:-alt|-aria)?="([^"]+)"/g)].map((m) => m[1]));
  for (const k of keys) assert.ok(ar[k], `no Arabic for ${k}`);
  for (const k of Object.keys(ctx.window.I18N.en)) assert.ok(ar[k], `no Arabic for ${k}`);
  for (const cat of ctx.window.I18N.skills) for (const [, tag] of cat.items) assert.ok(ctx.window.I18N.skillTagsAr[tag], `no Arabic tag ${tag}`);
});

test("ids referenced by in-page links exist", () => {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(m[1]), `#${m[1]} missing`);
});

test("no projects section and no old-site leftovers", () => {
  assert.doesNotMatch(html, /id="(projects|work|case-studies)"/i);
  const files = readdirSync(new URL("assets/img/", root));
  assert.deepEqual(files.filter((f) => /space|profile|social-preview/.test(f)), []);
});

test("services are the four merged items and the name has no trailing dot", () => {
  const titles = [...html.matchAll(/data-i18n="svc\.t\d">([^<]+)</g)].map((m) => m[1]);
  assert.deepEqual(titles, ["Full-Stack &amp; Web Development", "Mobile App Development", "AI Integration &amp; Automation", "Custom Software Solutions"]);
  assert.doesNotMatch(html, /Alsadeq<span>\.<\/span>/);
});
