import { dominantAccent } from "./accent";
import Home, { type Project } from "./home";

// Les projets. Ils s’affichent du plus récent (en haut) au plus ancien, quel que soit l’ordre
// ici. La couleur de survol de chaque bande n’est pas saisie : elle est extraite de son image
// au build (voir accent.ts).
const projects: Omit<Project, "accent">[] = [
  {
    title: "L'instinct paternel",
    year: "2026",
    role: "Lighting Designer",
    description:
      "Gabriel doit affronter seul ses doutes de père lorsque Sasha lui reste confiée pour une journée d’été.",
    image: "/projects/instinct.jpg",
    url: "https://www.swissfilms.ch/fr/movie/l-instinct-paternel/3887e3bb793649a9a311ba58b0a7c594",
  },
  {
    title: "Le sens du chaos",
    year: "2023",
    role: "Cinematographer · Producer",
    description:
      "Eros traverse une dépression qui prend la forme d’une entité envahissante, dans un voyage initiatique vers l’acceptation de soi.",
    image: "/projects/chaos.jpg",
    url: "https://www.swissfilms.ch/fr/movie/le-sens-du-chaos/822797ed396e433fb201b2d0e5386a6b",
  },
  {
    title: "Des araignées dans le cœur",
    year: "2022",
    role: "Lighting Designer",
    description:
      "Dans une ville décadente du futur, Alwyn doit choisir entre son environnement hostile et une communauté devenue elle aussi menaçante.",
    image: "/projects/araignees.jpg",
    url: "https://www.swissfilms.ch/fr/movie/des-araignees-dans-le-coeur/6886db6bbc4447cfbb990948f469792c",
  },
  {
    title: "Dissonance",
    year: "2021",
    role: "Cinematographer",
    description:
      "Ryan, roi de la fête, et Léo, son ami introverti, voient leur amitié mise à l’épreuve par un voyage où les points de vue se mêlent.",
    image: "/projects/dissonance.jpg",
    url: "https://www.swissfilms.ch/fr/movie/dissonance/3c7b8a0feb614d45ac8b3d51a0095492",
  },
  {
    title: "Un été à M.",
    year: "2026",
    role: "Lighting Designer",
    description:
      "Une histoire portée par les rencontres, les territoires naturels et les transformations qui surviennent pendant un été partagé.",
    image: "/projects/ete.jpeg",
    url: "https://www.swissfilms.ch/fr/movie/un-ete-a-m/6424bb9fd2e1480fa98198d459739a9c",
  },
  {
    title: "La valse sauvage",
    year: "2024",
    role: "Lighting Designer",
    description:
      "Une œuvre où gestes, lumières et mouvements trouvent leur équilibre dans une narration sensible et rythmée.",
    image: "/projects/valse.jpg",
    url: "https://www.swissfilms.ch/fr/movie/la-valse-sauvage/a8021ebb197a4db186c3741fde9aee83",
  },
];

export default async function Page() {
  const newestFirst = projects.toSorted((a, b) => Number(b.year) - Number(a.year));
  const withAccents: Project[] = await Promise.all(
    newestFirst.map(async (project) => ({ ...project, accent: await dominantAccent(project.image) })),
  );
  return <Home projects={withAccents} />;
}
