import { dominantAccent } from "./accent";
import { imageRatio } from "./ratio";
import about from "../../content/about.json";
import projectsData from "../../content/projects.json";
import Home, { type Project } from "./home";

// Les projets, modifiables depuis Pages CMS (voir .pages.yml). Seuls les SHOWN plus récents
// s’affichent, du plus récent (en haut) au plus ancien, quel que soit l’ordre du fichier ; à
// année égale, l’ordre du fichier départage. La couleur de survol de chaque bande n’est pas
// saisie : elle est extraite de son image au build (voir accent.ts), comme les proportions de chaque
// image de la galerie (voir ratio.ts).
const projects: Omit<Project, "accent" | "gallery">[] = projectsData;
const SHOWN = 6;

// L’image principale puis la galerie, sans doublon ni case vide.
const galleryOf = (project: (typeof projects)[number]) =>
  Array.from(new Set([project.image, ...(project.images ?? [])].filter(Boolean)));

export default async function Page() {
  const newestFirst = projects.toSorted((a, b) => Number(b.year) - Number(a.year)).slice(0, SHOWN);
  const complete: Project[] = await Promise.all(
    newestFirst.map(async (project) => ({
      ...project,
      accent: await dominantAccent(project.image),
      gallery: await Promise.all(
        galleryOf(project).map(async (src) => ({ src, ratio: await imageRatio(src) })),
      ),
    })),
  );
  return <Home projects={complete} about={about} />;
}
