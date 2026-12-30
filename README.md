# School Management SAAS

Un projet de type SaaS (Software as Service) multitenant pour la gestion d'établissement scolaires.
Ce projet utilise une structure MONOREPO et respècte des règles de gestion stricte
(ex : un elève appartient à une seule classe, un professeur intervient dans plusisieurs classes)

# Stack technique

- Infrasctructure :: Docker (PostgreSQL 15, redis, pgAdmin)
- Backend :: Node.js, Express, Typescript
- Frontend :: React (à venir)
- Structure :: Monorepo (npm workspace)

--

# Prérequis

Avant de commencer, assurez-vous d'avoir installer sur votre machine :

- [Node.js](https://nodejs.com/) (22.12 à 22.x, ou 24 et versions ultérieures)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (doit être en cours d'éxecution)
- [Git](https://git-scm.com/)

---

# Installation et démarrage local

Suivez ces étapes dans l'ordre pour lancer l'environnement de développement sur votre machine.

### 1. Cloner le projet et installer les dépendances

```bash
git clone <url-repo>
cd school-mgt-saas
npm install
```

Pour le Compose local, définissez `POSTGRES_DATA_PATH=./postgres_data` dans
votre `.env` local (ce dossier est ignoré par Git et Docker). Sur un serveur, cette variable doit pointer vers un
répertoire persistant situé hors du checkout du dépôt (par exemple
`/var/lib/school-mgt-saas/postgres`). Les workflows de déploiement refusent un
chemin relatif ou situé dans `APP_PATH` et migrent l'ancien dossier suivi vers
ce chemin externe avant le reset Git.

### Emails d'invitation des parents (Resend)

L'API envoie les liens d'activation des comptes parents via [Resend](https://resend.com).
Définissez ces variables dans `apps/api/.env` (développement) ou dans le `.env`
à la racine utilisé par Docker Compose (serveur) :

| Variable         | Valeur attendue                                                              |
| ---------------- | ---------------------------------------------------------------------------- |
| `RESEND_API_KEY` | Clé API Resend (secrète, ne jamais la committer)                             |
| `RESEND_FROM`    | Expéditeur sur un domaine vérifié, ex. `INTSA <no-reply@exemple.com>`        |
| `WEB_APP_URL`    | URL publique de l'application web, ex. `https://app.exemple.com`             |

Sans ces trois variables, le responsable est créé mais l'invitation n'est pas
envoyée ; elle peut être renvoyée depuis la page Responsables.

### Prisma : génération et migration

Depuis `apps/api`, Prisma charge d'abord `apps/api/.env`, puis complète les
variables manquantes depuis le `.env` à la racine. Les variables déjà définies
dans l'environnement restent prioritaires. Définissez `DATABASE_URL` avec une
URL PostgreSQL valide et assurez-vous que la base de développement est disponible.

```bash
cd apps/api
npx prisma --version
npx prisma generate
npx prisma migrate dev --name add-eleve-attachement
```

La migration modifie la base de développement ; vérifiez la base ciblée avant
de l'exécuter. Prisma 7 ne lance pas automatiquement `generate` après une migration.

## CI/CD GitHub Actions (develop/main -> VPS)

Le dépôt utilise 3 workflows :

- `CI` (`.github/workflows/ci.yml`) : lancé sur `push` et `pull_request` vers `develop` et `main` (`npm ci`, `npm run lint`, `npm run build`, `npm run test`).
- `Deploy Staging` (`.github/workflows/deploy-staging.yml`) : déploiement VPS de `develop` après succès du workflow `CI`.
- `Deploy Production` (`.github/workflows/deploy-production.yml`) : déploiement VPS de `main` après succès du workflow `CI`.

### Secrets GitHub requis

> Configurez ces secrets dans **Settings > Secrets and variables > Actions**.

**Staging (`develop`)**

- `STAGING_VPS_HOST`
- `STAGING_VPS_PORT` (ex: `22`)
- `STAGING_VPS_USER`
- `STAGING_VPS_SSH_KEY` (clé privée SSH)
- `STAGING_VPS_SSH_FINGERPRINT` (empreinte hôte SSH, recommandé)
- `STAGING_APP_PATH` (ex: `/var/www/school-mgt-saas-staging`)
- `STAGING_POSTGRES_DATA_PATH` (chemin absolu persistant, hors de `STAGING_APP_PATH`)
- `STAGING_RESTART_COMMAND` (ex: `docker compose up -d --build` ou `sudo systemctl restart school-saas-staging`)

**Production (`main`)**

- `PROD_VPS_HOST`
- `PROD_VPS_PORT` (ex: `22`)
- `PROD_VPS_USER`
- `PROD_VPS_SSH_KEY` (clé privée SSH)
- `PROD_VPS_SSH_FINGERPRINT` (empreinte hôte SSH, recommandé)
- `PROD_APP_PATH` (ex: `/var/www/school-mgt-saas-production`)
- `PROD_POSTGRES_DATA_PATH` (chemin absolu persistant, hors de `PROD_APP_PATH`)
- `PROD_RESTART_COMMAND` (ex: `docker compose up -d --build` ou `sudo systemctl restart school-saas`)

Les builds APK Expo utilisent les environnements EAS `preview` et `production`.
Configurez `EXPO_PUBLIC_API_URL` séparément dans chacun. Le build refuse une
URL absente ou non HTTPS; ne réutilisez l'URL de production dans `preview`.

### Migrations avant activation de l'import

Appliquez les migrations à la base cible avant de redémarrer l'API. Avec une
installation système et `DATABASE_URL` configurée :

```sh
npx prisma migrate deploy --config apps/api/prisma.config.ts
```

Avec Docker Compose, démarrez d'abord la base, puis utilisez la nouvelle image :

```sh
docker compose build api
docker compose run --rm --no-deps api npx prisma migrate deploy --config prisma.config.ts
docker compose up -d
```

Intégrez ces étapes à la commande de redémarrage de l'environnement. L'import
renvoie une erreur 503 tant que la contrainte restrictive de classe n'est pas
présente et validée dans la base.
