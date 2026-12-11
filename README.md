# CrimeTracker

CrimeTracker est une application web dédiée aux policiers pour centraliser le registre des personnes recherchées et améliorer la coordination sur le terrain. Elle permet de consulter, mettre à jour et diffuser les informations rapidement, avec une visibilité en temps réel pour tous les effectifs connectés. L'objectif est de réduire les erreurs, accélérer les interventions et sécuriser la gestion des dossiers sensibles.

**Équipe** : Massyle, Eric, Chrysler, Michael

**Site en ligne** : **https://crimetracker-da3.westus2.cloudapp.azure.com** (connexion avec GitHub, ou avec un [compte de démonstration](#comptes-de-démonstration)). L'adresse GitHub Pages du dépôt y redirige.

---

## Démarrer l'application

Seul **Docker** est nécessaire. Depuis un clone neuf :

```bash
docker compose up --build
```

Puis ouvrir **http://localhost:8080**.

- Au premier démarrage, l'API crée les tables et insère les données de démonstration (`backend/serveur/database/schema.sql` et `seed.sql`).
- Les données vivent dans un volume Docker : elles **survivent** à `docker compose down` et à un redémarrage. Pour repartir de zéro : `docker compose down -v`.
- La documentation de l'API (Swagger) est fermée avec Docker, comme en production. Elle est ouverte en développement (`npm run dev`) : http://localhost:3000/api-docs.
- Avant le premier démarrage, copier `.env.example` en `.env` à la racine et définir `JWT_SECRET` avec une valeur aléatoire (32 octets ou plus sont recommandés). Par exemple, générer une valeur avec `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` puis la copier dans `.env`. Sans ce secret, Docker et l'API refusent de démarrer. Pour `npm run dev`, définir aussi `JWT_SECRET` dans `backend/.env`.
- Les valeurs par défaut suffisent en local. Pour les changer, copier `.env.example` en `.env` à la racine.
- `JWT_SECRET` doit être défini dans le fichier `.env` à la racine. Il signe les jetons de session ; utiliser une chaîne aléatoire longue et unique en environnement de développement et de production. La valeur par défaut de `compose.yml` n'est qu'un exemple local et ne doit pas être utilisée en production.

### Connexion GitHub

La connexion « Se connecter avec GitHub » a besoin du fichier **`.env` à la racine du dépôt**, à côté de `compose.yml`. Chaque variable est expliquée dans [`.env.example`](.env.example).

- `GITHUB_CLIENT_ID` et `GITHUB_CLIENT_SECRET` : ceux de l'OAuth App de l'équipe.
- Dans l'OAuth App, l'adresse de retour (« Redirect URI ») **`http://localhost:8080/api/auth/github/callback`**, celle de `docker compose up`.

Un compte GitHub qui se connecte pour la première fois reçoit un compte **policier**, le rôle par défaut. Il n'a pas de mot de passe, et son matricule est `GH-<numéro GitHub>`. Les autres rôles se testent avec les comptes de démonstration ci-dessous. Sans ces variables, l'application démarre quand même, mais le bouton GitHub affiche « connexion GitHub non configurée ».

## Comptes de démonstration

Un compte par rôle. Le mot de passe est le même pour tous : **`Alpha2026!`**

| Matricule  | Nom            | Rôle       | Grade                      |
| ---------- | -------------- | ----------- | -------------------------- |
| `PO-001` | Massyle Riahi  | Direction   | Directeur général        |
| `SM-002` | Eric Tremblay  | Superviseur | Lieutenant                 |
| `PL-003` | Chrysler Jean  | Policier    | Sergent (autres fonctions) |
| `PL-004` | Michael Fortin | Policier    | Sergent (autres fonctions) |

**Rôle par défaut (policier)** : connectez-vous avec **votre propre compte GitHub**. Un compte jamais vu devient policier à sa première connexion (voir plus haut).

**Avant une démonstration** : la veille, essayer chaque compte ci-dessus, en local et sur le site en ligne, ainsi qu'un compte GitHub jamais utilisé. Voir aussi la liste de remise ([#198](https://github.com/dr-arobase/projet-DA_3/issues/198)).

**Compte rapide de l'équipe** (tests en local seulement) : matricule **`1`**, mot de passe **`2`**, rôle Direction. Il est créé avec les autres dans une base neuve, mais **jamais en production** (`COMPTE_EQUIPE=false` dans `deploy/compose.yml`, décision 18 de `docs/03-conception.md`). Pour l'ajouter à une base déjà créée, sans rien effacer :

```bash
docker compose exec api node scripts/compte-equipe.js     # avec Docker
cd backend && node scripts/compte-equipe.js               # sans Docker (npm run dev)
```

