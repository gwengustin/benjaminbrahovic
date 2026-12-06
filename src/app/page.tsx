"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import Image from "next/image";

type Project = {
  title: string;
  year: string;
  role: string;
  description: string;
  image: string;
  url: string;
  accent: string;
};

const EMAIL = "benjamin@brahovic.ch";
// Photos de Benjamin (dans public/, noms encodés pour l’URL).
const PORTRAIT_BW = "/Ben%20N%26B.jpg"; // bande du nom au repos
const PORTRAIT_COLOR = "/Ben.jpg"; // bande du nom au survol + portrait du panneau bio
const PORTRAIT_FUN = "/Ben%20fun.jpg"; // portrait du panneau bio au survol
const NAME_ACCENT = "#f07c78";

const projects: Project[] = [
  {
    title: "L'instinct paternel",
    year: "2026",
    role: "Lighting Designer",
    description:
      "Gabriel doit affronter seul ses doutes de père lorsque Sasha lui reste confiée pour une journée d’été.",
    image: "/projects/instinct.jpg",
    url: "https://www.swissfilms.ch/fr/movie/l-instinct-paternel/3887e3bb793649a9a311ba58b0a7c594",
    accent: "#ff9d63",
  },
  {
    title: "Le sens du chaos",
    year: "2023",
    role: "Cinematographer · Producer",
    description:
      "Eros traverse une dépression qui prend la forme d’une entité envahissante, dans un voyage initiatique vers l’acceptation de soi.",
    image: "/projects/chaos.jpg",
    url: "https://www.swissfilms.ch/fr/movie/le-sens-du-chaos/822797ed396e433fb201b2d0e5386a6b",
    accent: "#ef6a5b",
  },
  {
    title: "Des araignées dans le cœur",
    year: "2022",
    role: "Lighting Designer",
    description:
      "Dans une ville décadente du futur, Alwyn doit choisir entre son environnement hostile et une communauté devenue elle aussi menaçante.",
    image: "/projects/araignees.jpg",
    url: "https://www.swissfilms.ch/fr/movie/des-araignees-dans-le-coeur/6886db6bbc4447cfbb990948f469792c",
    accent: "#bd8ed8",
  },
  {
    title: "Dissonance",
    year: "2021",
    role: "Cinematographer",
    description:
      "Ryan, roi de la fête, et Léo, son ami introverti, voient leur amitié mise à l’épreuve par un voyage où les points de vue se mêlent.",
    image: "/projects/dissonance.jpg",
    url: "https://www.swissfilms.ch/fr/movie/dissonance/3c7b8a0feb614d45ac8b3d51a0095492",
    accent: "#75a7cf",
  },
  {
    title: "Un été à M.",
    year: "2026",
    role: "Lighting Designer",
    description:
      "Une histoire portée par les rencontres, les territoires naturels et les transformations qui surviennent pendant un été partagé.",
    image: "/projects/ete.jpeg",
    url: "https://www.swissfilms.ch/fr/movie/un-ete-a-m/6424bb9fd2e1480fa98198d459739a9c",
    accent: "#c5b85c",
  },
  {
    title: "La valse sauvage",
    year: "2024",
    role: "Lighting Designer",
    description:
      "Une œuvre où gestes, lumières et mouvements trouvent leur équilibre dans une narration sensible et rythmée.",
    image: "/projects/valse.jpg",
    url: "https://www.swissfilms.ch/fr/movie/la-valse-sauvage/a8021ebb197a4db186c3741fde9aee83",
    accent: "#a8c978",
  },
];

// Panneaux navigables avec les flèches : 0 = Benjamin, 1..n = projets.
const PANEL_COUNT = projects.length + 1;
const ABOUT = 0;

type ProjectRowProps = { project: Project; onOpen: () => void; covered: boolean };

function ProjectRow({ project, onOpen, covered }: ProjectRowProps) {
  return (
    <button
      type="button"
      className="strip"
      style={{ "--accent": project.accent } as CSSProperties}
      onClick={onOpen}
      inert={covered}
    >
      <Image src={project.image} alt="" fill sizes="100vw" />
      <span className="strip-title">
        <strong>{project.title}</strong>
        <small>{project.role}</small>
      </span>
    </button>
  );
}

