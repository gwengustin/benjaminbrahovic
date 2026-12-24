import path from "node:path";
import sharp from "sharp";

// Proportions (largeur / hauteur) d’une image de public/, lues au build : la mosaïque d’un
// projet place chaque image sans la recadrer, dès son affichage, sans attendre son chargement.
export async function imageRatio(publicPath: string): Promise<number> {
  const file = path.join(process.cwd(), "public", decodeURIComponent(publicPath));
  const { width = 1, height = 1, orientation = 1 } = await sharp(file).metadata();
  // orientations EXIF 5 à 8 : photo tournée d’un quart de tour à l’affichage
  const [w, h] = orientation >= 5 ? [height, width] : [width, height];
  return w / h;
}
