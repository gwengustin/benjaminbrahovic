# Benjamin Brahovic

Site portfolio construit avec Next.js, React et TypeScript, exporté en site statique.

- `content/projects.json` : la liste des projets (affichés du plus récent au plus ancien), modifiable depuis Pages CMS.
- `src/app/page.tsx` : lit cette liste et calcule la couleur de chaque projet.
- `src/app/home.tsx` : la page (bandes, panneaux, animations).
- `src/app/accent.ts` : la couleur de survol de chaque bande, extraite de son image au build.
- `src/app/globals.css` : tous les styles.
- `public/projects/` : les images des projets ; `public/Ben*.jpg` : les portraits.

## Modifier les projets (Pages CMS)

Les projets se modifient sans toucher au code, sur [app.pagescms.org](https://app.pagescms.org) : se connecter avec un compte GitHub qui a accès en écriture au dépôt, ouvrir le dépôt, puis **Projets**. Les images sont téléversées dans `public/projects/` (jpg, png ou webp, de préférence en paysage).

Chaque enregistrement crée un commit sur `main`, qui relance le déploiement : le site est à jour une à deux minutes plus tard (suivi dans l’onglet **Actions** du dépôt). Si le build échoue, l’ancienne version reste en ligne.

La configuration de l’interface (champs, libellés, dossier des images) est dans `.pages.yml`.

## Développement

```powershell
npm install
npm run dev
```

Ouvrir http://localhost:3000.

## Vérifications

```powershell
npm run lint
npm run build
```

## Déploiement GitHub Pages

Chaque push sur `main` lance le workflow `.github/workflows/deploy-pages.yml` : il construit le site (`npm run build`, export statique dans `out/`) et le publie sur GitHub Pages.

### Réglages GitHub (Settings > Pages)

- **Source : GitHub Actions.** Ne pas choisir « Deploy from a branch » : dans ce mode, GitHub publie les fichiers du dépôt tels quels (passés par Jekyll), c’est-à-dire ce README, et non le portfolio.
- **Custom domain : `brahovic.daskren.ch`.** Avec la source GitHub Actions, le domaine se règle ici ; les fichiers `CNAME` ne sont pas lus.
- **Enforce HTTPS** : à cocher une fois le certificat validé.

Après un changement de ces réglages, relancer le dernier déploiement : **Actions > Build and deploy GitHub Pages > Re-run all jobs**.

### Fichiers `CNAME`

Le domaine est écrit dans deux fichiers, à garder tous les deux :

- `public/CNAME` : copié dans le site exporté (`out/CNAME`).
- `CNAME` à la racine : sert si la source repasse un jour sur « Deploy from a branch » ; sans lui, le domaine se détache du site et répond par un 404 « There isn’t a GitHub Pages site here ».

### DNS

Chez le fournisseur DNS, l’enregistrement suivant :

```text
Type : CNAME
Nom : brahovic
Valeur : gwengustin.github.io
Proxy : désactivé
```

### En cas de 404 « There isn’t a GitHub Pages site here »

Le DNS fonctionne (le domaine arrive bien chez GitHub), mais aucun site Pages n’est rattaché au domaine. Vérifier dans **Settings > Pages** que la source est **GitHub Actions** et que le champ **Custom domain** contient `brahovic.daskren.ch`, puis relancer le déploiement.
