import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { siteUrl } from "./projects";

// Polices servies par le site lui-même (aucune requête vers Google au chargement).
// Inter : tout le texte. Junicode (Peter S. Baker, licence OFL, fonts/Junicode-OFL.txt) :
// les titres des films. Version allégée de JunicodeVF-Roman 2.226 : axe des graisses
// seulement (300–700) et caractères latins.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

const junicode = localFont({
  src: "./fonts/Junicode-Roman.woff2",
  weight: "300 700",
  variable: "--font-junicode",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: "Benjamin Brahovic",
  description: "Portfolio créatif de Benjamin Brahovic.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Les variables des polices sont posées sur <html> pour que --sans et --serif,
    // définies sur :root dans globals.css, puissent s’en servir.
    <html lang="fr" className={`${inter.variable} ${junicode.variable}`}>
      <body>{children}</body>
    </html>
  );
}
