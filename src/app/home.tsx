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
  slug: string; // adresse de sa page, /<slug>/ (voir projects.ts)
  title: string;
  year: string;
  role: string;
  description: string;
  image: string;
  images?: string[];
  url?: string; // facultatif : sans lien, pas de bouton
  linkLabel: string; // texte du lien vers la fiche du film, suivi d’une flèche ↗
  accent: string; // couleur du survol, extraite de l’image au build (voir projects.ts)
  // image principale puis galerie, avec le format de chaque image lu au build (voir projects.ts)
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
// `extra` : un projet absent de l’accueil, ouvert depuis son adresse (voir [slug]/page.tsx).
// Sa bande n’existe que le temps qu’il reste ouvert, sans hauteur au repos : l’accueil garde
// ses bandes, et les flèches ne le parcourent pas.
type Row =
  | { kind: "project"; project: Project; extra?: boolean }
  | { kind: "about" };

export type Extra = { project: Project; before: string | null }; // before : slug de la bande qui le suit

// La clé d’une bande : le slug du projet, qui est aussi son adresse ; "" pour la bande du nom,
// qui n’a pas d’adresse.
const ABOUT = "";
const rowKey = (row: Row) => (row.kind === "about" ? ABOUT : row.project.slug);
const urlOf = (key: string | null) => (key ? `/${key}/` : "/");
const keyOfPath = (pathname: string) =>
  decodeURIComponent(pathname).replace(/^\/+|\/+$/g, "") || null;

function buildRows(projects: Project[], extra?: Extra): Row[] {
  const half = Math.ceil(projects.length / 2);
  const rows: Row[] = [
    ...projects
      .slice(0, half)
      .map((project) => ({ kind: "project" as const, project })),
    { kind: "about" },
    ...projects
      .slice(half)
      .map((project) => ({ kind: "project" as const, project })),
  ];
  if (extra) {
    const at = rows.findIndex(
      (row) => row.kind === "project" && row.project.slug === extra.before,
    );
    rows.splice(at === -1 ? rows.length : at, 0, {
      kind: "project",
      project: extra.project,
      extra: true,
    });
  }
  return rows;
}

const isExtra = (row: Row) => row.kind === "project" && row.extra === true;

// Hauteurs en « unités de bande » (u). La bande du nom fait 1,6 u, la bande d’un projet hors
// accueil 0 (ouverte, elle prend tout le cadre comme les autres). Entre deux bandes, un filet
// de --line-w : --u dans globals.css se calcule à partir de ces deux nombres (frameVars).
const rowSize = (row: Row) =>
  row.kind === "about" ? 1.6 : isExtra(row) ? 0 : 1;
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
  const full = length(sum(base), rows.length - 1); // tout le cadre : la hauteur d’un panneau
  if (active === null) {
    return {
      tracks: base.map((size) => length(size)),
      offset: length(0),
      visible: base.map(() => true),
      full,
    };
  }
  const tracks = base.map((size, i) => (i === active ? full : length(size)));
  // on remonte de toutes les bandes au-dessus de la bande ouverte, et de leurs filets
  const offset = length(-sum(base.slice(0, active)), -active);
  const visible = base.map((_, i) => i === active);
  return { tracks, offset, visible, full };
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
// Durée du rideau : un panneau qui se referme vers le centre, ou s’ouvre depuis le centre
// (--duration-shutter dans globals.css).
const SHUT_MS = 350;
// Durée du glissement d’un projet à l’autre (flèches, clavier, molette, doigt), plus courte
// que l’ouverture pour enchaîner les projets (--duration-slide dans globals.css).
const SLIDE_MS = 450;

// Molette : au-delà de WHEEL_THRESHOLD px dans un sens, on passe au projet voisin. Un silence
// de WHEEL_GAP_MS entre deux événements termine le geste. Si la molette tourne encore
// WHEEL_REPEAT_MS après un passage, on passe au projet suivant (voir onWheel). Doigt : un
// balayage d’au moins SWIPE_MIN px. Vers le bas, un balayage qui part du haut de l’écran
// (REFRESH_ZONE, en part de sa hauteur) est laissé au navigateur, qui recharge la page.
const WHEEL_THRESHOLD = 40;
const WHEEL_GAP_MS = 250;
const WHEEL_REPEAT_MS = 600;
const SWIPE_MIN = 60;
const REFRESH_ZONE = 0.2;

