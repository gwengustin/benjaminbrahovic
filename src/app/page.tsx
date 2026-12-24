import about from "../../content/about.json";
import Home from "./home";
import { loadProjects } from "./projects";

// L’accueil : les projets cochés « Afficher sur l’accueil » (voir projects.ts), tous fermés.
export default async function Page() {
  const { home } = await loadProjects();
  return <Home projects={home} about={about} />;
}
