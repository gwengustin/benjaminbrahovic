"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

export type Project = {
  title: string;
  year: string;
  role: string;
  description: string;
  image: string;
  images?: string[];
  url: string;
  linkLabel: string; // texte du lien vers la fiche du film, suivi d’une flèche ↗
  accent: string; // couleur du survol, extraite de l’image au build (voir page.tsx)
};

// La page de Benjamin (content/about.json, modifiable depuis Pages CMS).
export type About = {
  role: string;
  bio: string; // paragraphes séparés par une ligne vide
  email: string;
  portrait: string; // bande du nom au survol + portrait du panneau bio
  portraitBw: string; // bande du nom au repos
  portraitFun: string; // portrait du panneau bio au survol
};

// Espaces insécables de la typographie française, posées à l’affichage : la bio est saisie
// dans Pages CMS avec des espaces ordinaires.
const frenchSpacing = (text: string) => text.replace(/ ([:;!?»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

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

// Hauteurs en « unités de bande » (u). La bande du nom fait 1,6 u. Entre deux bandes, un filet
// de --line-w : --u dans globals.css se calcule à partir de ces deux nombres (frameVars).
const rowSize = (row: Row) => (row.kind === "about" ? 1.6 : 1);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

// Une longueur CSS de `units` unités de bande et `lines` filets.
const length = (units: number, lines = 0) =>
  `calc(var(--u) * ${Number(units.toFixed(4))} + var(--line-w) * ${lines})`;

function frameVars(rows: Row[]) {
  return { "--frame-units": sum(rows.map(rowSize)), "--frame-lines": rows.length - 1 } as CSSProperties;
}

// Bandes qui restent visibles autour de la bande ouverte : une au-dessus et une en dessous,
// ou les deux suivantes / précédentes pour la première / la dernière.
function neighbours(active: number, count: number) {
  if (active === 0) return [1, 2];
  if (active === count - 1) return [active - 2, active - 1];
  return [active - 1, active + 1];
}

// Hauteurs et décalage vertical quand la bande `active` est ouverte : elle grandit et pousse
// les autres vers le haut et le bas. Ses voisines restent entières (la bande du nom garde
// ses 1,6 u) ; la bande ouverte prend le reste du cadre, filets des bandes cachées compris.
function layout(rows: Row[], active: number | null) {
  const base = rows.map(rowSize);
  if (active === null) {
    return { tracks: base.map((size) => length(size)), offset: length(0), visible: base.map(() => true) };
  }
  const shown = neighbours(active, rows.length);
  const hiddenLines = rows.length - 1 - shown.length;
  const tracks = base.map((size, i) =>
    i === active ? length(sum(base) - sum(shown.map((n) => base[n])), hiddenLines) : length(size),
  );
  // on remonte de toutes les bandes au-dessus de la première visible, et de leurs filets
  const firstVisible = Math.min(active, shown[0]);
  const offset = length(-sum(base.slice(0, firstVisible)), -firstVisible);
  const visible = base.map((_, i) => i === active || shown.includes(i));
  return { tracks, offset, visible };
}

function StripTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <span className="strip-title">
      <strong>{title}</strong>
      <small>{subtitle}</small>
    </span>
  );
}

// Durée et courbe de l’ouverture d’une bande (--duration-open et --ease-open dans globals.css).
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
          {project.linkLabel} ↗&#xFE0E;
        </a>
      </div>
      <div className="panel-media" ref={media} style={{ "--accent": project.accent } as CSSProperties}>
        <div className="panel-media-img">
          <ProjectGallery key={`${project.title}-${project.image}`} project={project} />
          <span className="panel-media-tint" aria-hidden="true" />
        </div>
      </div>
    </>
  );
}

