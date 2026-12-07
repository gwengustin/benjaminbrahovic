"use client";

import widths from "../image-widths.json";

// Loader de next/image (voir next.config.ts) : le site est exporté en statique, sans serveur
// pour redimensionner les images à la demande. Il pointe donc vers les copies WebP générées
// avant le build par scripts/optimize-images.mjs, dans public/_img, à la plus petite largeur
// générée qui couvre celle demandée.

const OPTIMIZED = /^\/(projects|portraits)\/.+\.(jpe?g|png|webp)$/i;

export function optimizedSrc(src: string, width: number) {
  if (!OPTIMIZED.test(src)) return src;
  const size = widths.find((w) => w >= width) ?? widths[widths.length - 1];
  // les chemins de Pages CMS peuvent contenir des espaces ou des accents, encodés ou non
  const path = encodeURI(decodeURI(src)).replace(/\.[^./]+$/, "");
  return `/_img${path}-${size}.webp`;
}

export default function imageLoader({ src, width }: { src: string; width: number }) {
  return optimizedSrc(src, width);
}

// Pour les portraits, posés en image de fond CSS : 1920 px suffit sur un écran ordinaire, même
// pour la bande du nom où la photo fait 140 % de la largeur ; 2560 px sur un écran haute densité
// (la version 3840 pèserait plusieurs fois plus pour une différence invisible).
export const backgroundImage = (src: string) =>
  `image-set(url("${optimizedSrc(src, 1920)}") 1x, url("${optimizedSrc(src, 2560)}") 2x)`;
