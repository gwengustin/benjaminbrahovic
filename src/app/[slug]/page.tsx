import type { Metadata } from "next";
import { notFound } from "next/navigation";
import about from "../../../content/about.json";
import Home from "../home";
import { loadProjects } from "../projects";

// La page d’un projet, /<slug>/ : l’accueil, ce projet ouvert. Chaque projet a la sienne, qu’il
// soit sur l’accueil ou non ; une autre adresse donne la page 404 (export statique).
export const dynamicParams = false;

export async function generateStaticParams() {
  const { all } = await loadProjects();
  return all.map(({ slug }) => ({ slug }));
}

async function find(params: PageProps<"/[slug]">["params"]) {
  const { slug } = await params;
  const { all, home } = await loadProjects();
  const project = all.find((p) => p.slug === slug);
  if (!project) notFound();
  return { project, all, home };
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { project } = await find(params);
  const title = `${project.title} — Benjamin Brahovic`;
  // les chemins de Pages CMS peuvent contenir des espaces ou des accents, encodés ou non
  const image = encodeURI(decodeURI(project.image));
  return {
    title,
    description: project.description,
    alternates: { canonical: `/${project.slug}/` },
    openGraph: { title, description: project.description, images: [image] },
  };
}

export default async function ProjectPage({ params }: PageProps<"/[slug]">) {
  const { project, all, home } = await find(params);
  if (home.includes(project)) {
    return <Home projects={home} about={about} initial={project.slug} />;
  }
  // Un projet absent de l’accueil y prend sa place dans l’ordre chronologique, le temps qu’il
  // reste ouvert : avant le premier projet de l’accueil qui le suit dans cet ordre.
  const rank = all.indexOf(project);
  const before = home.find((p) => all.indexOf(p) > rank)?.slug ?? null;
  return (
    <Home
      projects={home}
      about={about}
      initial={project.slug}
      extra={{ project, before }}
    />
  );
}