// Les derniers événements d’un geste poussent-ils autant que les précédents ? L’élan du pavé
// tactile, lui, faiblit : la moyenne des plus récents baisse, même si chacun varie beaucoup.
function stillPushing(sizes: number[]) {
  const half = Math.floor(sizes.length / 2);
  if (half < 2) return false;
  const mean = (values: number[]) => sum(values) / values.length;
  const older = mean(sizes.slice(0, half));
  const newer = mean(sizes.slice(half));
  return newer >= 8 && newer >= older;
}

// Un élément sous le pointeur, ou l’un de ses parents, peut-il encore défiler dans ce sens ?
function scrollsInside(target: EventTarget | null, deltaY: number) {
  for (
    let el = target instanceof Element ? target : null;
    el && el !== document.body;
    el = el.parentElement
  ) {
    const { overflowY } = getComputedStyle(el);
    if (overflowY !== "auto" && overflowY !== "scroll") continue;
    if (el.scrollHeight <= el.clientHeight) continue;
    if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    if (deltaY < 0 && el.scrollTop > 0) return true;
  }
  return false;
}

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    if (reducedMotion()) return;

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

// À la fermeture vers l’accueil, l’inverse de l’ouverture : la première image regagne sa
// bande, qui rétrécit, et reprend son gris. Le reste du panneau s’efface (globals.css,
// .panel.is-closing).
function useFlightToStrip(
  media: RefObject<HTMLDivElement | null>,
  closing: boolean,
) {
  useLayoutEffect(() => {
    if (!closing) return;
    const box = media.current;
    const flyer = box?.querySelector<HTMLElement>(".panel-media-img");
    const panel = box?.closest<HTMLElement>(".panel");
    const row = box?.closest<HTMLElement>(".row");
    const frame = row?.closest<HTMLElement>(".frame");
    if (!box || !flyer || !panel || !row || !frame || reducedMotion()) return;

    // La bande d’arrivée, dans le repère de la bande qui rétrécit : son haut, toute sa largeur,
    // une unité de bande (--u) de haut.
    const probe = document.createElement("div");
    probe.style.height = "var(--u)";
    frame.append(probe);
    const u = probe.getBoundingClientRect().height;
    probe.remove();
    const { left, top, width } = row.getBoundingClientRect();
    const strip = { left, top, width, height: u };
    const to = box.getBoundingClientRect();
    const timing = {
      duration: OPEN_MS,
      easing: OPEN_EASING,
      fill: "forwards" as const,
    };

    panel.classList.add("is-flying");
    const animations = [
      flyer.animate([placeIn(to, to), placeIn(strip, to)], timing),
    ];
    // même gris et même léger agrandissement que l’image de la bande (.strip img)
    const img = flyer.querySelector("img");
    if (img)
      animations.push(
        img.animate(
          [
            { filter: "none", transform: "none" },
            {
              filter: "grayscale(1) contrast(0.85) brightness(0.72)",
              transform: "scale(1.02)",
            },
          ],
          timing,
        ),
      );
    return () => animations.forEach((animation) => animation.cancel());
  }, [media, closing]);
}

