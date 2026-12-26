import type { NextConfig } from "next";
import widths from "./image-widths.json";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  // `npm run dev` ne sert ses scripts qu’à localhost : sans cette ligne, la page ouverte depuis
  // un téléphone du réseau local (http://192.168.x.x:3000) s’affiche mais ne réagit à rien.
  allowedDevOrigins: ["192.168.*.*"],
  // Les images sont redimensionnées avant le build (scripts/optimize-images.mjs), aux largeurs
  // de image-widths.json : la plus petite pour les images de moins d’un écran de large.
  images: {
    loader: "custom",
    loaderFile: "./src/image-loader.ts",
    imageSizes: widths.slice(0, 1),
    deviceSizes: widths.slice(1),
  },
};

export default nextConfig;
