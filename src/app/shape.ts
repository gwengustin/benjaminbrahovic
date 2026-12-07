import path from "node:path";
import sharp from "sharp";

export type Shape = "portrait" | "landscape";

// Format d’une image de public/, lu au build : la galerie cadre chaque image selon son format
// dès son affichage, sans attendre qu’elle soit chargée pour le découvrir.
export async function imageShape(publicPath: string): Promise<Shape> {
  const file = path.join(process.cwd(), "public", decodeURIComponent(publicPath));
  const { width = 1, height = 1, orientation = 1 } = await sharp(file).metadata();
  // orientations EXIF 5 à 8 : photo tournée d’un quart de tour à l’affichage
  const [w, h] = orientation >= 5 ? [height, width] : [width, height];
  return w > h ? "landscape" : "portrait";
}
