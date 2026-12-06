"use client";

import { useState, type CSSProperties } from "react";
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

export default function Home() {
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  const openNext = () => {
    if (selected === null) return;
    setSelected((selected + 1) % projects.length);
  };

  const closeProject = () => setSelected(null);

  return (
    <main className="portfolio-shell">
      {selected === null ? (
        <section className="home-view" aria-label="Portfolio de Benjamin Brahovic">
          {projects.map((project, index) => (
            <button
              key={project.title}
              type="button"
              className={`project-row ${hovered === index ? "is-hovered" : ""}`}
              style={{ "--accent": project.accent } as CSSProperties}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
              onClick={() => setSelected(index)}
            >
              <Image src={project.image} alt="" fill sizes="100vw" priority={index < 2} />
              <span className="row-shade" />
              <span className="row-title">
                <strong>{project.title}</strong>
                <small>{project.role}</small>
              </span>
              {hovered === index && (
                <span className="row-meta">Voir le projet&nbsp; ↗</span>
              )}
            </button>
          ))}
          <div className="home-heading" aria-label="Benjamin Brahovic">
            <span className="home-kicker">Réalisateur · Directeur lumière · Image</span>
            <h1>Benjamin<br />Brahovic</h1>
          </div>
        </section>
      ) : (
        <section className="detail-view" aria-label={projects[selected].title}>
          <div className="detail-grid">
            {projects.map((project, index) => (
              <div
                key={project.title}
                className={`detail-tile ${index === selected ? "active" : ""}`}
                style={{ "--accent": project.accent } as CSSProperties}
              >
                {index === selected ? (
                  <Image src={project.image} alt={project.title} fill sizes="50vw" priority />
                ) : (
                  <span />
                )}
              </div>
            ))}
          </div>

          <button className="arrow arrow-home" type="button" onClick={closeProject} aria-label="Retour à l’accueil">
            <span aria-hidden="true">←</span>
            <b>Accueil</b>
          </button>

          <article className="project-card">
            <p className="project-year">{projects[selected].year}</p>
            <h2>{projects[selected].title}</h2>
            <p className="project-role">{projects[selected].role}</p>
            <p className="project-description">{projects[selected].description}</p>
            <a href={projects[selected].url} target="_blank" rel="noreferrer">
              Voir la fiche Swiss Films&nbsp; ↗
            </a>
          </article>

          <button className="arrow arrow-next" type="button" onClick={openNext} aria-label="Projet suivant">
            <b>Projet suivant</b>
            <span aria-hidden="true">→</span>
          </button>
        </section>
      )}
    </main>
  );
}
