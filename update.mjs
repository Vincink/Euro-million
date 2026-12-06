// Fusionne des CSV d'historique FDJ dans tirages.json (usage : node update.mjs fichier.csv ...)
import fs from "fs";
const out = "tirages.json";
let cur = []; try { cur = JSON.parse(fs.readFileSync(out, "utf8")); } catch {}
const byDate = new Map(cur.map(t => [t.d, t]));
for (const f of process.argv.slice(2)) {
  const L = fs.readFileSync(f, "latin1").trim().split(/\r?\n/);
  const sep = L[0].includes(";") ? ";" : ",";
  const H = L[0].split(sep).map(h => h.trim().toLowerCase());
  const di = H.findIndex(h => h.includes("date_de_tirage") || h === "date");
  const b = [1,2,3,4,5].map(i => H.indexOf("boule_" + i)), e = [1,2].map(i => H.indexOf("etoile_" + i));
  const gi = []; H.forEach((h, i) => { const m = h.match(/^rapport_du_rang(\d+)_euro_millions$/); if (m) gi[+m[1] - 1] = i; });
  const hasG = gi.length > 0;
  console.log(hasG ? "Colonnes de gains trouvées : " + gi.length : "Aucune colonne de gains. Colonnes du CSV : " + H.join(", "));
  const num = v => { const x = parseFloat(String(v ?? "").replace(/\s/g, "").replace(",", ".")); return isNaN(x) ? 0 : x; };
  if (di < 0 || b.includes(-1) || e.includes(-1)) { console.error("Colonnes non reconnues dans", f, H); process.exit(1); }
  for (const l of L.slice(1)) {
    const c = l.split(sep); let d = (c[di] || "").trim();
    const m = d.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m) d = `${m[3]}-${m[2]}-${m[1]}`; else if (/^\d{8}$/.test(d)) d = `${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}`;
    const n = b.map(i => +c[i]).sort((x, y) => x - y), s = e.map(i => +c[i]).sort((x, y) => x - y);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && n.every(x => x >= 1 && x <= 50) && s.every(x => x >= 1 && x <= 12)) byDate.set(d, hasG ? { d, n, e: s, g: Array.from({ length: 13 }, (_, k) => gi[k] === undefined ? 0 : num(c[gi[k]])) } : { ...(byDate.get(d) || {}), d, n, e: s });
  }
}
const all = [...byDate.values()].sort((a, b) => b.d.localeCompare(a.d));
fs.writeFileSync(out, JSON.stringify(all));
console.log(all.length, "tirages");