// `fromStrip` : ouvert en cliquant la bande (donc survolée ou focus, avec sa teinte) plutôt
// qu’avec la flèche. On ne peut pas le lire sur la bande : elle devient `inert` à l’ouverture
// et perd son :hover. `zoom` : ouvert depuis l’accueil, l’image part de la bande (sinon le
// panneau s’ouvre depuis le centre, sans trajet). `closing` : il se referme vers l’accueil.
function ProjectPanel({
  project,
  fromStrip,
  zoom,
  closing,
}: {
  project: Project;
  fromStrip: boolean;
  zoom: boolean;
  closing: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  // l’arrivée compte à l’ouverture seulement : elle change ensuite pour les panneaux suivants
  const [flies] = useState(zoom);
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
    flies && mosaic !== null,
  );
  useFlightToStrip(media, closing);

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
          {project.url && (
            <a
              className="panel-link"
              href={project.url}
              target="_blank"
              rel="noreferrer"
            >
              {project.linkLabel} ↗&#xFE0E;
            </a>
          )}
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
  zoom,
}: {
  about: About;
  fromStrip: boolean;
  zoom: boolean;
}) {
  const media = useRef<HTMLDivElement>(null);
  const [flies] = useState(zoom); // voir ProjectPanel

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
    flies,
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

// `initial` : le slug du projet ouvert au chargement (page d’un projet, [slug]/page.tsx).
// L’adresse suit le panneau ouvert : /<slug>/ pour un projet, / pour l’accueil et la bande du
// nom. Ouvrir ajoute une entrée à l’historique, les flèches la remplacent : le bouton retour
// du navigateur revient à l’accueil.
export default function Home({
  projects,
  about,
  initial,
  extra,
}: {
  projects: Project[];
  about: About;
  initial?: string;
  extra?: Extra;
}) {
  // la clé de la bande ouverte (rowKey), null si tout est fermé
  const [active, setActive] = useState<string | null>(initial ?? null);
  const [fromStrip, setFromStrip] = useState(false);
  // Comment le panneau ouvert est arrivé : "zoom", sa bande s’est agrandie depuis l’accueil ;
  // "slide", il a poussé le précédent (flèches) ; "shutter", il s’est ouvert depuis le centre.
  const [arrival, setArrival] = useState<"zoom" | "slide" | "shutter">("zoom");
  // Flèches : le panneau précédent, poussé hors du cadre par le nouveau, reste là le temps du
  // glissement. `down` : le nouveau vient d’en dessous (suivant) et pousse l’ancien vers le haut.
  const [pushed, setPushed] = useState<{ key: string; down: boolean } | null>(null);
  const [lastDown, setLastDown] = useState(true); // sens du dernier glissement
  // le panneau ouvert se referme vers le centre (projet hors accueil, avant l’accueil)
  const [leaving, setLeaving] = useState(false);
  // la bande qui se referme en zoom vers l’accueil : son panneau reste là le temps du trajet
  const [closing, setClosing] = useState<string | null>(null);
  // les bandes changent de place sans glisser (rideau : on ne voit pas les autres défiler)
  const [instant, setInstant] = useState(false);
  // la bande du projet hors accueil : là tant qu’il est ouvert, puis le temps de se refermer
  const [extraShown, setExtraShown] = useState(extra !== undefined);
  const extraOpen = extra !== undefined && active === extra.project.slug;

  const rows = useMemo(
    () => buildRows(projects, extraShown ? extra : undefined),
    [projects, extra, extraShown],
  );
  const found = rows.findIndex((row) => rowKey(row) === active);
  const activeIndex = active === null || found === -1 ? null : found;

  // les bandes que parcourent les flèches, de haut en bas : celles de l’accueil, sans boucler
  const tour = useMemo(() => rows.filter((row) => !isExtra(row)).map(rowKey), [rows]);
  const at = active === null ? -1 : tour.indexOf(active);
  const hasPrev = at > 0;
  const hasNext = at !== -1 && at < tour.length - 1;

  // Passer d’un état à l’autre. Depuis l’accueil, la bande s’agrandit (zoom) ; vers l’accueil,
  // une bande de l’accueil rétrécit (zoom), un projet hors accueil se referme vers le centre
  // (rideau) ; d’un panneau de l’accueil à un autre, le nouveau s’ouvre en poussant l’ancien :
  // la grille des bandes glisse, et les deux panneaux restent collés l’un à l’autre.
  const timer = useRef<number | undefined>(undefined);
  const extraSlug = extra?.project.slug;
  const moveTo = useCallback(
    (to: string | null) => {
      const from = active;
      if (to === from) return;
      window.clearTimeout(timer.current);
      setLeaving(false);
      setPushed(null);
      if (to === extraSlug) setExtraShown(true);
      if (from === null) {
        setClosing(null);
        setInstant(false);
        setArrival("zoom");
        setActive(to);
        return;
      }
      if (to === null && from !== extraSlug) {
        setInstant(false);
        setClosing(from);
        setActive(null);
        timer.current = window.setTimeout(() => setClosing(null), OPEN_MS);
        return;
      }
      if (to !== null && from !== extraSlug && to !== extraSlug) {
        const keys = rows.map(rowKey);
        const goesDown = keys.indexOf(to) > keys.indexOf(from);
        setInstant(false);
        setClosing(null);
        setPushed({ key: from, down: goesDown });
        setLastDown(goesDown);
        setArrival("slide");
        setFromStrip(false);
        setActive(to);
        timer.current = window.setTimeout(() => setPushed(null), SLIDE_MS);
        return;
      }
      setLeaving(true);
      timer.current = window.setTimeout(
        () => {
          setLeaving(false);
          setInstant(true);
          setArrival("shutter");
          setFromStrip(false);
          setActive(to);
        },
        reducedMotion() ? 0 : SHUT_MS,
      );
    },
    [active, extraSlug, rows],
  );
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const go = useCallback(
    (key: string | null, how: "push" | "replace") => {
      moveTo(key);
      const url = urlOf(key);
      if (how === "replace") window.history.replaceState(null, "", url);
      else if (key !== null || url !== window.location.pathname)
        window.history.pushState(null, "", url);
    },
    [moveTo],
  );

  const open = (i: number) => {
    setFromStrip(true);
    go(rowKey(rows[i]), "push");
  };
  const close = useCallback(() => go(null, "push"), [go]);
  // Un pas demandé pendant un glissement (flèche, clavier, molette, doigt) attend la fin de
  // celui-ci, un seul à la fois. Renvoie vrai si le projet a changé tout de suite.
  const queued = useRef(0);
  const step = useCallback(
    (delta: number) => {
      const next = at + delta;
      if (at === -1 || next < 0 || next >= tour.length) {
        queued.current = 0;
        return false;
      }
      if (leaving || pushed) {
        queued.current = Math.max(-1, Math.min(1, queued.current + delta)); // un seul en attente
        return false;
      }
      go(tour[next], "replace");
      return true;
    },
    [at, tour, go, leaving, pushed],
  );
  useEffect(() => {
    const pending = queued.current;
    if (leaving || pushed || pending === 0) return;
    const delta = Math.sign(pending);
    queued.current = 0;
    if (step(delta)) queued.current = pending - delta;
  }, [leaving, pushed, step]);

  // boutons précédent et suivant du navigateur
  useEffect(() => {
    const onPop = () => {
      const key = keyOfPath(window.location.pathname);
      setFromStrip(false);
      const known =
        key !== null && (key === extraSlug || projects.some((p) => p.slug === key));
      moveTo(known ? key : null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [projects, extraSlug, moveTo]);

  // le projet hors accueil refermé : sa bande disparaît une fois l’accueil revenu
  useEffect(() => {
    if (!extraShown || extraOpen) return;
    const timer = setTimeout(() => setExtraShown(false), OPEN_MS);
    return () => clearTimeout(timer);
  }, [extraShown, extraOpen]);

  // le titre de l’onglet suit le projet ouvert (même titre que sa page, voir [slug]/page.tsx)
  const openRow = activeIndex === null ? null : rows[activeIndex];
  const openTitle = openRow?.kind === "project" ? openRow.project.title : null;
  useEffect(() => {
    document.title = openTitle
      ? `${openTitle} — Benjamin Brahovic`
      : "Benjamin Brahovic";
  }, [openTitle]);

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

  // La molette et le pavé tactile, comme les flèches. Un coup de molette ou un balayage fait
  // passer un projet ; si la molette continue de tourner, ou si un nouveau balayage commence
  // pendant l’élan du précédent, un autre au bout de WHEEL_REPEAT_MS. L’élan du pavé tactile,
  // qui envoie encore des événements pendant une seconde mais de plus en plus faibles, ne
  // compte pas (stillPushing). Un geste qui commence par faire
  // défiler un texte trop long (ou le panneau, sur mobile) le fait défiler jusqu’au bout sans
  // changer de projet.
  //
  // Pendant un geste, le navigateur envoie tous les événements de molette à l’élément qui était
  // sous le pointeur au début, même une fois retiré de la page : le panneau poussé hors du
  // cadre disparaît à la fin du glissement, et la molette ne répondrait plus avant que la
  // souris bouge. Chaque panneau écoute donc lui-même la molette (catchWheel) : ces événements
  // remontent encore jusqu’à lui une fois retiré, mais plus jusqu’à window.
  const wheel = useRef({
    last: -Infinity,
    sizes: [] as number[], // tailles des derniers événements du geste
    pushing: 0, // nombre d’événements d’affilée où le geste pousse encore (stillPushing)
    sum: 0,
    done: false,
    at: -Infinity,
  });
  const wheelListener = useRef<((event: WheelEvent) => void) | null>(null);
  const caught = useRef(new WeakSet<HTMLElement>());
  const catchWheel = useCallback((panel: HTMLElement | null) => {
    // pas de nettoyage : l’écoute doit survivre au retrait du panneau ; une seule écoute par
    // panneau (en développement, React rattache deux fois chaque ref)
    if (!panel || caught.current.has(panel)) return;
    caught.current.add(panel);
    panel.addEventListener(
      "wheel",
      (event: WheelEvent) => wheelListener.current?.(event),
      { passive: true },
    );
  }, []);
  useEffect(() => {
    if (active === null) return;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? window.innerHeight
            : 1;
      const delta = event.deltaY * unit;
      const size = Math.abs(delta);
      const now = event.timeStamp;
      const gesture = wheel.current;
      if (now - gesture.last > WHEEL_GAP_MS) {
        gesture.sizes = [];
        gesture.pushing = 0;
        gesture.sum = 0;
        gesture.done = false;
      }
      gesture.last = now;
      gesture.sizes = [...gesture.sizes, size].slice(-16);
      gesture.pushing = stillPushing(gesture.sizes) ? gesture.pushing + 1 : 0;
      // trois événements d’affilée : l’élan varie beaucoup, il peut sembler repartir un instant
      if (gesture.done && now - gesture.at >= WHEEL_REPEAT_MS && gesture.pushing >= 3) {
        gesture.sum = 0;
        gesture.done = false;
      }
      if (gesture.done) return;
      if (scrollsInside(event.target, event.deltaY)) {
        gesture.done = true;
        return;
      }
      if (Math.sign(delta) !== Math.sign(gesture.sum)) gesture.sum = 0;
      gesture.sum += delta;
      if (Math.abs(gesture.sum) < WHEEL_THRESHOLD) return;
      gesture.done = true;
      gesture.at = now;
      step(gesture.sum > 0 ? 1 : -1);
    };
    wheelListener.current = onWheel;
    // ailleurs que sur un panneau (les bandeaux noirs) ; sur un panneau, voir catchWheel
    const onWindowWheel = (event: WheelEvent) => {
      if (!(event.target instanceof Element && event.target.closest(".panel"))) onWheel(event);
    };
    window.addEventListener("wheel", onWindowWheel, { passive: true });
    return () => {
      wheelListener.current = null;
      window.removeEventListener("wheel", onWindowWheel);
    };
  }, [active, step]);

  // Le doigt, sur mobile : un balayage vers le haut ouvre le projet suivant, vers le bas le
  // précédent. Comme pour la molette, un panneau qui peut encore défiler dans ce sens défile ;
  // arrivé au bout, le balayage suivant change de projet.
  // Vers le bas, le navigateur mobile recharge aussi la page (tirer pour rafraîchir). Les deux
  // gestes se partagent l’écran : parti du haut (REFRESH_ZONE), le balayage recharge ; parti de
  // plus bas, il ouvre le projet précédent, et onMove retient le navigateur. Sur le premier
  // projet, qui n’a pas de précédent, le navigateur recharge d’où que parte le doigt.
  useEffect(() => {
    if (active === null) return;
    let start: { x: number; y: number; next: boolean; prev: boolean } | null = null;
    // le geste est-il à nous ? décidé au premier mouvement : ensuite, le navigateur ne le rend plus
    let held: boolean | null = null;
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      held = null;
      start =
        event.touches.length === 1
          ? {
              x: touch.clientX,
              y: touch.clientY,
              next: !scrollsInside(event.target, 1),
              prev:
                at > 0 &&
                touch.clientY > window.innerHeight * REFRESH_ZONE &&
                !scrollsInside(event.target, -1),
            }
          : null;
    };
    const onMove = (event: TouchEvent) => {
      if (!start) return;
      if (held === null) {
        const touch = event.touches[0];
        const down = touch.clientY - start.y;
        held = start.prev && down > 0 && down >= Math.abs(touch.clientX - start.x);
      }
      if (held && event.cancelable) event.preventDefault();
    };
    const onEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (!start || !touch) return;
      const dx = touch.clientX - start.x;
      const dy = start.y - touch.clientY; // positif : le doigt est monté
      const { next, prev } = start;
      start = null;
      if (Math.abs(dy) < SWIPE_MIN || Math.abs(dy) < Math.abs(dx) * 1.5) return;
      if (dy > 0 && next) step(1);
      if (dy < 0 && prev) step(-1);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    // passive: false, sinon preventDefault est ignoré
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [active, at, step]);

  const { tracks, offset, visible, full } = layout(rows, activeIndex);
  // le titre d’une bande sur deux est à droite, en commençant par la première ; la bande d’un
  // projet hors accueil ne décale pas les suivantes
  let homeIndex = 0;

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
          className={
            "strips" + (instant ? " is-instant" : pushed ? " is-slide" : "")
          }
          style={{
            gridTemplateRows: tracks.join(" "),
            transform: `translateY(${offset})`,
          }}
        >
          {rows.map((row, i) => {
            const isOpen = i === activeIndex;
            const isClosing = closing !== null && rowKey(row) === closing;
            const isPushed = pushed !== null && rowKey(row) === pushed.key;
            // Pendant le glissement, chaque panneau reste collé à l’autre : celui du dessus par
            // son bas, celui du dessous par son haut (par défaut, un panneau est calé en haut).
            const bottom = isPushed
              ? pushed.down
              : isOpen && arrival === "slide" && !lastDown;
            // fond noir derrière le rideau (la bande ne doit pas se voir au centre)
            const shutter = isOpen && (arrival === "shutter" || leaving);
            const label =
              row.kind === "about" ? "Benjamin Brahovic" : row.project.title;
            const right = homeIndex % 2 === 0;
            if (!isExtra(row)) homeIndex++;
            return (
              <div
                key={rowKey(row) || "about"}
                className={
                  "row" +
                  (isOpen || isClosing || isPushed ? " is-open" : "") +
                  (shutter ? " is-shutter" : "") +
                  (right ? " is-right" : "")
                }
                inert={!visible[i] || (isExtra(row) && !isOpen)}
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

                {(isOpen || isClosing || isPushed) && (
                  <section
                    className={
                      "panel" +
                      (row.kind === "about" ? " panel-about" : "") +
                      (isClosing
                        ? " is-closing"
                        : isPushed
                          ? " is-pushed"
                          : arrival === "shutter"
                            ? " is-entering"
                            : arrival === "slide"
                              ? " is-sliding"
                              : " panel-flight") +
                      (bottom ? " is-bottom" : "") +
                      (isOpen && leaving ? " is-leaving" : "")
                    }
                    style={{ height: full }}
                    ref={catchWheel}
                    role="region"
                    aria-label={label}
                    inert={isClosing || isPushed}
                  >
                    {/* sans flèche, sa place reste vide : le panneau ne bouge pas */}
                    {hasPrev ? (
                      <button
                        type="button"
                        className="panel-arrow panel-home"
                        onClick={() => step(-1)}
                        aria-label="Projet précédent"
                      >
                        <span className="panel-arrow-glyph">←</span>
                      </button>
                    ) : (
                      <span
                        className="panel-arrow panel-home is-none"
                        aria-hidden="true"
                      >
                        <span className="panel-arrow-glyph">←</span>
                      </span>
                    )}
                    <div
                      className={
                        row.kind === "about"
                          ? "panel-body"
                          : "panel-body panel-body-mosaic"
                      }
                    >
                      {row.kind === "about" ? (
                        <AboutPanel
                          about={about}
                          fromStrip={fromStrip}
                          zoom={arrival === "zoom"}
                        />
                      ) : (
                        <ProjectPanel
                          project={row.project}
                          fromStrip={fromStrip}
                          zoom={arrival === "zoom"}
                          closing={isClosing}
                        />
                      )}
                    </div>
                    {hasNext ? (
                      <button
                        type="button"
                        className="panel-arrow panel-next"
                        onClick={() => step(1)}
                        aria-label="Projet suivant"
                      >
                        <span className="panel-arrow-glyph">→</span>
                      </button>
                    ) : (
                      <span
                        className="panel-arrow panel-next is-none"
                        aria-hidden="true"
                      >
                        <span className="panel-arrow-glyph">→</span>
                      </span>
                    )}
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