export default function Home() {
  const [active, setActive] = useState<number | null>(null);

  const close = useCallback(() => setActive(null), []);
  const step = useCallback(
    (delta: number) =>
      setActive((current) => (current === null ? current : (current + delta + PANEL_COUNT) % PANEL_COUNT)),
    [],
  );

  useEffect(() => {
    if (active === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, close, step]);

  const half = Math.ceil(projects.length / 2);
  const project = active !== null && active !== ABOUT ? projects[active - 1] : null;
  const isOpen = active !== null;
  // Panneau ouvert : seules la première et la dernière bande restent visibles et cliquables.
  const isCovered = (index: number) => isOpen && index !== 0 && index !== projects.length - 1;

  return (
    <main className="screen">
      <header className="letterbox letterbox-top">
        <button type="button" onClick={close} aria-label="Benjamin Brahovic, retour à l’accueil">
          Benjamin Brahovic
        </button>
      </header>

      <div className="frame">
        <div className="strips">
          {projects.slice(0, half).map((p, i) => (
            <ProjectRow key={p.title} project={p} onOpen={() => setActive(i + 1)} covered={isCovered(i)} />
          ))}

          <button
            type="button"
            className="strip strip-name"
            style={
              {
                "--accent": NAME_ACCENT,
                "--portrait": `url("${PORTRAIT_BW}")`,
                "--portrait-hover": `url("${PORTRAIT_COLOR}")`,
              } as CSSProperties
            }
            onClick={() => setActive(ABOUT)}
            inert={isOpen}
          >
            <span className="strip-name-photo" aria-hidden="true" />
            <span className="strip-name-photo strip-name-hover" aria-hidden="true" />
            <span className="strip-title">
              <strong>Benjamin Brahovic</strong>
              <small>Réalisateur | Chef Opérateur</small>
            </span>
          </button>

          {projects.slice(half).map((p, i) => (
            <ProjectRow
              key={p.title}
              project={p}
              onOpen={() => setActive(half + i + 1)}
              covered={isCovered(half + i)}
            />
          ))}
        </div>

        {isOpen && (
          <section
            className="panel"
            role="dialog"
            aria-modal="true"
            aria-label={project ? project.title : "Benjamin Brahovic"}
          >
            <button type="button" className="panel-arrow panel-home" onClick={close} aria-label="Retour à l’accueil">
              ←
            </button>

            <div className="panel-body" key={active}>
              {project ? (
                <>
                  <div className="panel-text">
                    <h2>{project.title}</h2>
                    <p className="panel-role">{project.role}</p>
                    <p className="panel-meta">{project.year}</p>
                    <p className="panel-desc">{project.description}</p>
                    <a className="panel-link" href={project.url} target="_blank" rel="noreferrer">
                      Fiche Swiss Films ↗&#xFE0E;
                    </a>
                  </div>
                  <div className="panel-media">
                    <Image src={project.image} alt={project.title} fill sizes="(max-width: 800px) 90vw, 40vw" />
                  </div>
                </>
              ) : (
                <>
                  <div className="panel-text">
                    <h2>Benjamin Brahovic</h2>
                    <p className="panel-role">Réalisateur | Chef Opérateur</p>
                    <p className="panel-desc">
                      L’innovation est mon terrain de jeu, mais l’humain reste mon point d’ancrage. Je crois
                      fermement qu’une publicité réussie est celle qui brise les codes pour marquer les esprits
                      durablement. Pour chaque projet, mon moteur reste le même&nbsp;: oser l’audace&nbsp;!
                    </p>
                    <h3>Contact</h3>
                    <a className="panel-mail" href={`mailto:${EMAIL}`}>
                      {EMAIL}
                    </a>
                  </div>
                  <div
                    className="panel-media panel-portrait"
                    style={
                      {
                        "--portrait": `url("${PORTRAIT_COLOR}")`,
                        "--portrait-fun": `url("${PORTRAIT_FUN}")`,
                      } as CSSProperties
                    }
                    role="img"
                    aria-label="Portrait de Benjamin Brahovic"
                  />
                </>
              )}
            </div>

            <button type="button" className="panel-arrow panel-next" onClick={() => step(1)} aria-label="Projet suivant">
              →
            </button>
          </section>
        )}
      </div>

      <div className="letterbox" aria-hidden="true" />
    </main>
  );
}
