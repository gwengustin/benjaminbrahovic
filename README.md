# Benjamin Brahovic

Site portfolio construit avec Next.js, React et TypeScript, exporté en site statique.

- `content/projects.json` : la liste des projets, modifiable depuis Pages CMS. Seuls les 6 plus récents s’affichent, du plus récent au plus ancien.
- `content/about.json` : la page de Benjamin (rôle, bio, e-mail, portraits, CV), modifiable depuis Pages CMS.
- `src/app/page.tsx` : lit ces deux fichiers et calcule la couleur de chaque projet.
- `src/app/home.tsx` : la page (bandes, panneaux, animations).
- `src/app/accent.ts` : la couleur de survol de chaque bande, extraite de son image au build.
- `src/app/globals.css` : tous les styles.
- `public/projects/` : les images des projets ; `public/portraits/` : les portraits de Benjamin ; `public/documents/` : son CV.

## Modifier le contenu (Pages CMS)

Les projets et la page de Benjamin se modifient sans toucher au code, avec [Pages CMS](https://pagescms.org) : une interface web gratuite qui enregistre les changements directement dans ce dépôt GitHub. Il n’y a ni serveur ni base de données : le contenu reste dans `content/` et les images dans `public/projects/` et `public/portraits/`.

Le menu de Pages CMS a deux entrées : **Projets** et **Ma page**.

### Donner l’accès à quelqu’un

1. La personne crée un compte GitHub (gratuit).
2. Sur GitHub, dans le dépôt : **Settings > Collaborators > Add people**, saisir son identifiant GitHub. Elle accepte l’invitation reçue par e-mail.
3. Elle se connecte sur [app.pagescms.org](https://app.pagescms.org) avec son compte GitHub et ouvre le dépôt. Si le dépôt n’apparaît pas, l’application GitHub « Pages CMS » doit être autorisée sur ce dépôt (GitHub : **Settings > Applications** du compte propriétaire du dépôt).

### Ajouter, modifier ou supprimer un projet

1. Sur app.pagescms.org, ouvrir le dépôt puis **Projets** dans le menu.
2. Ajouter une entrée à la liste, modifier une entrée existante ou en supprimer une.
3. Enregistrer.

### Quels projets s’affichent

Le site affiche **les 6 projets les plus récents**, d’après l’année, du plus récent (en haut) au plus ancien : 3 au-dessus de la bande « Benjamin », 3 en dessous. L’ordre des entrées dans la liste n’a pas d’importance.

- **Ajouter un projet** quand il y en a déjà 6 : s’il est plus récent que le plus ancien affiché, il prend sa place et le plus ancien disparaît du site.
- **Les projets non affichés restent dans la liste** : rien n’est perdu. Si un projet récent est supprimé, le suivant le plus récent réapparaît.
- **À année égale**, c’est l’ordre de la liste qui départage : le projet placé plus haut dans la liste passe avant. Pour faire passer un projet plus ancien, il suffit de supprimer celui qu’il doit remplacer.
- **Moins de 6 projets** : tous s’affichent.

Le nombre de projets affichés se règle dans `src/app/page.tsx` (constante `SHOWN`).

### Les champs d’un projet

Tous les champs sont obligatoires, sauf **Galerie d’images** qui est facultative.

| Champ | Contenu |
|---|---|
| Titre | Le titre du film. |
| Année | Quatre chiffres, par exemple `2026`. Sert au tri. |
| Rôle | Par exemple `Lighting Designer` ou `Cinematographer · Producer`. |
| Description | Une ou deux phrases. |
| Image principale | Téléversée dans `public/projects/`. Sert à la bande d’accueil et à la première vue du panneau. |
| Galerie d’images | Images supplémentaires du projet, téléversées ou choisies dans la bibliothèque. Elles peuvent être parcourues avec les flèches et défilent toutes les 5 secondes lorsque la souris n’est pas sur l’image. |
| Lien | La fiche du film, commençant par `https://` (par exemple sur swissfilms.ch). |
| Texte du lien | Le texte du bouton qui mène au lien : `Fiche Swiss Films` par défaut, à changer si le lien pointe ailleurs (par exemple `Bande-annonce`). La flèche ↗ est ajoutée automatiquement. |

### Les images

- Format paysage, en bonne qualité mais pas trop lourd : environ 2000 px de large suffit.
- Préférer un nom de fichier simple, sans espaces ni accents (`instinct.jpg` plutôt que `L'instinct paternel FINAL.jpg`).
- La couleur de survol de chaque projet est tirée de son image au moment du build : il n’y a rien à saisir. Une image en noir et blanc donne un survol gris.

### Modifier sa page (« Ma page »)

**Ma page** regroupe ce qui concerne Benjamin : la bande « Benjamin Brahovic » de l’accueil et le panneau bio qui s’ouvre au clic. Tous les champs sont obligatoires, sauf **CV (PDF)**.

| Champ | Où il apparaît |
|---|---|
| Rôle | Sous le nom, sur la bande et en tête du panneau bio. Par exemple `Réalisateur \| Chef Opérateur`. |
| Bio | Le texte du panneau bio. Une ligne vide sépare deux paragraphes. Les espaces insécables avant `: ; ! ?` et à l’intérieur des guillemets « » sont ajoutées automatiquement : taper une espace ordinaire. |
| E-mail de contact | Sous **Contact** dans le panneau bio, en lien cliquable. |
| Portrait couleur | Le portrait du panneau bio, et la bande du nom au survol. |
| Portrait noir et blanc | La bande du nom au repos. |
| Portrait « fun » | Le portrait du panneau bio au survol. |
| CV (PDF) | Le lien « Télécharger le CV », sous l’e-mail dans le panneau bio. Pour le remplacer, téléverser le nouveau PDF (dans `public/documents/`). Champ vide : le lien n’apparaît pas. |

Les portraits sont téléversés dans `public/portraits/`. La bande du nom est cadrée sur les yeux : les portraits couleur et noir et blanc doivent être des photos paysage au format 3:2 (les actuelles font 3984 × 2660 px), avec le point entre les deux yeux à environ 30 % du haut de l’image. Avec un autre format ou un autre cadrage, le visage risque d’être coupé sur la bande ; le réglage est dans `src/app/globals.css` (`.strip-name-photo`).

Le nom « Benjamin Brahovic » (bandeau du haut, bande du nom, titre de l’onglet) n’est pas modifiable depuis Pages CMS : il est écrit dans `src/app/home.tsx` et `src/app/layout.tsx`.

### Après l’enregistrement

Chaque enregistrement crée un commit sur `main`, qui relance le déploiement GitHub Pages : le site est à jour une à deux minutes plus tard. Le déploiement se suit dans l’onglet **Actions** du dépôt.

Si le build échoue (croix rouge dans **Actions**), l’ancienne version du site reste en ligne. La cause la plus probable est une image de projet manquante ou illisible : vérifier le champ **Image** du dernier projet modifié, puis enregistrer à nouveau.

### Configuration

L’interface (champs, libellés, aides, validations, dossier et formats des images) est décrite dans `.pages.yml`, à la racine du dépôt. Pages CMS lit ce fichier sur `main` : une modification est prise en compte dès qu’elle est poussée. Documentation : [pagescms.org/docs](https://pagescms.org/docs/).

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