> Ces comptes ne sont créés que dans une base **vide**. Si votre base a été créée avant l'ajout de ces mots de passe, réinitialisez-la (`docker compose down -v`) ou, dans `backend/`, lancez `node scripts/set-passwords.js Alpha2026! --oui` (change le mot de passe de **tous** les comptes).

**Double authentification** (facultative, tous les comptes) : dans « Mon profil », « Activer la double authentification », puis scanner le code QR avec Google Authenticator ou Microsoft Authenticator. À la connexion suivante, le code à 6 chiffres est demandé après le mot de passe (ou après GitHub). Les comptes de démonstration ne l'ont pas : ils se connectent avec le mot de passe seul. Voir la décision 19 de `docs/03-conception.md`.

---

## Développer

Il faut Node.js (version LTS, voir `.nvmrc`) et Docker pour la base de données.

```bash
npm run dev
```

À la racine, cette commande installe les dépendances si elles manquent, démarre PostgreSQL dans Docker, puis lance le backend et le frontend côte à côte avec rechargement automatique :

- application : http://localhost:5173
- API : http://localhost:3000 (Swagger : `/api-docs`)

`Ctrl+C` arrête les deux. Dans VS Code, on peut aussi cliquer sur **▷ Run Script** au-dessus du script `dev` dans `package.json`.

Pour lancer une seule partie : `npm run dev:backend` ou `npm run dev:frontend`.

En développement, la connexion GitHub lit `backend/.env`. L'application est alors sur le port 5173 : ajouter `http://localhost:5173/api/auth/github/callback` aux adresses de retour de l'OAuth App, et mettre `GITHUB_CALLBACK_URL` à cette adresse. `SOCKET_ALLOWED_ORIGINS` accepte par défaut `http://localhost:5173` et `http://localhost:8080`; cette liste exacte est aussi utilisée pour refuser les requêtes HTTP mutantes venant d'une autre origine. Pour un autre hôte, configurer ses origines exactes dans l'environnement du backend.

## Securite

- La session est stockee dans le cookie `crimetracker_session` (`httpOnly`, `SameSite=Lax`, `Secure` en production). Le jeton n'est pas renvoye dans le JSON de connexion.
- Les requetes mutantes authentifiees par cookie doivent presenter une origine autorisee et le jeton CSRF dans `X-CSRF-Token`. Le frontend automatise cet en-tete dans [`frontend/src/api.js`](frontend/src/api.js).
- Le JWT expire apres 8 heures. `session_version` revoque les sessions lors d'une deconnexion, d'un changement de mot de passe ou d'une desactivation; le role et l'etat actif sont relus en base a chaque requete protegee.
- Les echecs de connexion sont limites par matricule et adresse IP. Une reponse `429` inclut `Retry-After`; les connexions reussies ne consomment pas le quota.
- Les permissions sont verifiees cote serveur pour l'API REST et Socket.IO. L'interface peut masquer un bouton, mais ne constitue jamais une autorisation. Voir [`docs/03-conception.md`](docs/03-conception.md) et [`docs/explication-auth-permissions.md`](docs/explication-auth-permissions.md).
- La procédure de rotation de `JWT_SECRET` est décrite dans [`docs/rotation-jwt-secret.md`](docs/rotation-jwt-secret.md); elle invalide volontairement les anciennes sessions sans modifier `TOTP_KEY`.
- Les mots de passe ont une longueur de 8 a 72 octets et ne peuvent pas etre le matricule. Les uploads verifient le type, la taille et le chemin avant d'etre servis.

## Tests

```bash
cd backend
npm test
```

Les tests du backend (Jest + Supertest) simulent la base de données : PostgreSQL n'est pas nécessaire. Les tests d'intégration `tests/integration/` s'exécutent seulement si une base est disponible.

```bash
cd frontend
npm test
```

Les tests du frontend (Vitest + Testing Library) rendent les composants dans un faux navigateur (jsdom), avec l'API simulée : par exemple la double authentification dans « Mon profil », l'étape du code à la connexion et la réinitialisation par la direction.

La **CI GitHub Actions** (`.github/workflows/ci.yml`) s'exécute à chaque poussée. Elle vérifie le lint backend/frontend, audite toutes les dépendances (les vulnérabilités élevées ou critiques bloquent), lance les tests du backend et du frontend, démarre réellement le serveur et compile le frontend, puis démarre la pile complète avec `docker compose up` et vérifie le frontend, l'API et Swagger à travers nginx.

Pour lancer la même vérification en local : `npm run verifier` à la racine. Les avis modérés de l'audit npm restent visibles dans la sortie; ils ne bloquent pas le push.

---

## Ce qui est simulé

