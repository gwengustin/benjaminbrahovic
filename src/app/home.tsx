"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import Image from "next/image";

export type Project = {
  title: string;
  year: string;
  role: string;
  description: string;
  image: string;
  url: string;
  accent: string; // couleur du survol, extraite de l’image au build (voir page.tsx)
};

const EMAIL = "benjamin@brahovic.ch";
// Photos de Benjamin (dans public/, noms encodés pour l’URL).
const PORTRAIT_BW = "/Ben%20N%26B.jpg"; // bande du nom au repos
const PORTRAIT_COLOR = "/Ben.jpg"; // bande du nom au survol + portrait du panneau bio
const PORTRAIT_FUN = "/Ben%20fun.jpg"; // portrait du panneau bio au survol
const NAME_ACCENT = "#f07c78";

// ---------- Bandes ----------
// L’ordre des bandes de haut en bas : 3 projets, Benjamin, 3 projets.
type Row = { kind: "project"; project: Project } | { kind: "about" };

function buildRows(projects: Project[]): Row[] {
  const half = Math.ceil(projects.length / 2);
  return [
    ...projects.slice(0, half).map((project) => ({ kind: "project" as const, project })),
    { kind: "about" },
    ...projects.slice(half).map((project) => ({ kind: "project" as const, project })),
  ];
}

// Hauteurs en « unités de bande » (u). La bande du nom fait 1,6 u ; le cadre fait 7,6 u
// (valeur reprise dans --u de globals.css).
const rowSize = (row: Row) => (row.kind === "about" ? 1.6 : 1);
// Bandes qui restent visibles autour de la bande ouverte : une au-dessus et une en dessous,
// ou les deux suivantes / précédentes pour la première / la dernière.
function neighbours(active: number, count: number) {
  if (active === 0) return [1, 2];
  if (active === count - 1) return [active - 2, active - 1];
  return [active - 1, active + 1];
}

// Hauteurs et décalage vertical quand la bande `active` est ouverte : elle grandit et pousse
// les autres vers le haut et le bas. Ses voisines restent entières (la bande du nom garde
// ses 1,6 u), la bande ouverte prend le reste du cadre.
function layout(rows: Row[], active: number | null) {
  const base = rows.map(rowSize);
  if (active === null) {
    return { sizes: base, offset: 0, visible: base.map(() => true), firstVisible: 0, lastVisible: rows.length - 1 };
  }
  const frame = base.reduce((sum, size) => sum + size, 0);
  const shown = neighbours(active, rows.length);
  const sizes = base.map((size, i) =>
    i === active ? frame - shown.reduce((sum, n) => sum + base[n], 0) : size,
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

export default function Home({ projects }: { projects: Project[] }) {
  const rows = useMemo(() => buildRows(projects), [projects]);
  const [active, setActive] = useState<number | null>(null);

  const close = useCallback(() => setActive(null), []);
  const step = useCallback(
    (delta: number) =>
      setActive((current) => (current === null ? current : (current + delta + rows.length) % rows.length)),
    [rows.length],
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

  const { sizes, offset, visible, firstVisible, lastVisible } = layout(rows, active);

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
