// Versions allégées des images téléversées depuis Pages CMS, générées avant chaque build (et
// au lancement de `npm run dev`) : pour chaque image de public/projects et public/portraits,
// une copie WebP à chacune des largeurs de image-widths.json, dans public/_img (non versionné).
// Le loader de src/image-loader.ts y fait pointer les <Image> et les portraits.
//
// Une image plus petite qu’une largeur n’est jamais agrandie : le fichier existe quand même,
// à la taille d’origine, pour que le loader n’ait pas à savoir quelles largeurs existent.

import { mkdir, readdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const publicDir = path.join(root, "public");
const outDir = path.join(publicDir, "_img");
const SOURCES = ["projects", "portraits"];
const EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const QUALITY = 80;
const widths = JSON.parse(await readFile(path.join(root, "image-widths.json"), "utf8"));

async function listImages(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return listImages(full);
      return EXTENSIONS.test(entry.name) ? [full] : [];
    }),
  );
  return files.flat();
}

const mtime = (file) => stat(file).then((s) => s.mtimeMs, () => 0);

const started = Date.now();
const expected = new Set();
let generated = 0;

for (const source of SOURCES) {
  for (const file of await listImages(path.join(publicDir, source))) {
    const relative = path.relative(publicDir, file).replace(EXTENSIONS, "");
    const sourceTime = await mtime(file);
    await mkdir(path.dirname(path.join(outDir, relative)), { recursive: true });

    await Promise.all(
      widths.map(async (width) => {
        const target = path.join(outDir, `${relative}-${width}.webp`);
        expected.add(target);
        if ((await mtime(target)) >= sourceTime) return; // déjà à jour
        await sharp(file)
          .rotate() // applique l’orientation EXIF des photos de téléphone
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: QUALITY })
          .toFile(target);
        generated++;
      }),
    );
  }
}

// Les versions d’images supprimées ou renommées dans Pages CMS.
for (const file of await listImages(outDir)) {
  if (!expected.has(file)) await rm(file);
}

console.log(
  `optimize-images : ${generated} fichier(s) générés, ${expected.size - generated} déjà à jour (${((Date.now() - started) / 1000).toFixed(1)} s)`,
);
