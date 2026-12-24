# Design system — typographie

Le site n’utilise que **4 styles de texte**. Toutes les tailles sortent d’une même échelle,
la **quarte juste** (rapport **1,333**), qui part de 16 px. Les valeurs vivent dans
[src/app/globals.css](src/app/globals.css), section « Typographie » de `:root`. Changer un
jeton change le style partout.

## L’échelle

Chaque pas multiplie le précédent par 1,333.

| Pas        | Taille  | Utilisé par               |
| ---------- | ------- | ------------------------- |
| `step--1`  | 12 px   | Étiquette                 |
| `step-0`   | 16 px   | Texte                     |
| `step-1`   | 21,3 px | Intertitre                |
| `step-2`   | 28,4 px | Titre, taille minimale    |
| `step-3`   | 37,9 px | Flèches (icônes)          |
| `step-4`   | 50,5 px | (libre)                   |
| `step-5`   | 67,3 px | Titre, taille maximale    |

Pour ajouter une taille, on prend un pas de l’échelle, jamais une valeur en pixels inventée.

## Les 4 styles

| #   | Style      | Jeton            | Taille              | Police et graisse                         | Interligne | Où                                                                |
| --- | ---------- | ---------------- | ------------------- | ----------------------------------------- | ---------- | ----------------------------------------------------------------- |
| 1   | Titre      | `--text-title`   | 28 → 67 px (fluide) | Films : Junicode 700, interlettrage −0,012 em · Nom : Inter 800, −0,035 em | 0,95 / 1   | Titres des films (bandes et pages projet), « Benjamin Brahovic » sur sa bande et dans la bio |
| 2   | Intertitre | `--text-heading` | 21,3 px             | Inter 500                                 | 1,2        | « Benjamin Brahovic » du bandeau noir en haut, « Contact »        |
| 3   | Texte      | `--text-body`    | 16 px               | Inter 400                                 | 1,5        | Bio, description et année d’un projet, adresse e-mail, liens « Télécharger le CV » et « Fiche Swiss Films » (soulignés) |
| 4   | Étiquette  | `--text-label`   | 12 px               | Inter 700                                 | 1,5        | Rôles (« Réalisateur \| Chef Opérateur », « Lighting Designer »)    |

### Titre : deux polices, une taille

Les titres de films gardent leur police à part, **Junicode** (serif). Le nom de Benjamin est
en **Inter** très grasse. Les deux ont exactement la même taille, ce qui fait d’eux un seul
style.

La taille du Titre suit l’écran : `clamp(step-2, min(6,5vh, 4,7vw), step-5)`. Sur mobile, elle
reste à 28 px. Elle monte avec la hauteur et la largeur de l’écran et s’arrête à 67 px. La
hauteur compte parce que les titres doivent tenir dans leur bande. La largeur compte parce
qu’ils doivent tenir dans la colonne de texte.

Deux endroits réduisent encore le titre pour qu’il tienne dans sa colonne :

- Le nom dans la bio reste sur une seule ligne : `min(--text-title, 11cqi)`.
- Le titre d’un projet, dans la colonne étroite de la mosaïque : `min(--text-title, 14cqi)`.

## Hors des 4 styles

- **Flèches des panneaux** (↑ ↓) : ce sont des icônes, pas du texte. Elles utilisent
  `--icon-arrow` (pas 3, soit 37,9 px), en Inter 300.

## Règles

1. Aucun `font-size` en pixels dans le CSS : seulement les jetons `--text-*` (et `--icon-arrow`).
2. Pas de 5ᵉ style. Si un nouveau texte ne rentre dans aucun des quatre, on revoit le texte
   avant d’ajouter un style.
3. Les variantes sont limitées à la police du Titre (Junicode pour les films, Inter pour le
   nom). Les autres styles ont une seule police et une seule graisse.
4. Les couleurs ne changent pas le style : un texte gris ou blanc reste le même style.
