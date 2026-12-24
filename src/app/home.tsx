"use client";

import Image from "next/image";
import { backgroundImage } from "../image-loader";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";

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
  // image principale puis galerie, avec le format de chaque image lu au build (voir page.tsx)
  gallery: { src: string; ratio: number }[]; // ratio : largeur / hauteur
};

// La page de Benjamin (content/about.json, modifiable depuis Pages CMS).
export type About = {
  role: string;
  bio: string; // paragraphes séparés par une ligne vide
  email: string;
  portrait: string; // bande du nom au survol + portrait du panneau bio
  portraitBw: string; // bande du nom au repos
  portraitFun: string; // portrait du panneau bio au survol
  cv?: string; // PDF du CV ; vide ou absent : pas de lien
};

// Espaces insécables de la typographie française, posées à l’affichage : la bio est saisie
// dans Pages CMS avec des espaces ordinaires.
const frenchSpacing = (text: string) =>
  text.replace(/ ([:;!?»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

// ---------- Bandes ----------
// L’ordre des bandes de haut en bas : 3 projets, Benjamin, 3 projets.
type Row = { kind: "project"; project: Project } | { kind: "about" };

function buildRows(projects: Project[]): Row[] {
  const half = Math.ceil(projects.length / 2);
  return [
    ...projects
      .slice(0, half)
      .map((project) => ({ kind: "project" as const, project })),
    { kind: "about" },
    ...projects
      .slice(half)
      .map((project) => ({ kind: "project" as const, project })),
  ];
}

// Hauteurs en « unités de bande » (u). La bande du nom fait 1,6 u. Entre deux bandes, un filet
// de --line-w : --u dans globals.css se calcule à partir de ces deux nombres (frameVars).
const rowSize = (row: Row) => (row.kind === "about" ? 1.6 : 1);
const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

// Une longueur CSS de `units` unités de bande et `lines` filets.
const length = (units: number, lines = 0) =>
  `calc(var(--u) * ${Number(units.toFixed(4))} + var(--line-w) * ${lines})`;

function frameVars(rows: Row[]) {
  return {
    "--frame-units": sum(rows.map(rowSize)),
    "--frame-lines": rows.length - 1,
  } as CSSProperties;
}

// Hauteurs et décalage vertical quand la bande `active` est ouverte : elle prend tout le cadre,
// filets compris, et pousse les autres hors du cadre, vers le haut et vers le bas.
function layout(rows: Row[], active: number | null) {
  const base = rows.map(rowSize);
  if (active === null) {
    return {
      tracks: base.map((size) => length(size)),
      offset: length(0),
      visible: base.map(() => true),
    };
  }
  const tracks = base.map((size, i) =>
    i === active ? length(sum(base), rows.length - 1) : length(size),
  );
  // on remonte de toutes les bandes au-dessus de la bande ouverte, et de leurs filets
  const offset = length(-sum(base.slice(0, active)), -active);
  const visible = base.map((_, i) => i === active);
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

type Rect = { left: number; top: number; width: number; height: number };
type Flight = {
  flyer: HTMLElement;
  strip: HTMLElement;
  from: Rect;
  to: Rect;
  timing: KeyframeAnimationOptions;
};

// Position d’un rectangle (coordonnées de l’écran) dans le repère d’un autre, en keyframe.
const placeIn = (rect: Rect, origin: Rect) => ({
  left: `${rect.left - origin.left}px`,
  top: `${rect.top - origin.top}px`,
  width: `${rect.width}px`,
  height: `${rect.height}px`,
});

// À l’ouverture, l’image du panneau (.panel-media-img dans `media`) part exactement de la
// bande cliquée et glisse jusqu’à sa colonne pendant que la bande s’agrandit : on ne voit
// qu’une seule image du début à la fin. `source` donne le cadre de départ dans la bande,
// `inside` anime le contenu de l’image pendant le trajet (teinte, cadrage…). `ready` attend
// que l’image ait sa place définitive (la mosaïque d’un projet se calcule après une mesure).
function useFlightFromStrip(
  media: RefObject<HTMLDivElement | null>,
  inside: (flight: Flight) => Animation[],
  source: (strip: HTMLElement) => Rect = (strip) =>
    strip.getBoundingClientRect(),
  ready = true,
) {
  useLayoutEffect(() => {
    if (!ready) return;
    const box = media.current;
    const flyer = box?.querySelector<HTMLElement>(".panel-media-img");
    const panel = box?.closest<HTMLElement>(".panel");
    const strip = box?.closest(".row")?.querySelector<HTMLElement>(".strip");
    if (!box || !flyer || !panel || !strip) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Le panneau a déjà sa hauteur finale : `to` est la place définitive de l’image dans la bande.
    const from = source(strip);
    const to = box.getBoundingClientRect();
    const timing = { duration: OPEN_MS, easing: OPEN_EASING };

    panel.classList.add("is-flying");
    const flight = flyer.animate([placeIn(from, to), placeIn(to, to)], timing);
    const animations = [flight, ...inside({ flyer, strip, from, to, timing })];

    const land = () => panel.classList.remove("is-flying");
    flight.finished.then(land, () => {});
    return () => {
      animations.forEach((animation) => animation.cancel());
      land();
    };
    // Seulement à l’ouverture (`ready` ne repasse jamais à faux) : les paramètres ne changent
    // pas tant que le panneau reste monté.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
}

// ---------- Mosaïque d’un projet ----------
// Le texte en haut à gauche, puis toutes les images, dans l’ordre, en rangées justifiées :
// chaque rangée remplit la largeur, et chaque image garde ses proportions (rien n’est
// recadré). Parmi toutes les façons de couper la suite en rangées, on garde celle qui montre
// les images le plus grand en tenant dans le panneau, sans défilement. Le texte partage la
// première rangée avec des images, ou la prend seul (utile pour une image très large).

type Mosaic = { text: Rect; images: Rect[]; full: boolean };

type Space = {
  width: number;
  height: number;
  gap: number;
  textWidth: number; // largeur du texte, fixée en CSS (.mosaic-text)
  textHeight: number; // hauteur de son contenu à cette largeur
};

// Toutes les coupes de n images en rangées consécutives ; au-delà de 14 images (plus de
// 8 000 coupes), seulement des rangées équilibrées, pour 1 à n rangées.
function cuts(ratios: number[]): number[][][] {
  const n = ratios.length;
  const rowsOf = (ends: number[]) =>
    ends.map((end, j) =>
      Array.from({ length: end - (ends[j - 1] ?? 0) }, (_, k) => (ends[j - 1] ?? 0) + k),
    );
  if (n <= 14) {
    return Array.from({ length: 2 ** Math.max(n - 1, 0) }, (_, mask) => {
      const ends = [];
      for (let i = 1; i < n; i++) if (mask & (1 << (i - 1))) ends.push(i);
      return rowsOf([...ends, n]);
    });
  }
  const total = sum(ratios);
  return Array.from({ length: n }, (_, k) => {
    const ends: number[] = [];
    let acc = 0;
    ratios.forEach((r, i) => {
      acc += r;
      if (ends.length < k && acc >= (total * (ends.length + 1)) / (k + 1)) ends.push(i + 1);
    });
    return rowsOf([...new Set([...ends, n])]);
  });
}

function arrange(ratios: number[], space: Space): Mosaic {
  const { width: W, height: H, gap: g, textWidth: tw, textHeight: th } = space;
  type Plan = { rows: number[][]; alone: boolean; width: number; heights: number[] };
  let best: { plan: Plan; ok: boolean; score: number } | null = null;

  for (const rows of cuts(ratios)) {
    for (const alone of [false, true]) {
      if (alone && rows.length === 0) continue;
      // chaque rangée : sa somme de proportions et la largeur prise par les intervalles
      // (et par le texte, s’il est dans la première rangée)
      const R = rows.map((row) => sum(row.map((i) => ratios[i])));
      const fixed = rows.map((row, j) => g * (row.length - 1) + (j === 0 && !alone ? tw + g : 0));
      const above = alone ? th + g : 0; // le texte seul sur sa rangée
      const gaps = g * (rows.length - 1);
      const heightAt = (w: number) => R.map((r, j) => (w - fixed[j]) / r);
      let width = W;
      if (above + gaps + sum(heightAt(W)) > H) {
        // trop haut : on rétrécit la mosaïque jusqu’à ce qu’elle tienne
        width =
          (H - above - gaps + sum(fixed.map((f, j) => f / R[j]))) / sum(R.map((r) => 1 / r));
      }
      const heights = heightAt(width);
      if (heights.some((h) => h <= 0) || (alone && width < tw)) continue;
      const textRow = alone ? th : heights[0];
      const ok = textRow >= th - 1;
      // la taille des images (la racine de leur surface : une grande image ne vaut pas qu’on
      // en rapetisse trois) ; si le texte déborde, la mosaïque qui lui laisse le plus de place
      const score = ok
        ? sum(rows.flatMap((row, j) => row.map((i) => heights[j] * Math.sqrt(ratios[i]))))
        : textRow;
      if (!best || (ok && !best.ok) || (ok === best.ok && score > best.score)) {
        best = { plan: { rows, alone, width, heights }, ok, score };
      }
    }
  }

  if (!best) {
    return { text: { left: 0, top: 0, width: tw, height: th }, images: [], full: false };
  }
  const { rows, alone, width, heights } = best.plan;
  const total = (alone ? th + g : 0) + sum(heights) + g * (rows.length - 1);
  const x0 = Math.max(0, (W - width) / 2);
  const y0 = Math.max(0, (H - total) / 2);
  const images: Rect[] = [];
  let top = y0 + (alone ? th + g : 0);
  rows.forEach((row, j) => {
    let left = x0 + (j === 0 && !alone ? tw + g : 0);
    for (const i of row) {
      const w = heights[j] * ratios[i];
      images[i] = { left, top, width: w, height: heights[j] };
      left += w + g;
    }
    top += heights[j] + g;
  });
  return {
    text: { left: x0, top: y0, width: tw, height: alone ? th : heights[0] },
    images,
    full: true,
  };
}

// Position absolue d’une case, arrondie au pixel pour des bords nets.
const placed = (rect: Rect): CSSProperties => ({
  left: Math.round(rect.left),
  top: Math.round(rect.top),
  width: Math.round(rect.left + rect.width) - Math.round(rect.left),
  height: Math.round(rect.top + rect.height) - Math.round(rect.top),
});

// Sur mobile (même seuil que globals.css), pas de mosaïque : le texte puis les images, en
// pleine largeur, dans un panneau qui défile.
const MOBILE = "(max-width: 800px)";

// `fromStrip` : ouvert en cliquant la bande (donc survolée ou focus, avec sa teinte) plutôt
// qu’avec la flèche. On ne peut pas le lire sur la bande : elle devient `inert` à l’ouverture
// et perd son :hover.
function ProjectPanel({
  project,
  fromStrip,
}: {
  project: Project;
  fromStrip: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  // null avant la première mesure, "list" sur mobile
  const [mosaic, setMosaic] = useState<Mosaic | "list" | null>(null);
  const ratios = project.gallery.map(({ ratio }) => ratio);
  const ratiosKey = ratios.join();

  useLayoutEffect(() => {
    const container = box.current;
    const content = copy.current;
    const text = content?.parentElement;
    if (!container || !content || !text) return;
    const measure = () => {
      if (window.matchMedia(MOBILE).matches) return setMosaic("list");
      setMosaic(
        arrange(ratios, {
          width: container.clientWidth,
          height: container.clientHeight,
          gap: parseFloat(getComputedStyle(container).columnGap) || 0,
          textWidth: text.offsetWidth,
          textHeight: content.offsetHeight,
        }),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(content); // le texte change de hauteur quand la police arrive
    return () => observer.disconnect();
    // ratios ne change qu’avec ratiosKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratiosKey]);

  // même gris, même teinte de survol que la bande, puis l’image reprend ses couleurs ;
  // le trajet part une fois la mosaïque placée
  useFlightFromStrip(
    media,
    ({ flyer, timing }) => {
      const tint = flyer.querySelector(".panel-media-tint");
      return tint && fromStrip
        ? [tint.animate([{ opacity: 0.9 }, { opacity: 0 }], timing)]
        : [];
    },
    undefined,
    mosaic !== null,
  );

  const grid = mosaic && mosaic !== "list" ? mosaic : null;
  return (
    <div
      className={mosaic === "list" ? "mosaic is-list" : "mosaic"}
      ref={box}
      style={{ "--accent": project.accent } as CSSProperties}
    >
      <div
        className="panel-text mosaic-text"
        style={grid ? placed(grid.text) : undefined}
      >
        <div ref={copy}>
          <h2>{project.title}</h2>
          <p className="panel-role">{project.role}</p>
          <p className="panel-meta">{project.year}</p>
          <p className="panel-desc">{project.description}</p>
          <a
            className="panel-link"
            href={project.url}
            target="_blank"
            rel="noreferrer"
          >
            {project.linkLabel} ↗&#xFE0E;
          </a>
        </div>
      </div>
      {mosaic &&
        project.gallery.map(({ src, ratio }, index) => {
          const rect = grid?.images[index];
          const first = index === 0;
          return (
            <div
              key={src}
              ref={first ? media : undefined}
              className={first ? "panel-media mosaic-tile" : "mosaic-tile"}
              style={
                rect
                  ? placed(rect)
                  : ({ "--ratio": ratio } as CSSProperties)
              }
            >
              <div className="panel-media-img">
                <Image
                  src={src}
                  alt={`${project.title} — image ${index + 1}`}
                  fill
                  // la première image est celle de la bande : même taille demandée, déjà en cache
                  sizes={
                    first
                      ? "100vw"
                      : rect
                        ? `${Math.ceil(rect.width)}px`
                        : "100vw"
                  }
                />
                {first && (
                  <span className="panel-media-tint" aria-hidden="true" />
                )}
              </div>
            </div>
          );
        })}
    </div>
  );
}

// Les portraits font 3984 × 2660 px. Leur cadrage dans la bande du nom et dans le panneau
// reprend celui de globals.css (.strip-name-photo et .panel-portrait-photo) : à changer ensemble.
const PHOTO_W = 3984;
const PHOTO_H = 2660;

// Où la photo est dessinée dans la bande du nom, en coordonnées de l’écran (zoom compris).
function stripPhotoRect(photo: HTMLElement, strip: HTMLElement): Rect {
  const box = photo.getBoundingClientRect();
  const w = photo.offsetWidth;
  const h = photo.offsetHeight;
  const scale = w ? box.width / w : 1;
  let width: number, x: number, y: number;
  if (window.matchMedia("(max-width: 800px)").matches) {
    // mobile : cover, centrée à 50 % 26 %
    width = PHOTO_W * Math.max(w / PHOTO_W, h / PHOTO_H);
    x = (w - width) * 0.5;
    y = (h - (width * PHOTO_H) / PHOTO_W) * 0.26;
  } else {
    // ordinateur : max(140cqw, 1100px) de large, les yeux (29 % de la hauteur) au milieu de la bande
    width = Math.max(1.4 * strip.clientWidth, 1100);
    x = 0;
    y = strip.clientHeight / 2 - 0.29 * ((width * PHOTO_H) / PHOTO_W);
  }
  return {
    left: box.left + x * scale,
    top: box.top + y * scale,
    width: width * scale,
    height: ((width * PHOTO_H) / PHOTO_W) * scale,
  };
}

// Où la photo est dessinée dans le panneau : cover, centrée à 55 % 35 %.
function panelPhotoRect(box: Rect): Rect {
  const k = Math.max(box.width / PHOTO_W, box.height / PHOTO_H);
  const width = PHOTO_W * k;
  const height = PHOTO_H * k;
  return {
    left: box.left + (box.width - width) * 0.55,
    top: box.top + (box.height - height) * 0.35,
    width,
    height,
  };
}

const intersect = (a: Rect, b: DOMRect): Rect => {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  return {
    left,
    top,
    width: Math.min(a.left + a.width, b.right) - left,
    height: Math.min(a.top + a.height, b.bottom) - top,
  };
};

function AboutPanel({
  about,
  fromStrip,
}: {
  about: About;
  fromStrip: boolean;
}) {
  const media = useRef<HTMLDivElement>(null);

  // Comme pour les projets, le portrait part de la bande du nom : le cadre glisse jusqu’à sa
  // colonne et la photo passe de son cadrage dans la bande (sur les yeux) à celui du panneau,
  // en noir et blanc au départ si la bande n’était pas survolée.
  useFlightFromStrip(
    media,
    ({ flyer, strip, from, to, timing }) => {
      const photo = strip.querySelector<HTMLElement>(".strip-name-photo");
      if (!photo) return [];
      const start = placeIn(stripPhotoRect(photo, strip), from);
      const end = placeIn(panelPhotoRect(to), to);
      const animations = [
        ...flyer.querySelectorAll<HTMLElement>(".panel-portrait-photo"),
      ].map((layer) => layer.animate([start, end], timing));
      const bw = flyer.querySelector(".panel-portrait-bw");
      if (bw && !fromStrip)
        animations.push(bw.animate([{ opacity: 1 }, { opacity: 0 }], timing));
      return animations;
    },
    // le cadre part de la partie visible de la photo (sur mobile, la moitié droite de la bande)
    (strip) => {
      const photo = strip.querySelector<HTMLElement>(".strip-name-photo");
      const rect = strip.getBoundingClientRect();
      return photo ? intersect(photo.getBoundingClientRect(), rect) : rect;
    },
  );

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
        {about.cv && (
          <a className="panel-link" href={about.cv} download>
            Télécharger le CV ↓&#xFE0E;
          </a>
        )}
        <h3>Contact</h3>
        <a className="panel-mail" href={`mailto:${about.email}`}>
          {about.email}
        </a>
      </div>
      <div className="panel-media" ref={media}>
        <div
          className="panel-media-img panel-portrait"
          style={
            {
              "--portrait": backgroundImage(about.portrait),
              "--portrait-bw": backgroundImage(about.portraitBw),
              "--portrait-fun": backgroundImage(about.portraitFun),
            } as CSSProperties
          }
          role="img"
          aria-label="Portrait de Benjamin Brahovic"
        >
          <span className="panel-portrait-photo" aria-hidden="true" />
          <span
            className="panel-portrait-photo panel-portrait-bw"
            aria-hidden="true"
          />
        </div>
      </div>
    </>
  );
}

export default function Home({
  projects,
  about,
}: {
  projects: Project[];
  about: About;
}) {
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
      setActive((current) =>
        current === null
          ? current
          : (current + delta + rows.length) % rows.length,
      );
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
        <button
          type="button"
          onClick={close}
          aria-label="Benjamin Brahovic, retour à l’accueil"
        >
          Benjamin Brahovic
        </button>
      </header>

      <div className="frame" style={frameVars(rows)}>
        <div
          className="strips"
          style={{
            gridTemplateRows: tracks.join(" "),
            transform: `translateY(${offset})`,
          }}
        >
          {rows.map((row, i) => {
            const isOpen = i === active;
            const label =
              row.kind === "about" ? "Benjamin Brahovic" : row.project.title;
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
                        "--portrait": backgroundImage(about.portraitBw),
                        "--portrait-hover": backgroundImage(about.portrait),
                      } as CSSProperties
                    }
                    onClick={() => open(i)}
                    inert={isOpen}
                  >
                    <span className="strip-name-photo" aria-hidden="true" />
                    <span
                      className="strip-name-photo strip-name-hover"
                      aria-hidden="true"
                    />
                    <StripTitle
                      title="Benjamin Brahovic"
                      subtitle={about.role}
                    />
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
                    <StripTitle
                      title={row.project.title}
                      subtitle={row.project.role}
                    />
                  </button>
                )}

                {isOpen && (
                  <section
                    className="panel panel-flight"
                    style={{ height: tracks[i] }}
                    role="region"
                    aria-label={label}
                  >
                    <button
                      type="button"
                      className="panel-arrow panel-home"
                      onClick={() => step(-1)}
                      aria-label="Projet précédent"
                    >
                      ←
                    </button>
                    <div
                      className={
                        row.kind === "about"
                          ? "panel-body"
                          : "panel-body panel-body-mosaic"
                      }
                    >
                      {row.kind === "about" ? (
                        <AboutPanel about={about} fromStrip={fromStrip} />
                      ) : (
                        <ProjectPanel
                          project={row.project}
                          fromStrip={fromStrip}
                        />
                      )}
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
