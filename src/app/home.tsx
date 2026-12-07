"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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

// Durée et courbe de l’ouverture d’une bande (les mêmes que .strips dans globals.css).
const OPEN_MS = 700;
const OPEN_EASING = "cubic-bezier(.65, 0, .35, 1)";
// Rendu de l’image d’une bande, au repos et au survol (cf. .strip img dans globals.css).
const STRIP_LOOK = { filter: "grayscale(1) contrast(.85) brightness(.72)", transform: "scale(1.02)" };
const STRIP_HOVER_LOOK = { filter: "grayscale(1) contrast(.95) brightness(.95)", transform: "scale(1.06)" };

// `fromStrip` : ouvert en cliquant la bande (donc survolée ou focus, avec sa teinte) plutôt
// qu’avec la flèche. On ne peut pas le lire sur la bande : elle devient `inert` à l’ouverture
// et perd son :hover.
function ProjectPanel({ project, fromStrip }: { project: Project; fromStrip: boolean }) {
  const media = useRef<HTMLDivElement>(null);

  // À l’ouverture, l’image du panneau part exactement de la bande cliquée (même cadre, même
  // gris, même teinte de survol) et glisse jusqu’à sa colonne en reprenant ses couleurs,
  // pendant que la bande s’agrandit : on ne voit qu’une seule image du début à la fin.
  useLayoutEffect(() => {
    const box = media.current;
    const flyer = box?.querySelector<HTMLElement>(".panel-media-img");
    const panel = box?.closest<HTMLElement>(".panel");
    const strip = box?.closest(".row")?.querySelector<HTMLElement>(".strip");
    if (!box || !flyer || !panel || !strip) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Le panneau a déjà sa hauteur finale : `to` est la place définitive de l’image dans la bande.
    const from = strip.getBoundingClientRect();
    const to = box.getBoundingClientRect();
    const timing = { duration: OPEN_MS, easing: OPEN_EASING };

    panel.classList.add("is-flying");
    const flight = flyer.animate(
      [
        {
          top: `${from.top - to.top}px`,
          left: `${from.left - to.left}px`,
          width: `${from.width}px`,
          height: `${from.height}px`,
        },
        { top: "0px", left: "0px", width: `${to.width}px`, height: `${to.height}px` },
      ],
      timing,
    );
    const animations = [flight];
    const img = flyer.querySelector("img");
    if (img) {
      animations.push(
        img.animate(
          [fromStrip ? STRIP_HOVER_LOOK : STRIP_LOOK, { filter: "grayscale(0) contrast(1) brightness(1)", transform: "scale(1)" }],
          timing,
        ),
      );
    }
    const tint = flyer.querySelector(".panel-media-tint");
    if (tint && fromStrip) animations.push(tint.animate([{ opacity: 0.9 }, { opacity: 0 }], timing));

    const land = () => panel.classList.remove("is-flying");
    flight.finished.then(land, () => {});
    return () => {
      animations.forEach((animation) => animation.cancel());
      land();
    };
    // Seulement à l’ouverture : `fromStrip` ne change pas tant que le panneau reste monté.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      <div className="panel-media" ref={media} style={{ "--accent": project.accent } as CSSProperties}>
        <div className="panel-media-img">
          <Image src={project.image} alt={project.title} fill sizes="(max-width: 800px) 90vw, 40vw" />
          <span className="panel-media-tint" aria-hidden="true" />
        </div>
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
  const [fromStrip, setFromStrip] = useState(false);
  const open = (i: number) => {
    setFromStrip(true);
    setActive(i);
  };

  const close = useCallback(() => setActive(null), []);
  const step = useCallback(
    (delta: number) => {
      setFromStrip(false);
      setActive((current) => (current === null ? current : (current + delta + rows.length) % rows.length));
    },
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
                    onClick={() => open(i)}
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
                    onClick={() => open(i)}
                    inert={isOpen}
                  >
                    <Image src={row.project.image} alt="" fill sizes="100vw" />
                    <StripTitle title={row.project.title} subtitle={row.project.role} />
                  </button>
                )}

                {isOpen && (
                  <section
                    className={row.kind === "about" ? "panel" : "panel panel-project"}
                    style={{ height: u(sizes[i]) }}
                    role="region"
                    aria-label={label}
                  >
                    <button
                      type="button"
                      className="panel-arrow panel-home"
                      onClick={close}
                      aria-label="Retour à l’accueil"
                    >
                      ←
                    </button>
                    <div className="panel-body">
                      {row.kind === "about" ? <AboutPanel /> : <ProjectPanel project={row.project} fromStrip={fromStrip} />}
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