**Rien n'est simulé.** La dernière béquille, le mot de passe oublié, est remplacée depuis le 2 décembre : la page de connexion dit « Adressez-vous à votre superviseur », et le superviseur (pour un policier) ou la direction (pour tout compte) clique « Réinitialiser le mot de passe » dans Utilisateurs. L'agent reçoit un mot de passe temporaire, affiché une seule fois, et doit en choisir un nouveau à sa connexion suivante avant d'accéder à quoi que ce soit.

Les dossiers, signalements et diffusions du site en ligne sont **fictifs** (noms inventés, `backend/serveur/database/demo.sql`) : aucune vraie personne, aucun lien avec une vraie base policière.

**Limite connue** : sans relais TURN configuré sur la machine (#188), un appel entre deux réseaux différents (téléphone en 4G et ordinateur sur un Wi-Fi) peut sonner sans qu'on s'entende. Le relais est prêt dans `deploy/compose.yml` (voir [`deploy/EXPLOITATION.md`](deploy/EXPLOITATION.md)).

Tout le reste est réel et lit ou écrit dans la base, avec mise à jour en temps réel (Socket.IO) :

- le tableau de bord (compteurs, activité récente, dernier communiqué);
- le registre des personnes recherchées (liste paginée, recherche au fil de la frappe, fiche, ajout, modification, statut, retrait), avec un message de conflit si deux agents modifient le même dossier en même temps;
- les alertes (diffusées par tous les agents) et les communiqués (superviseurs et direction), sans limite de longueur, modifiables (mention « modifié ») et retirables : une diffusion retirée passe dans « Retirées » et peut être remise;
- l'annuaire (agents connectés pour tous, annuaire complet pour les superviseurs et la direction);
- les statistiques (dossiers par statut, taux de capture, évolution par semaine, alertes, agents connectés);
- la gestion des utilisateurs (création, désactivation, réactivation, réinitialisation du mot de passe; promotion et réinitialisation de la double authentification par la direction);
- le registre avec archivage : un dossier retiré est archivé et peut être réactivé;
- les statistiques par période (délai moyen de capture, lieux les plus signalés, crimes, agents les plus actifs);
- la double authentification facultative (application d'authentification, codes de secours) pour tous les comptes;
- la messagerie privée et de groupe (reçue en direct, non-lus, accusé « Lu », pièces jointes, messages vocaux) et les appels audio et vidéo;
- la carte des signalements terrain (OpenStreetMap; un clic sur la carte place un nouveau signalement).

---

## Structure du dépôt

| Dossier       | Contenu                                                                                                                      |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `backend/`  | API Express + Socket.IO, PostgreSQL (`serveur/src`), schéma et données (`serveur/database`), tests (`serveur/tests`) |
| `frontend/` | Application React (Vite), servie par nginx en production                                                                     |
| `docs/`     | Vision, backlog, conception, sprints, équipe, risques, journal, maquettes, rétrospectives                                  |
| `deploy/`   | Déploiement sur un serveur avec les images publiées sur ghcr.io; exploitation du site en ligne : [`EXPLOITATION.md`](deploy/EXPLOITATION.md) |
| `scripts/`  | `demarrer.mjs` (`npm run dev`) et `verifier-avant-push.mjs` (`npm run verifier`)                                     |

## Liens

- [Backlog GitHub (Project)](https://github.com/users/dr-arobase/projects/2)
- [Issues GitHub](https://github.com/dr-arobase/projet-DA_3/issues)
- [Vision et portée](docs/01-vision.md)
- [Backlog produit](docs/02-backlog.md)
- [Conception technique](docs/03-conception.md)
- [Plan des sprints](docs/04-sprints.md)
- [Organisation de l&#39;équipe](docs/05-equipe.md)
- [Risques](docs/06-risques.md)
- [Journal](docs/journal.md)
- [Maquettes](docs/maquettes/README.md)
- [Scénarios E2E](docs/scenarios-e2e-sprint-3.md)
- [Script de démonstration](docs/demo-sprint-3.md)
- [Boîte à idées](docs/boite-a-idees.md)

---

## Pousser sur `main`

Un hook git (`.githooks/pre-push`) vérifie chaque push vers `main`. Il s'active tout seul au premier `npm install` (à la racine, dans `backend/` ou dans `frontend/`).

Le push est **refusé** si :

- `main` n'est pas à jour avec GitHub → faire `git pull`, vérifier, puis `git push` ;
- le push réécrit l'historique (`--force`, `--force-with-lease`) ;
- il reste des modifications non commitées dans `backend/`, `frontend/` ou `scripts/` ;
- un test du backend échoue, le serveur ne démarre pas (PostgreSQL doit tourner) ou le frontend ne compile pas.
