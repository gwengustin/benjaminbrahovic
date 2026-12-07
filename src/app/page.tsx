import { dominantAccent } from "./accent";
import projectsData from "../../content/projects.json";
import Home, { type Project } from "./home";

// Les projets, modifiables depuis Pages CMS (voir .pages.yml). Ils s’affichent du plus récent
// (en haut) au plus ancien, quel que soit l’ordre du fichier. La couleur de survol de chaque
// bande n’est pas saisie : elle est extraite de son image au build (voir accent.ts).
const projects: Omit<Project, "accent">[] = projectsData;

export default async function Page() {
  const newestFirst = projects.toSorted((a, b) => Number(b.year) - Number(a.year));
  const withAccents: Project[] = await Promise.all(
    newestFirst.map(async (project) => ({ ...project, accent: await dominantAccent(project.image) })),
  );
  return <Home projects={withAccents} />;
}
