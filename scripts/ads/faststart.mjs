// Place l'index d'un MP4 (la boîte « moov ») au début du fichier, pour que la lecture démarre tout de suite dans un
// navigateur ou une application de messagerie, sans attendre la fin du téléchargement. Blender écrit l'index à la fin.
// Usage : node scripts/ads/faststart.mjs <fichier.mp4> [autre.mp4 …]   (le fichier est réécrit sur place)
import { readFileSync, writeFileSync } from "node:fs";

const CONTENEURS = new Set(["moov", "trak", "mdia", "minf", "stbl"]);

function boites(buf, debut, fin) {
  const liste = [];
  let o = debut;
  while (o + 8 <= fin) {
    let taille = buf.readUInt32BE(o);
    let entete = 8;
    if (taille === 1) { taille = Number(buf.readBigUInt64BE(o + 8)); entete = 16; }
    if (taille === 0) taille = fin - o;
    if (taille < entete || o + taille > fin) throw new Error(`boîte illisible à l'octet ${o}`);
    liste.push({ type: buf.toString("latin1", o + 4, o + 8), debut: o, taille, entete });
    o += taille;
  }
  return liste;
}

// Décale de `ecart` octets toutes les adresses d'images (tables stco et co64) rangées dans l'index.
function decaler(moov, debut, fin, ecart) {
  for (const b of boites(moov, debut, fin)) {
    if (CONTENEURS.has(b.type)) decaler(moov, b.debut + b.entete, b.debut + b.taille, ecart);
    else if (b.type === "stco") {
      const n = moov.readUInt32BE(b.debut + 12);
      for (let i = 0; i < n; i++) {
        const p = b.debut + 16 + 4 * i;
        const v = moov.readUInt32BE(p) + ecart;
        if (v > 0xffffffff) throw new Error("adresse trop grande pour stco");
        moov.writeUInt32BE(v, p);
      }
    } else if (b.type === "co64") {
      const n = moov.readUInt32BE(b.debut + 12);
      for (let i = 0; i < n; i++) {
        const p = b.debut + 16 + 8 * i;
        moov.writeBigUInt64BE(moov.readBigUInt64BE(p) + BigInt(ecart), p);
      }
    }
  }
}

export function faststart(fichier) {
  const buf = readFileSync(fichier);
  const haut = boites(buf, 0, buf.length);
  const moov = haut.find((b) => b.type === "moov");
  const mdat = haut.find((b) => b.type === "mdat");
  if (!moov || !mdat) throw new Error(`${fichier} : ni index ni images, ce n'est pas un MP4 lisible`);
  if (moov.debut < mdat.debut) return false; // déjà en tête
  const index = Buffer.from(buf.subarray(moov.debut, moov.debut + moov.taille));
  decaler(index, moov.entete, index.length, moov.taille);
  const avant = haut.filter((b) => b.debut < mdat.debut && b.type !== "free");
  const apres = haut.filter((b) => b.debut >= mdat.debut && b.type !== "moov");
  // Les boîtes « free » d'avant les images disparaissent : leur taille est retirée du décalage.
  const retire = haut.filter((b) => b.debut < mdat.debut && b.type === "free").reduce((s, b) => s + b.taille, 0);
  if (retire) decaler(index, moov.entete, index.length, -retire);
  const part = (b) => buf.subarray(b.debut, b.debut + b.taille);
  writeFileSync(fichier, Buffer.concat([...avant.map(part), index, ...apres.map(part)]));
  return true;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const fichiers = process.argv.slice(2);
  if (!fichiers.length) { console.error("Usage : node scripts/ads/faststart.mjs <fichier.mp4> […]"); process.exit(1); }
  for (const f of fichiers) console.log(faststart(f) ? `${f} : index placé au début` : `${f} : index déjà au début`);
}