function AboutPanel({ about }: { about: About }) {
  return (
    <>
      <div className="panel-text panel-text-about">
        {/* même typo que sa bande sur l’accueil */}
        <div className="about-head">
          <h2>Benjamin Brahovic</h2>
          <p className="panel-role">{about.role}</p>
        </div>
        {about.bio
          .split(/\n\s*\n/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean)
          .map((paragraph, i) => (
            <p key={i} className="panel-desc">
              {frenchSpacing(paragraph)}
            </p>
          ))}
        <h3>Contact</h3>
        <a className="panel-mail" href={`mailto:${about.email}`}>
          {about.email}
        </a>
      </div>
      <div
        className="panel-media panel-portrait"
        style={
          {
            "--portrait": `url("${about.portrait}")`,
            "--portrait-fun": `url("${about.portraitFun}")`,
          } as CSSProperties
        }
        role="img"
        aria-label="Portrait de Benjamin Brahovic"
      />
    </>
  );
}

function ProjectGallery({ project }: { project: Project }) {
  const gallery = useMemo(() => {
    const extraImages = Array.isArray(project.images) ? project.images.filter(Boolean) : [];
    return Array.from(new Set([project.image, ...extraImages]));
  }, [project.image, project.images]);
  const [current, setCurrent] = useState(0);
  const [hovered, setHovered] = useState(false);

  const show = useCallback((delta: number) => {
    setCurrent((index) => (index + delta + gallery.length) % gallery.length);
  }, [gallery.length]);

  useEffect(() => {
    if (gallery.length < 2 || hovered) return;
    const interval = window.setInterval(() => show(1), 5000);
    return () => window.clearInterval(interval);
  }, [gallery.length, hovered, show]);

  if (gallery.length === 0) return null;

  return (
    <div
      className="project-gallery"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Image
        key={gallery[current]}
        src={gallery[current]}
        alt={`${project.title} — image ${current + 1}`}
        fill
        sizes="(max-width: 800px) 90vw, 40vw"
        className="project-gallery-image"
      />
      {gallery.length > 1 && (
        <>
          <button
            type="button"
            className="project-gallery-arrow project-gallery-prev"
            onClick={() => show(-1)}
            aria-label="Image précédente"
          >
            ←
          </button>
          <button
            type="button"
            className="project-gallery-arrow project-gallery-next"
            onClick={() => show(1)}
            aria-label="Image suivante"
          >
            →
          </button>
          <div className="project-gallery-dots" aria-label={`${gallery.length} images`}>
            {gallery.map((image, index) => (
              <button
                type="button"
                key={image}
                className={index === current ? "is-current" : undefined}
                onClick={() => setCurrent(index)}
                aria-label={`Afficher l’image ${index + 1}`}
                aria-current={index === current ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Home({ projects, about }: { projects: Project[]; about: About }) {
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

  const { tracks, offset, visible } = layout(rows, active);

  return (
    <main className="screen">
      <header className="letterbox">
        <button type="button" onClick={close} aria-label="Benjamin Brahovic, retour à l’accueil">
          Benjamin Brahovic
        </button>
      </header>

      <div className="frame" style={frameVars(rows)}>
        <div className="strips" style={{ gridTemplateRows: tracks.join(" "), transform: `translateY(${offset})` }}>
          {rows.map((row, i) => {
            const isOpen = i === active;
            const label = row.kind === "about" ? "Benjamin Brahovic" : row.project.title;
            return (
              <div
                key={label}
                className={isOpen ? "row is-open" : "row"}
                inert={!visible[i]}
              >
                {row.kind === "about" ? (
                  <button
                    type="button"
                    className="strip strip-name"
                    style={
                      {
                        "--portrait": `url("${about.portraitBw}")`,
                        "--portrait-hover": `url("${about.portrait}")`,
                      } as CSSProperties
                    }
                    onClick={() => open(i)}
                    inert={isOpen}
                  >
                    <span className="strip-name-photo" aria-hidden="true" />
                    <span className="strip-name-photo strip-name-hover" aria-hidden="true" />
                    <StripTitle title="Benjamin Brahovic" subtitle={about.role} />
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
                    style={{ height: tracks[i] }}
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
                      {row.kind === "about" ? <AboutPanel about={about} /> : <ProjectPanel project={row.project} fromStrip={fromStrip} />}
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
