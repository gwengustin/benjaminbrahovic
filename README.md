# Benjamin Brahovic

Le portfolio de Benjamin Brahovic, en ligne sur **https://brahovic.daskren.ch**.

- [1. Mettre à jour le site](#1-mettre-à-jour-le-site) : pour Benjamin.
- [2. Changer de nom de domaine](#2-changer-de-nom-de-domaine) : pour Benjamin et le développeur.
- [3. Pour les développeurs](#3-pour-les-développeurs) : code et déploiement.

## 1. Mettre à jour le site

Tout se fait dans le navigateur, sur le site **Pages CMS**, avec un compte GitHub. Pas besoin de toucher au code.

### 1.1 Se connecter

**La première fois :**

1. Ouvrir l’e-mail de GitHub reçu sur benjamin@brahovic.ch : une invitation à rejoindre le dépôt `gwengustin/benjaminbrahovic`.
2. Cliquer sur le lien, créer un compte GitHub gratuit avec cette même adresse (ou se connecter si le compte existe déjà), puis accepter l’invitation.

L’invitation est valable 7 jours. Si elle a expiré ou que l’e-mail est introuvable (regarder dans les indésirables), demander au développeur de la renvoyer.

**Ensuite :**

1. Aller sur [app.pagescms.org](https://app.pagescms.org) et se connecter avec GitHub.
2. Ouvrir le dépôt **benjaminbrahovic**.
3. Dans le menu, choisir :
   - **Projets** : les films ;
   - **Ma page** : le rôle, la bio, l’e-mail, les portraits et le CV.
4. Modifier, puis enregistrer. Chaque champ a une aide sous son titre.

### 1.2 Les projets

- Le site affiche **les 6 projets les plus récents**, d’après le champ **Année**, du plus récent au plus ancien. L’ordre de la liste ne compte pas.
- Un nouveau projet plus récent prend la place du plus ancien affiché. Celui-ci reste dans la liste, simplement masqué : rien n’est perdu.
- À année égale, le projet placé le plus haut dans la liste passe en premier.
- Images : format paysage, environ 2000 px de large, nom de fichier simple (`instinct.jpg` plutôt que `L'instinct FINAL.jpg`). La couleur de survol est tirée de l’image automatiquement.

### 1.3 Ma page

- **Bio** : une ligne vide entre deux paragraphes.
- **Portraits couleur et noir et blanc** : photo paysage 3:2, les yeux à environ 30 % du haut de l’image (la bande du nom est cadrée sur ce point).
- **CV** : téléverser le nouveau PDF pour le remplacer ; vider le champ pour retirer le lien.

### 1.4 Après l’enregistrement

Le site se met à jour tout seul en **1 à 2 minutes**. Si l’ancienne version s’affiche encore, recharger la page avec Ctrl + F5 (Windows) ou Cmd + Maj + R (Mac).

En cas de doute, l’onglet **Actions** du dépôt sur GitHub montre la mise en ligne. Une croix rouge signifie un échec : l’ancienne version reste en ligne. La cause est presque toujours une image manquante ou illisible : la remplacer, puis enregistrer à nouveau.

## 2. Changer de nom de domaine

Exemple avec le domaine `brahovic.ch`, géré chez Infomaniak. Quatre étapes, dans cet ordre.

### 2.1 Benjamin : informer le développeur

Envoyer au développeur le nouveau nom de domaine, et convenir ensemble d’un moment : le site est injoignable entre le début de l’étape 2.2 et la fin de l’étape 2.3.

### 2.2 Développeur : déclarer le domaine sur GitHub

GitHub recommande de déclarer le domaine avant de modifier le DNS, pour qu’aucun autre compte ne puisse le revendiquer entre-temps.

1. **Settings > Pages > Custom domain** : remplacer `brahovic.daskren.ch` par `brahovic.ch` (sans `www`), puis **Save**. L’ancien domaine cesse de répondre dès ce moment.
2. **Fichiers `CNAME`** : remplacer le domaine dans `CNAME` et `public/CNAME` (le domaine seul, sans `https://` ni `/`), commiter et pousser sur `main`. Le push relance le déploiement.
3. **Feu vert** à Benjamin pour l’étape 2.3.

### 2.3 Benjamin : modifier le DNS chez Infomaniak

Deux possibilités :

- **Le faire soi-même**, en suivant les étapes ci-dessous, puis prévenir le développeur que c’est fait.
- **Donner l’accès au développeur**, qui fait alors ces étapes lui-même. Dans le Manager Infomaniak, l’ajouter comme utilisateur de son organisation, avec accès au domaine `brahovic.ch` (aide Infomaniak : [ajouter un utilisateur à une Organisation](https://www.infomaniak.com/fr/support/faq/1404)). À faire de préférence dès l’étape 2.1, pour ne pas prolonger la coupure.

Les étapes dans la zone DNS :

1. Se connecter sur [manager.infomaniak.com](https://manager.infomaniak.com) et ouvrir la [liste des domaines](https://manager.infomaniak.com/v3/ng/products/web/domains).
2. Cliquer sur `brahovic.ch`, puis sur **Zone DNS** dans le menu de gauche. Un tableau liste les entrées actuelles.
3. **Supprimer les anciennes entrées du site** : les lignes de type **A**, **AAAA** ou **CNAME** dont la source est vide (le domaine lui-même) ou `www`. Pour chacune : menu **⋮** à droite de la ligne, **Supprimer**, puis confirmer. Ne toucher à aucune autre ligne, en particulier **MX** et **TXT**, qui font fonctionner les e-mails.
4. **Ajouter les adresses de GitHub** : **Ajouter une entrée**, choisir **A**, **Suivant**. Laisser **Source** vide, mettre `185.199.108.153` dans **Cible**, garder le **TTL** proposé, puis **Enregistrer**. Recommencer pour `185.199.109.153`, `185.199.110.153` et `185.199.111.153`.
5. **Ajouter le www** : **Ajouter une entrée**, choisir **CNAME**, **Suivant**. **Source** : `www`, **Cible** : `gwengustin.github.io`, puis **Enregistrer**.

Au final, le tableau doit contenir ces cinq lignes pour le site :

```text
Source   Type    Cible
(vide)   A       185.199.108.153
(vide)   A       185.199.109.153
(vide)   A       185.199.110.153
(vide)   A       185.199.111.153
www      CNAME   gwengustin.github.io
```

### 2.4 Développeur : terminer

1. **Vérifier le DNS** : **Settings > Pages** doit afficher « DNS check successful » (bouton **Check again** pour relancer la vérification). Côté poste, `Resolve-DnsName brahovic.ch` dans PowerShell doit renvoyer les quatre IP de GitHub. Infomaniak annonce jusqu’à 48 h de propagation.
2. **Enforce HTTPS** : le cocher dans **Settings > Pages** dès que le certificat est émis (jusqu’à 24 h ; tant qu’il ne l’est pas, la case est grisée).
3. **Ancien domaine** : supprimer l’enregistrement DNS `brahovic` sur `daskren.ch`. Un enregistrement qui pointe vers GitHub sans site rattaché peut être repris par un autre compte.
4. **Ce README** : mettre à jour l’adresse du site en tête du fichier, ainsi que la section « DNS actuel » et le domaine cité dans les réglages GitHub (chapitre 3.5).
5. **Accès Infomaniak** : s’il a été donné, prévenir Benjamin qu’il peut le retirer.

Le site s’affiche alors sur `brahovic.ch`, et `www.brahovic.ch` y redirige automatiquement.

Cas particuliers :

- **Serveurs de noms** : la zone DNS du Manager Infomaniak ne s’applique que si le domaine utilise les serveurs de noms d’Infomaniak.
- **IPv6** (facultatif) : quatre enregistrements AAAA, source vide, vers `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153` et `2606:50c0:8003::153`.
- **Sous-domaine seul** (`portfolio.exemple.ch`) : un seul enregistrement `CNAME` du sous-domaine vers `gwengustin.github.io`, pas d’enregistrement A.
- **Cloudflare** : proxy désactivé (nuage gris), sinon GitHub n’émet pas le certificat HTTPS.
- **Dépôt transféré sur un autre compte GitHub** : la cible devient `<compte>.github.io` au lieu de `gwengustin.github.io`.

---

## 3. Pour les développeurs

Site Next.js 16 (App Router), React 19 et TypeScript, exporté en statique (`output: "export"`, dans `out/`) et publié sur GitHub Pages. Ni serveur ni base de données : le contenu est dans `content/`, les médias dans `public/`, et les deux s’éditent avec [Pages CMS](https://pagescms.org), qui commite directement sur `main`.

### 3.1 Code

- `content/projects.json` : la liste des projets.
- `content/about.json` : la page de Benjamin (rôle, bio, e-mail, portraits, CV).
- `src/app/page.tsx` : lit ces deux fichiers, garde les `SHOWN` (6) projets les plus récents (tri par année ; à égalité, l’ordre du fichier) et calcule pour chacun sa couleur et les proportions de ses images.
- `src/app/home.tsx` : la page (bandes, panneaux, animations). Les projets sont répartis moitié au-dessus, moitié en dessous de la bande du nom.
- `src/app/layout.tsx` : polices, titre de l’onglet et description.
- `src/app/accent.ts` : la couleur de survol de chaque bande, extraite de son image au build.
- `src/app/ratio.ts` : les proportions des images de galerie, lues au build (la mosaïque d’un projet les place sans les recadrer).
- `src/app/globals.css` : tous les styles.
- `public/projects/`, `public/portraits/`, `public/documents/` : images des projets, portraits, CV.

Réglages qui ne passent pas par Pages CMS :

- Nombre de projets affichés : constante `SHOWN` dans `src/app/page.tsx`.
- Le nom « Benjamin Brahovic » : `src/app/home.tsx` (bandeau du haut, bande du nom) et `src/app/layout.tsx` (titre de l’onglet).
- Cadrage du portrait sur la bande du nom : `.strip-name-photo` dans `src/app/globals.css`. Il suppose des portraits 3:2 (les actuels font 3984 × 2660 px), le point entre les yeux à environ 30 % du haut.

### 3.2 Lancer et vérifier

```powershell
npm install
npm run dev      # http://localhost:3000
npm run lint
npm run build    # export statique dans out/
```

### 3.3 Images

`predev` et `prebuild` lancent `scripts/optimize-images.mjs` : pour chaque image de `public/projects/` et `public/portraits/`, une copie WebP à chaque largeur de `image-widths.json`, dans `public/_img/` (non versionné, régénéré seulement quand la source est plus récente). Le loader `src/image-loader.ts` y fait pointer `next/image` et les portraits posés en fond CSS.

### 3.4 Pages CMS

L’interface (menus, champs, aides, validations, dossiers et formats des médias) est décrite dans `.pages.yml`. Pages CMS lit ce fichier sur `main` : une modification est prise en compte dès qu’elle est poussée. Documentation : [pagescms.org/docs](https://pagescms.org/docs/).

#### Accès au dépôt

1. Dans le dépôt : **Settings > Collaborators > Add people**, saisir son identifiant GitHub ou son adresse e-mail (Benjamin a été invité sur benjamin@brahovic.ch).
2. Elle accepte l’invitation reçue par e-mail, en créant un compte GitHub si besoin. L’invitation expire après 7 jours ; tant qu’elle est en attente (« Pending Invite »), son lien peut être copié avec l’icône à côté et envoyé directement.
3. Elle se connecte sur [app.pagescms.org](https://app.pagescms.org) avec GitHub. Si le dépôt n’y apparaît pas, l’application GitHub « Pages CMS » doit être autorisée sur ce dépôt (**Settings > Applications** du compte propriétaire du dépôt).

### 3.5 Déploiement GitHub Pages

Chaque push sur `main` (dont chaque enregistrement dans Pages CMS) lance `.github/workflows/deploy-pages.yml` : `npm ci`, `npm run build`, puis publication de `out/` sur GitHub Pages. Si le build échoue, la version précédente reste en ligne ; la cause habituelle est une image référencée dans `content/` mais absente ou illisible.

#### Réglages GitHub (Settings > Pages)

- **Source : GitHub Actions.** Pas « Deploy from a branch » : dans ce mode, GitHub publie les fichiers du dépôt tels quels (passés par Jekyll), c’est-à-dire ce README, et non le portfolio.
- **Custom domain : `brahovic.daskren.ch`.** Avec la source GitHub Actions, le domaine se règle ici ; les fichiers `CNAME` ne sont pas lus.
- **Enforce HTTPS** : coché une fois le certificat émis.

Après un changement de ces réglages, relancer le dernier déploiement : **Actions > Build and deploy GitHub Pages > Re-run all jobs**.

Le site n’a pas de `basePath` : il doit être servi à la racine d’un domaine. Sans domaine personnalisé, l’adresse `gwengustin.github.io/benjaminbrahovic/` afficherait la page sans styles ni images.

#### Fichiers `CNAME`

Le domaine est écrit dans deux fichiers, à garder tous les deux et identiques :

- `public/CNAME` : copié dans le site exporté (`out/CNAME`).
- `CNAME` à la racine : sert si la source repasse un jour sur « Deploy from a branch » ; sans lui, le domaine se détache du site et répond par un 404 « There isn’t a GitHub Pages site here ».

#### DNS actuel

Chez le fournisseur DNS de `daskren.ch` :

```text
Type : CNAME
Nom : brahovic
Valeur : gwengustin.github.io
Proxy : désactivé
```

#### En cas de 404 « There isn’t a GitHub Pages site here »

Le DNS fonctionne (le domaine arrive bien chez GitHub), mais aucun site Pages n’est rattaché au domaine. Vérifier dans **Settings > Pages** que la source est **GitHub Actions** et que **Custom domain** contient le bon domaine, puis relancer le déploiement.
