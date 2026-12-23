// Kilidin ve kayıt API'sinin testi: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../worker.js";

const TAKIM = "takim.example", AUD = "aud-1", EPOSTA = "sahip@example.com", SITE = "https://komut.example";
const cift = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const yabanci = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", cift.publicKey)), kid: "k1" };
globalThis.fetch = async u => { assert.equal(String(u), `https://${TAKIM}/cdn-cgi/access/certs`); return Response.json({ keys: [jwk] }); };

const b64 = x => Buffer.from(x).toString("base64url");
async function token(degis = {}, bas = {}, ozel = cift.privateKey) {
  const s = Math.floor(Date.now() / 1000);
  const g = b64(JSON.stringify({ alg: "RS256", kid: "k1", ...bas })) + "." + b64(JSON.stringify({ aud: [AUD], iss: "https://" + TAKIM, email: EPOSTA, exp: s + 600, nbf: s - 5, ...degis }));
  return g + "." + b64(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", ozel, new TextEncoder().encode(g))));
}
function ortam() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  const hazir = (sql, p = []) => ({ bind: (...a) => hazir(sql, a), first: async () => db.prepare(sql).get(...p) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...p).changes) } }) });
  return { TEAM_DOMAIN: TAKIM, POLICY_AUD: AUD, ALLOWED_EMAIL: EPOSTA, DB: { prepare: hazir } };
}
const YOLLAR = ["/hesap/durum", "/hesap/giris", "/hesap/baska"];
const iste = (env, yol, t, o = {}) => worker.fetch(new Request(SITE + yol, { ...o, headers: { ...(t && { "Cf-Access-Jwt-Assertion": t }), ...o.headers } }), env);
const yaz = (env, t, g, h = {}) => iste(env, "/hesap/durum", t, { method: "PUT", body: typeof g === "string" ? g : JSON.stringify(g), headers: { Origin: SITE, "Content-Type": "application/json", ...h } });

test("geçersiz her token hesap bölümünde 403 alır, okuyamaz ve yazamaz", async () => {
  const s = Math.floor(Date.now() / 1000), iyi = await token();
  const kotu = {
    yok: null, bozuk: "a.b.c", imzasiz: iyi.split(".").slice(0, 2).join(".") + ".", yabanciAnahtar: await token({}, {}, yabanci.privateKey), algNone: await token({}, { alg: "none" }), bilinmeyenKid: await token({}, { kid: "zz" }),
    suresiGecmis: await token({ exp: s - 1 }), suresiz: await token({ exp: undefined }), ileriTarihli: await token({ nbf: s + 3600 }), baskaUygulama: await token({ aud: ["baska"] }), baskaTakim: await token({ iss: "https://x.example" }), baskaEposta: await token({ email: "biri@example.com" }), epostasiz: await token({ email: undefined }),
    govdesiDegismis: [iyi.split(".")[0], b64(JSON.stringify({ aud: [AUD], iss: "https://" + TAKIM, email: EPOSTA, exp: s + 9999 })), iyi.split(".")[2]].join("."),
  };
  for (const [ad, t] of Object.entries(kotu)) for (const yol of YOLLAR) {
    const y = await iste(ortam(), yol, t);
    assert.equal(y.status, 403, ad + " " + yol);
    assert.equal(await y.text(), "Forbidden");
  }
  for (const [ad, t] of Object.entries(kotu)) {
    const env = ortam();
    assert.equal((await yaz(env, t, { rev: 0, veri: { fav: ["sfc"], own: [] } })).status, 403, ad);
    assert.equal((await (await iste(env, "/hesap/durum", iyi)).json()).rev, 0, ad);
  }
});

test("ayar eksikse doğru token da geçmez", async () => {
  for (const ad of ["TEAM_DOMAIN", "POLICY_AUD", "ALLOWED_EMAIL"]) assert.equal((await iste({ ...ortam(), [ad]: "" }, "/hesap/durum", await token())).status, 403, ad);
});

test("giriş yapan sahibi sayfaya döner, hesap yanıtı önbelleğe girmez", async () => {
  const y = await iste(ortam(), "/hesap/giris", await token({ email: EPOSTA.toUpperCase() }));
  assert.equal(y.status, 302);
  assert.equal(y.headers.get("Location"), "/?giris=1");
  assert.match(y.headers.get("Content-Security-Policy"), /default-src 'none'/);
  assert.equal(y.headers.get("Cache-Control"), "private, no-store");
});

test("kayıt: ilk yazma, güncelleme, çatışma", async () => {
  const env = ortam(), t = await token(), k = { id: "own-1", t: "Deneme", c: "hostname", s: "cmd", k: "ag", fazla: "atilir" };
  assert.deepEqual(await (await iste(env, "/hesap/durum", t)).json(), { rev: 0, veri: { fav: [], own: [] } });
  assert.deepEqual(await (await yaz(env, t, { rev: 0, veri: { fav: ["sfc"], own: [k] } })).json(), { rev: 1 });
  assert.deepEqual(await (await yaz(env, t, { rev: 1, veri: { fav: ["sfc", "quser"], own: [k] } })).json(), { rev: 2 });
  for (const eski of [0, 1]) {
    const c = await yaz(env, t, { rev: eski, veri: { fav: [], own: [] } });
    assert.equal(c.status, 409);
    const g = await c.json();
    assert.equal(g.rev, 2);
    assert.deepEqual(g.veri.fav, ["sfc", "quser"]);
    assert.equal(g.veri.own[0].fazla, undefined);
  }
});

test("kayıt: yabancı kaynak ve bozuk veri reddedilir", async () => {
  const env = ortam(), t = await token(), iyi = { rev: 0, veri: { fav: [], own: [] } };
  assert.equal((await yaz(env, t, iyi, { Origin: "https://kotu.example" })).status, 400);
  assert.equal((await yaz(env, t, iyi, { "Content-Type": "text/plain" })).status, 400);
  assert.equal((await yaz(env, t, "{")).status, 400);
  assert.equal((await yaz(env, t, { rev: 0, veri: { fav: [1], own: [] } })).status, 400);
  assert.equal((await yaz(env, t, { rev: 0, veri: { fav: [], own: [{ id: "a", t: "b", c: "x".repeat(8001) }] } })).status, 400);
  assert.equal((await yaz(env, t, "x".repeat(600 * 1024))).status, 413);
  assert.equal((await iste(env, "/hesap/durum", t, { method: "DELETE" })).status, 405);
  assert.equal((await iste(env, "/hesap/baska", t)).status, 404);
});

test("hesap dışındaki yollar token'la bile veri vermez", async () => {
  for (const yol of ["/yok", "/hesap", "/hesapdurum", "/api/durum", "/hesap%2Fdurum", "/HESAP/durum"]) assert.equal((await iste(ortam(), yol, await token())).status, 404, yol);
});
