# Benjamin Brahovic

Site portfolio construit avec Next.js, React, TypeScript et Tailwind CSS.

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

Chaque push sur `main` lance automatiquement le workflow `.github/workflows/deploy-pages.yml`.

Dans GitHub, ouvrir **Settings > Pages** et sélectionner **GitHub Actions** comme source.

Domaine configuré : `brahovic.daskren.ch`

Chez le fournisseur DNS, créer l’enregistrement suivant :

```text
Type : CNAME
Nom : brahovic
Valeur : gwengustin.github.io
Proxy : désactivé
```

Dans GitHub Pages, activer ensuite **Enforce HTTPS** après validation du certificat DNS.
