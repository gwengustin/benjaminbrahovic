import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { dominantAccent } from "./accent";
import { imageRatio } from "./ratio";
import projectsData from "../../content/projects.json";
import type { Project } from "./home";

// Les projets, modifiables depuis Pages CMS (voir .pages.yml), lus au build pour l’accueil
// (page.tsx) et pour la page de chaque projet ([slug]/page.tsx).
//
// Tous les projets ont leur page, à l’adresse /<slug>/. L’accueil ne montre que ceux cochés
// « Afficher sur l’accueil », au plus HOME_MAX, dans l’ordre du fichier (l’ordre de la liste
// dans Pages CMS, réglé par glisser-déposer). Le lien est facultatif. La couleur de
// survol de chaque bande n’est pas saisie : elle est extraite de son image (voir accent.ts),
// comme les proportions de chaque image de la galerie (voir ratio.ts).

type CmsProject = Omit<Project, "slug" | "accent" | "gallery" | "linkLabel"> & {
  slug?: string; // vide ou absent : tiré du titre
  linkLabel?: string; // vide ou absent : « Fiche Swiss Films »
  home?: boolean; // « Afficher sur l’accueil »
};

const cms: CmsProject[] = projectsData;
export const HOME_MAX = 6;

// « L’instinct paternel » → « l-instinct-paternel » : minuscules sans accents, mots séparés
// par des tirets.
export const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Les adresses déjà prises à la racine du site : les fichiers et dossiers de public/ (images,
// portraits, documents, CNAME…) et ceux que crée l’export de Next.
const reserved = new Set([
  ...readdirSync(path.join(process.cwd(), "public")).map((name) =>
    name.replace(/\.[^.]*$/, "").toLowerCase(),
  ),
  "_next",
  "_not-found",
  "404",
  "index",
]);

// Une erreur de build en clair : elle s’affiche dans l’onglet Actions de GitHub, et la
// version précédente du site reste en ligne.
function checkSlugs(projects: { title: string; slug: string }[]) {
  const seen = new Map<string, string>();
  for (const { title, slug } of projects) {
    if (!SLUG.test(slug)) {
      throw new Error(
        `Projet « ${title} » : l’adresse « ${slug} » n’est pas valable (minuscules, chiffres et tirets seulement).`,
      );
    }
    if (reserved.has(slug)) {
      throw new Error(
        `Projet « ${title} » : l’adresse « ${slug} » est déjà prise par le site. Remplir le champ « Adresse de la page » avec une autre adresse.`,
      );
    }
    const other = seen.get(slug);
    if (other) {
      throw new Error(
        `Les projets « ${other} » et « ${title} » ont la même adresse « ${slug} ». Remplir le champ « Adresse de la page » de l’un des deux.`,
      );
    }
    seen.set(slug, title);
  }
}

// L’image principale puis la galerie, sans doublon ni case vide.
const galleryOf = (project: CmsProject) =>
  Array.from(new Set([project.image, ...(project.images ?? [])].filter(Boolean)));

async function load() {
  const sorted = cms.map((project) => ({
    ...project,
    slug: project.slug?.trim() || slugify(project.title),
    url: project.url?.trim() || undefined,
    linkLabel: project.linkLabel?.trim() || "Fiche Swiss Films",
  }));
  checkSlugs(sorted);

  const all: Project[] = await Promise.all(
    sorted.map(async (project) => ({
      ...project,
      accent: await dominantAccent(project.image),
      gallery: await Promise.all(
        galleryOf(project).map(async (src) => ({ src, ratio: await imageRatio(src) })),
      ),
    })),
  );

  const checked = all.filter((_, i) => sorted[i].home === true);
  if (checked.length > HOME_MAX) {
    const left = checked.slice(HOME_MAX).map(({ title }) => `« ${title} »`);
    console.warn(
      `${checked.length} projets cochés « Afficher sur l’accueil » pour ${HOME_MAX} places. Absents de l’accueil, mais toujours à leur adresse : ${left.join(", ")}.`,
    );
  }
  return { all, home: checked.slice(0, HOME_MAX) };
}

// Calculé une seule fois par build, pour l’accueil et toutes les pages de projet.
let loaded: ReturnType<typeof load> | undefined;
export const loadProjects = () => (loaded ??= load());

// L’adresse du site, d’après public/CNAME : les images d’aperçu des liens partagés doivent
// avoir une adresse complète.
export const siteUrl = new URL(
  `https://${readFileSync(path.join(process.cwd(), "public", "CNAME"), "utf8").trim()}`,
);
