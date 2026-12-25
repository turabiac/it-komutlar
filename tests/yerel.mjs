// Yerel önizleme: gerçek worker.js ve _headers, Access taklidi, bellekte veritabanı. node tests/yerel.mjs [port]
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../worker.js";

const port = Number(process.argv[2] || 8788), site = new URL("../site/", import.meta.url), s = Math.floor(Date.now() / 1000);
const cift = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", cift.publicKey)), kid: "k" };
globalThis.fetch = async () => Response.json({ keys: [jwk] });
const b = x => Buffer.from(x).toString("base64url");
const g = b('{"alg":"RS256","kid":"k"}') + "." + b(JSON.stringify({ aud: "a", iss: "https://yerel", email: "yerel@example.com", exp: s + 86400 }));
const token = g + "." + b(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cift.privateKey, new TextEncoder().encode(g))));
const db = new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
const hazir = (q, p = []) => ({ bind: (...a) => hazir(q, a), first: async () => db.prepare(q).get(...p) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(q).run(...p).changes) } }) });
const TUR = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png" };
const env = { TEAM_DOMAIN: "yerel", POLICY_AUD: "a", ALLOWED_EMAIL: "yerel@example.com", DB: { prepare: hazir } };
const basliklar = Object.fromEntries(readFileSync(new URL("_headers", site), "utf8").split("\n").filter(x => /^ {2}\S/.test(x)).map(x => x.trim().split(/: (.*)/s).slice(0, 2)));
delete basliklar["Strict-Transport-Security"];
createServer(async (q, c) => {
  const yol = q.url.split("?")[0], girisli = /oturum=1/.test(q.headers.cookie || "");
  if (yol === "/cdn-cgi/access/logout") return c.writeHead(302, { "Set-Cookie": "oturum=; Max-Age=0; Path=/", Location: "/" }).end();
  if (yol.startsWith("/hesap/")) {   // Access taklidi: giriş sayfası kodu sormadan çerezi verir, API girişsiz 401 döner
    if (yol !== "/hesap/giris" && !girisli) return c.writeHead(401).end();
    const parca = []; for await (const p of q) parca.push(p);
    const y = await worker.fetch(new Request(`http://localhost:${port}${q.url}`, { method: q.method, headers: { ...q.headers, "Cf-Access-Jwt-Assertion": token }, body: parca.length ? Buffer.concat(parca) : undefined }), env);
    const h = Object.fromEntries(y.headers); delete h["strict-transport-security"];
    if (yol === "/hesap/giris") h["Set-Cookie"] = "oturum=1; Path=/";
    return c.writeHead(y.status, h).end(Buffer.from(await y.arrayBuffer()));
  }
  const ad = yol.slice(1) || "index.html", u = new URL(ad, site);
  if (!u.href.startsWith(site.href) || ad === "_headers" || !existsSync(u)) return c.writeHead(404).end();
  c.writeHead(200, { ...basliklar, "Content-Type": TUR[ad.split(".").pop()] || "application/octet-stream" }).end(readFileSync(u));
}).listen(port, "127.0.0.1", () => console.log("http://localhost:" + port));
