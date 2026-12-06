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

// ---------- Bandes ----------
// L’ordre des bandes de haut en bas : 3 projets, Benjamin, 3 projets.
type Row = { kind: "project"; project: Project } | { kind: "about" };

const half = Math.ceil(projects.length / 2);
const rows: Row[] = [
  ...projects.slice(0, half).map((project) => ({ kind: "project" as const, project })),
  { kind: "about" },
  ...projects.slice(half).map((project) => ({ kind: "project" as const, project })),
];

// Hauteurs en « unités de bande » (u). La bande du nom fait 1,6 u ; le cadre fait 7,6 u
// (valeur reprise dans --u de globals.css).
const SIZES = rows.map((row) => (row.kind === "about" ? 1.6 : 1));
const FRAME = SIZES.reduce((sum, size) => sum + size, 0);
// Bandes qui restent visibles autour de la bande ouverte : une au-dessus et une en dessous,
// ou les deux suivantes / précédentes pour la première / la dernière.
function neighbours(active: number) {
  if (active === 0) return [1, 2];
  if (active === rows.length - 1) return [active - 2, active - 1];
  return [active - 1, active + 1];
}

// Hauteurs et décalage vertical quand la bande `active` est ouverte : elle grandit et pousse
// les autres vers le haut et le bas. Ses voisines restent entières (la bande du nom garde
// ses 1,6 u), la bande ouverte prend le reste du cadre.
function layout(active: number | null) {
  if (active === null) {
    return { sizes: SIZES, offset: 0, visible: SIZES.map(() => true), firstVisible: 0, lastVisible: rows.length - 1 };
  }
  const shown = neighbours(active);
  const sizes = SIZES.map((size, i) =>
    i === active ? FRAME - shown.reduce((sum, n) => sum + SIZES[n], 0) : size,
  );
  const firstVisible = Math.min(active, shown[0]);
  const lastVisible = Math.max(active, shown[1]);
  const offset = -sizes.slice(0, firstVisible).reduce((sum, size) => sum + size, 0);
  const visible = sizes.map((_, i) => i === active || shown.includes(i));
  return { sizes, offset, visible, firstVisible, lastVisible };
}

const u = (n: number) => `calc(var(--u) * ${Number(n.toFixed(4))})`;

function StripTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <span className="strip-title">
      <strong>{title}</strong>
      <small>{subtitle}</small>
    </span>
  );
}

function ProjectPanel({ project }: { project: Project }) {
  return (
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
  );
}

function AboutPanel() {
  return (
    <>
      <div className="panel-text panel-text-about">
        {/* même typo que sa bande sur l’accueil */}
        <div className="about-head">
          <h2>Benjamin Brahovic</h2>
          <p className="panel-role">Réalisateur | Chef Opérateur</p>
        </div>
        <p className="panel-desc">
          L’innovation est mon terrain de jeu, mais l’humain reste mon point d’ancrage. Je crois fermement
          qu’une publicité réussie est celle qui brise les codes pour marquer les esprits durablement. Pour
          chaque projet, mon moteur reste le même&nbsp;: oser l’audace&nbsp;!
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
  );
}

export default function Home() {
  const [active, setActive] = useState<number | null>(null);

  const close = useCallback(() => setActive(null), []);
  const step = useCallback(
    (delta: number) =>
      setActive((current) => (current === null ? current : (current + delta + rows.length) % rows.length)),
    [],
  );

  useEffect(() => {
    if (active === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowUp" || event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowDown" || event.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, close, step]);

  const { sizes, offset, visible, firstVisible, lastVisible } = layout(active);

  return (
    <main className="screen">
      <header className="letterbox">
        <button type="button" onClick={close} aria-label="Benjamin Brahovic, retour à l’accueil">
          Benjamin Brahovic
        </button>
      </header>

      <div className="frame">
        <div
          className="strips"
          style={{ gridTemplateRows: sizes.map(u).join(" "), transform: `translateY(${u(offset)})` }}
        >
          {rows.map((row, i) => {
            const isOpen = i === active;
            const label = row.kind === "about" ? "Benjamin Brahovic" : row.project.title;
            return (
              <div
                key={label}
                className={[
                  "row",
                  row.kind === "about" && "row-name",
                  isOpen && "is-open",
                  i === firstVisible && "is-first",
                  i === lastVisible && "is-last",
                ]
                  .filter(Boolean)
                  .join(" ")}
                inert={!visible[i]}
              >
                {row.kind === "about" ? (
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
                    onClick={() => setActive(i)}
                    inert={isOpen}
                  >
                    <span className="strip-name-photo" aria-hidden="true" />
                    <span className="strip-name-photo strip-name-hover" aria-hidden="true" />
                    <StripTitle title="Benjamin Brahovic" subtitle="Réalisateur | Chef Opérateur" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="strip"
                    style={{ "--accent": row.project.accent } as CSSProperties}
                    onClick={() => setActive(i)}
                    inert={isOpen}
                  >
                    <Image src={row.project.image} alt="" fill sizes="100vw" />
                    <StripTitle title={row.project.title} subtitle={row.project.role} />
                  </button>
                )}

                {isOpen && (
                  <section className="panel" role="region" aria-label={label}>
                    <button
                      type="button"
                      className="panel-arrow panel-home"
                      onClick={close}
                      aria-label="Retour à l’accueil"
                    >
                      ←
                    </button>
                    <div className="panel-body">
                      {row.kind === "about" ? <AboutPanel /> : <ProjectPanel project={row.project} />}
                    </div>
                    <button
                      type="button"
                      className="panel-arrow panel-next"
                      onClick={() => step(1)}
                      aria-label="Projet suivant"
                    >
                      →
                    </button>
                  </section>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="letterbox" aria-hidden="true" />
    </main>
  );
}
