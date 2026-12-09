# Déployer CrimeTracker

## Installation ou mise à jour

1. Copier `deploy/.env.example` en `deploy/.env`, puis renseigner au minimum `OWNER`, `POSTGRES_PASSWORD`, `JWT_SECRET` et `SOCKET_ALLOWED_ORIGINS`.
2. Depuis le dossier `deploy/`, lancer `docker compose pull` puis `docker compose up -d`.
3. La valeur par défaut `TAG=latest` déploie l'image la plus récente publiée par la CI après la réussite des tests et du démarrage Compose.

## Revenir à une image précédente

La CI publie un tag immuable `sha-xxxxxxx` pour chaque commit de `main`. Pour restaurer une version :

1. Dans `deploy/.env`, remplacer `TAG=latest` par le tag du commit à restaurer (par exemple `TAG=sha-1a2b3c4`).
2. Dans `deploy/`, exécuter `docker compose pull` puis `docker compose up -d`.
3. Vérifier la santé des services avec `docker compose ps`. Les données PostgreSQL et les fichiers téléversés restent dans leurs volumes et ne sont pas supprimés par cette opération.

Pour revenir à la version la plus récente, remettre `TAG=latest`, puis relancer les mêmes commandes.

## Vérification automatique après mise en ligne

Le workflow GitHub Actions `Vérification post-déploiement` s’exécute après une CI réussie sur `main`.
Il vérifie la page frontend, une connexion réelle, `/api/auth/me` et une connexion Socket.IO.
Configurer dans les secrets du dépôt `POST_DEPLOY_BADGE` et `POST_DEPLOY_PASSWORD`, ainsi que la variable
`SITE_URL` si l’adresse de production diffère de celle par défaut.

## Test de charge Socket.IO

Depuis `backend/`, avec un JWT valide d’un compte actif :

```sh
BASE_URL=https://crimetracker.votre-domaine.ca SOCKET_TOKEN="..." npm run test:charge
```

Le script ouvre 20 connexions, diffuse une alerte urgente, compte les erreurs et affiche la mémoire RSS
avant et après le test. Il est destiné à un environnement de test ou à une alerte explicitement assumée.
