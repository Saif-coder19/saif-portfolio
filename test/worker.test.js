import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { handleContact, validate, isConfigured } from "../src/worker.js";

const URL_ = "https://saif-portfolio.example.workers.dev/api/contact";
const good = { name: "Test Person", email: "someone@example.com", message: "Hello there, this is a test.", elapsed: 9000 };
const post = (body, headers = {}) => new Request(URL_, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: "https://saif-portfolio.example.workers.dev", "CF-Connecting-IP": String(Math.random()), ...headers },
  body: JSON.stringify(body)
});
const env = { RESEND_API_KEY: "re_test" };

test("GET reports whether the form is configured", async () => {
  assert.deepEqual(await (await handleContact(new Request(URL_), {})).json(), { enabled: false });
  assert.deepEqual(await (await handleContact(new Request(URL_), env)).json(), { enabled: true });
});

test("validation accepts emails containing the letter s (old regex bug)", () => {
  assert.equal(validate({ ...good, email: "saif.s@gmail.com" }).email, "saif.s@gmail.com");
  assert.ok(validate({ ...good, email: "bad" }).error);
  assert.ok(validate({ ...good, name: "a\nBcc: x@y.z" }).error);
  assert.ok(validate({ ...good, message: "hi" }).error);
});

test("rejects foreign origins and bad content types", async () => {
  assert.equal((await handleContact(post(good, { Origin: "https://evil.example" }), env)).status, 403);
  const r = new Request(URL_, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "x" });
  assert.equal((await handleContact(r, env)).status, 415);
  assert.equal((await handleContact(new Request(URL_, { method: "PUT" }), env)).status, 405);
});

test("honeypot and too-fast submissions never send email", async () => {
  let called = 0;
  const f = async () => { called++; return new Response("{}", { status: 200 }); };
  assert.equal((await handleContact(post({ ...good, website: "spam" }), env, f)).status, 200);
  assert.equal((await handleContact(post({ ...good, elapsed: 300 }), env, f)).status, 400);
  assert.equal(called, 0);
});

test("returns 503 (never fake success) when secrets are missing", async () => {
  const res = await handleContact(post(good), {});
  assert.equal(res.status, 503);
  assert.equal((await res.json()).ok, undefined);
});

test("sends through Resend and reports provider failures", async () => {
  let sent;
  const ok = async (url, init) => { sent = { url, body: JSON.parse(init.body), auth: init.headers.Authorization }; return new Response("{}", { status: 200 }); };
  const res = await handleContact(post(good), env, ok);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(sent.url, "https://api.resend.com/emails");
  assert.deepEqual(sent.body.to, ["saif.nizam2013@gmail.com"]);
  assert.equal(sent.body.reply_to, good.email);
  assert.equal(sent.auth, "Bearer re_test");
  assert.equal(sent.body.from, "Saif Portfolio <onboarding@resend.dev>");
  const fail = async () => new Response("{}", { status: 422 });
  assert.equal((await handleContact(post(good), env, fail)).status, 502);
});

test("rate limits repeated submissions from one IP", async () => {
  const f = async () => new Response("{}", { status: 200 });
  let last;
  for (let i = 0; i < 7; i++) last = await handleContact(post(good, { "CF-Connecting-IP": "1.2.3.4" }), env, f);
  assert.equal(last.status, 429);
});

test("non-API paths are served from static assets", async () => {
  const env2 = { ASSETS: { fetch: async () => new Response("asset") } };
  const res = await worker.fetch(new Request("https://x.dev/"), env2);
  assert.equal(await res.text(), "asset");
  assert.ok(isConfigured(env));
});

test("Pages Function delegates to the same handler", async () => {
  const { onRequest } = await import("../functions/api/contact.js");
  const res = await onRequest({ request: new Request(URL_), env: {} });
  assert.deepEqual(await res.json(), { enabled: false });
});
