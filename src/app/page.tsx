import { dominantAccent } from "./accent";
import about from "../../content/about.json";
import projectsData from "../../content/projects.json";
import Home, { type Project } from "./home";

// Les projets, modifiables depuis Pages CMS (voir .pages.yml). Seuls les SHOWN plus récents
// s’affichent, du plus récent (en haut) au plus ancien, quel que soit l’ordre du fichier ; à
// année égale, l’ordre du fichier départage. La couleur de survol de chaque bande n’est pas
// saisie : elle est extraite de son image au build (voir accent.ts).
const projects: Omit<Project, "accent">[] = projectsData;
const SHOWN = 6;

export default async function Page() {
  const newestFirst = projects.toSorted((a, b) => Number(b.year) - Number(a.year)).slice(0, SHOWN);
  const withAccents: Project[] = await Promise.all(
    newestFirst.map(async (project) => ({ ...project, accent: await dominantAccent(project.image) })),
  );
  return <Home projects={withAccents} about={about} />;
}
