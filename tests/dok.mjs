// PowerShell denetimi için bütün komutların her kipteki halini JSON olarak yazar: node tests/dok.mjs dok.json [en]
import { writeFileSync } from "node:fs";
import { KOMUTLAR } from "../site/komutlar.js";
import { hazirla } from "../site/cekirdek.js";
if (process.argv[3] === "en") (await import("../site/en.js")).uygula();
const satir = [];
for (const k of KOMUTLAR) for (const kip of ["yerel", "uzak", "liste"]) {
  const h = hazirla(k, kip, {});
  if (h.kabuk === "ps" && (kip === "yerel" || h.sarili)) satir.push({ id: k.id, kip, metin: h.metin });
}
writeFileSync(process.argv[2], "\ufeff" + JSON.stringify(satir));
