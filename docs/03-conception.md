# Conception technique — CrimeTracker

> Mis à jour à la fin du sprint 1 : le modèle de données décrit ce qui est réellement dans la base (`backend/serveur/database/schema.sql`), et le registre de décisions s'allonge des choix faits pendant le sprint (décisions 4 à 9).

---

## Architecture réelle (sprint 1)

```text
Navigateur ── http://localhost:8080 ──► nginx (conteneur client)
                                          ├─ /            → application React compilée (Vite)
                                          ├─ /api/…       → API Express (conteneur api, port 3000)
                                          └─ /socket.io/  → Socket.IO (même conteneur api)
                                                               │
                                                               ▼
                                                    PostgreSQL 16 (conteneur postgres, volume persistant)
```

- **Frontend** : React 19 + Vite, application monopage (`react-router-dom` côté client). En développement, le serveur Vite (port 5173) relaie `/api` et `/socket.io` vers l'API.
- **Backend** : Node.js + Express, organisé en `routes → controllers → services → models`. Socket.IO tourne sur le même serveur HTTP.
- **Base de données** : PostgreSQL 16. L'API crée les tables (`schema.sql`) et insère les données de départ (`seed.sql`) au démarrage si la base est vide.
- **Docker** : `compose.yml` démarre les trois services (`postgres`, `api`, `client`) avec une seule commande.

---

## Modèle de données

```mermaid
erDiagram
    USER {
        int id PK
        string first_name
        string last_name
        string badge_number UK
        string email UK
        string password_hash "nullable (compte GitHub)"
        enum role "policier | superviseur | direction"
        enum grade "sergent_autres_fonctions | sergent_gestionnaire | sergent_responsable_de_poste | lieutenant | capitaine | inspecteur | inspecteur_chef | directeur_general_adjoint | directeur_general"
        bool is_active
        string avatar_url "nullable"
        bigint github_id UK "nullable"
        timestamp created_at
    }
    CRIMINAL {
        int id PK
        string first_name
        string last_name
        date date_of_birth
        string nationality
        string photo_url
        enum status "recherche | capture | libere"
        text description
        text crimes
        string last_known_address "nullable"
        float latitude "nullable"
        float longitude "nullable"
        int added_by FK
        int updated_by FK
        int version
        timestamp added_at
        timestamp updated_at
    }
    SIGHTING {
        int id PK
        int criminal_id FK
        int reported_by FK
        string location
        text notes
        float latitude "nullable"
        float longitude "nullable"
        timestamp reported_at
    }
    MESSAGE {
        int id PK
        int sender_id FK
        int recipient_id FK "nullable (message de groupe)"
        int group_id FK "nullable (message à deux)"
        string body
        timestamp created_at
        timestamp read_at "nullable"
    }
    MESSAGE_GROUP {
        int id PK
        string name
        int created_by FK
        timestamp created_at
    }
    MESSAGE_GROUP_MEMBER {
        int group_id PK, FK
        int user_id PK, FK
        timestamp joined_at
        timestamp last_read_at
    }
    ALERT {
        int id PK
        int issued_by FK
        int criminal_id FK "nullable"
        string message
        enum severity "info | urgent"
        timestamp created_at
    }
    AUDIT_LOG {
        int id PK
        int actor_id FK
        string action
        string target_type
        int target_id
        json details
        timestamp created_at
    }

    USER ||--o{ CRIMINAL : "ajoute / modifie"
    USER ||--o{ SIGHTING : "signale"
    USER ||--o{ ALERT : "émet"
    USER ||--o{ AUDIT_LOG : "effectue"
    USER ||--o{ MESSAGE : "envoie / reçoit"
    USER ||--o{ MESSAGE_GROUP_MEMBER : "est membre"
    MESSAGE_GROUP ||--o{ MESSAGE_GROUP_MEMBER : "regroupe"
    MESSAGE_GROUP ||--o{ MESSAGE : "contient"
    CRIMINAL ||--o{ SIGHTING : "concerne"
    CRIMINAL ||--o{ ALERT : "concerne (optionnel)"
```

### Notes sur le sprint 1
- `USER.avatar_url` : ajouté pendant le sprint pour la photo de profil (page « Mon profil »). Chemin de l'image servie par l'API, ou `null` pour afficher les initiales. Comme `schema.sql` ne s'applique pas à une base existante, l'API ajoute la colonne au démarrage (`ALTER TABLE … ADD COLUMN IF NOT EXISTS`, voir décision 7).
- `CRIMINAL.version` : **déjà exploité au sprint 1**, plus tôt que prévu. Un déclencheur PostgreSQL (`trg_bump_criminal_version`) l'incrémente à chaque `UPDATE`, et `PATCH /api/criminals/:id/status` exige la version affichée par le client : si elle a changé entre-temps, l'API répond `409` avec l'état actuel du dossier. Le frontend affiche ce conflit (récit #13) ; voir « Point de concurrence » plus bas.
- `CRIMINAL.crimes` : stocké en texte libre pour le sprint 1 ; normalisé en table séparée si besoin au sprint 2.
- `CRIMINAL.status` : les valeurs de l'énumération sont sans accents (`recherche`, `capture`, `libere`), pour éviter les problèmes d'encodage entre la base, l'API et le frontend. Les libellés accentués sont ajoutés à l'affichage.
- `SIGHTING` et `ALERT` : leurs routes existaient dès le sprint 1; leurs écrans (Carte, Alertes, Communiqués) ont été ajoutés au début du sprint 2.
- `SIGHTING.latitude` et `SIGHTING.longitude` (début du sprint 2) : position facultative d'un signalement, pour la carte. Les deux vont ensemble; un signalement peut n'avoir qu'un lieu écrit.
- `MESSAGE` (début du sprint 2) : messagerie privée entre deux agents. `read_at` reste `null` tant que le destinataire n'a pas ouvert la conversation; une contrainte `CHECK` interdit de s'écrire à soi-même.
- `MESSAGE_GROUP` et `MESSAGE_GROUP_MEMBER` (sprint 2, #55) : groupes de discussion. Un message va **soit** à un agent (`recipient_id`), **soit** à un groupe (`group_id`); la contrainte `message_destination` l'impose. Pour un groupe, « lu » se suit par membre : les messages arrivés après son `last_read_at` sont non lus. `created_by` est celui qui gère les membres; s'il quitte, le membre le plus ancien prend la relève, et un groupe sans membre est supprimé avec ses messages.
- `USER.github_id` (sprint 2) : identifiant numérique du compte GitHub lié, `null` pour un compte à mot de passe. `password_hash` devient facultatif : un compte créé par GitHub n'a pas de mot de passe, ne peut pas se connecter par matricule et ne peut pas changer de mot de passe. Son matricule est `GH-<github_id>` (voir décision 10).
- `CRIMINAL.last_known_address`, `latitude` et `longitude` (sprint 2, #64) : dernière adresse connue, convertie en position par le serveur pour la placer sur la carte (décision 11). Une adresse introuvable est gardée sans position.
- `MESSAGE.edited_at` et `deleted_at` (sprint 2, #143, #144) : un message modifié garde sa date de modification; un message supprimé garde sa ligne (l'ordre du fil ne change pas) mais perd son texte et sa pièce jointe.
- `MESSAGE.attachment_path`, `attachment_name`, `attachment_type`, `attachment_size`, `attachment_kind` (sprint 2, #57, #59) : pièce jointe d'un message (`image`, `audio` ou `file`). Le fichier est sur le disque de l'API (`uploads/messages`, nom tiré au hasard); `attachment_path` n'est jamais renvoyé au navigateur (décision 12).
- `MESSAGE.kind` (sprint 2) : `null` pour un message écrit par un agent; `appel-manque-audio` ou `appel-manque-video` pour un appel manqué laissé par le serveur (décision 14). Un tel message se supprime mais ne se modifie pas.
- `MESSAGE_REACTION` (sprint 2) : réaction emoji d'un agent à un message. Clé primaire `(message_id, user_id)` : une seule réaction par agent et par message (décision 15).
- Les colonnes et tables ajoutées après la création de la base sont dans `database/migrations.sql`, exécuté à chaque démarrage (voir décision 7).
- `AUDIT_LOG` : y sont enregistrées, avec leur auteur, leur cible et la date, les actions `USER_CREATED`, `USER_DEACTIVATED`, `USER_REACTIVATED`, `USER_PROMOTED`, `CRIMINAL_CREATED`, `CRIMINAL_STATUS_CHANGED`, `CRIMINAL_ADDRESS_CHANGED`, `CRIMINAL_REMOVED`, `ALERT_ISSUED` et `LOGIN_FAILED` (#100). Une connexion ratée n'a pas d'auteur connu : `actor_id` et `target_id` peuvent donc être vides; le matricule tenté et l'adresse IP sont dans `details`. La route de consultation existe (`direction`); l'écran n'est pas encore fait.
- Contraintes de rôle : `policier` est associé au grade « sergent autres fonctions », `superviseur` aux grades de sergent gestionnaire à inspecteur-chef et `direction` aux grades de directeur général adjoint ou directeur général. Une promotion valide le grade avant de modifier le rôle.

---

## Principales routes

> À la soumission, ce tableau prévoyait des pages React Router v7 rendues par le serveur. Le frontend est finalement une application React + Vite servie par nginx (voir décision 4) : les pages sont donc des routes côté client, et toutes les données passent par l'API REST.

### Pages (React, routes côté client)

| Route | Écran | État au sprint 1 |
|---|---|---|
| `/connexion` | Connexion par matricule et mot de passe | Livré |
| `/` | Tableau de bord : compteurs, activité récente et dernier communiqué, en temps réel | Livré |
| `/profil` | Mon profil : informations, photo, changement de mot de passe | Livré |
| `/personnes-recherchees?q=&status=&page=` | Liste paginée, recherche par nom et filtre par statut, mise à jour en temps réel (#4, #9) | Livré |
| `/personnes-recherchees/:id` | Fiche d'un dossier, changement de statut avec gestion du conflit de version, retrait réservé aux superviseurs (#5, #8, #7) | Livré |
| `/personnes-recherchees/nouvelle` | Formulaire d'ajout (#6) | Livré |
| `/alertes` | Alertes urgentes en temps réel; diffusion par un superviseur ou la direction (#12) | Ajouté au début du sprint 2 |
| `/communiques` | Communiqués (diffusions de sévérité `info`), même fonctionnement que les alertes | Ajouté au début du sprint 2 |
| `/annuaire` | Agents connectés (présence Socket.IO, #14) pour tous; annuaire complet pour les superviseurs et la direction | Ajouté au début du sprint 2 |
| `/statistiques` | Dossiers par statut, taux de capture, alertes du jour, agents connectés (#20) | Ajouté au début du sprint 2 |
| `/utilisateurs` | Création (#10), désactivation et réactivation (#16) des comptes; promotion par la direction (#19). Lien caché aux policiers | Ajouté au début du sprint 2 |
| `/messagerie?avec=` ou `?groupe=` | Messagerie : seulement les conversations existantes (à deux et groupes), recherche par matricule ou nom pour en commencer une; création de groupe et gestion des membres (#54, #55); accusé « Lu » à deux | Ajouté au début du sprint 2 |
| `/carte` | Carte OpenStreetMap (Leaflet) des derniers signalements, couleur selon le statut, en temps réel; un clic place un nouveau signalement (#13, #21). Chargée seulement à la première visite | Ajouté au début du sprint 2 |

Toute autre route affiche une page 404 « Page introuvable ». Les pages sont protégées : sans session valide, on est renvoyé vers `/connexion`. Le menu et les boutons cachent ce qu'un rôle ne peut pas faire, mais la vraie protection reste côté serveur (`requireRole`).

### API REST

Toutes les routes sauf `POST /api/auth/login` et les deux routes `/api/auth/github` exigent une session (cookie `crimetracker_session`, ou en-tête `Authorization: Bearer` pour Swagger et les scripts). Un rôle supérieur a les droits des rôles inférieurs (`policier` < `superviseur` < `direction`). La documentation complète est dans Swagger (`/api-docs`).

| Méthode | Route | Description | Rôle requis |
|---|---|---|---|
| `POST` | `/api/auth/login` | Connexion, pose le cookie de session httpOnly | — |
| `GET` | `/api/auth/github` | Départ de la connexion GitHub : pose le cookie du `state` et redirige vers GitHub | — |
| `GET` | `/api/auth/github/callback` | Retour de GitHub : vérifie le `state`, crée le compte à la première connexion, pose le cookie de session et redirige vers `/connexion?github=ok` | — |
| `POST` | `/api/auth/logout` | Déconnexion, efface le cookie | Connecté |
| `GET` | `/api/auth/me` | Profil de l'agent connecté (vérifie la session) | Connecté |
| `POST` | `/api/auth/change-password` | Changer son mot de passe (ancien mot de passe exigé) | Connecté |
| `PUT` / `DELETE` | `/api/auth/avatar` | Changer ou retirer sa photo de profil | Connecté |
| `GET` | `/api/criminals?page=&limit=&status=&q=` | Liste paginée (100 par page au plus), filtrable par statut et par nom (`q` : prénom nom ou nom prénom, sans tenir compte des majuscules) | `policier` |
| `GET` | `/api/criminals/:id` | Détail d'un dossier | `policier` |
| `POST` | `/api/criminals` | Créer un dossier | `policier` |
| `PATCH` | `/api/criminals/:id/status` | Changer le statut, avec la `version` affichée (409 si conflit) | `policier` |
| `PUT` | `/api/criminals/:id` | Modifier un dossier, avec la `version` lue (409 si conflit) ; seuls les champs envoyés changent (#187) | `superviseur` |
| `DELETE` | `/api/criminals/:id` | Retirer un dossier (journal d'audit) | `superviseur` |
| `PATCH` | `/api/criminals/:id/address` | Changer la dernière adresse connue (vide pour l'effacer); le serveur la place sur la carte | `policier` |
| `GET` | `/api/geocode?q=` | Position d'une adresse écrite (`404` introuvable, `503` service indisponible) | `policier` |
| `POST` | `/api/sightings` | Signaler une observation | `policier` |
| `GET` | `/api/sightings?criminal_id=` | Historique des signalements d'un dossier | `superviseur` |
| `GET` | `/api/sightings/recent?limit=` | Derniers signalements, tous dossiers, avec leur position (carte; 500 au plus) | `policier` |
| `POST` | `/api/alerts` | Diffuser une alerte (`urgent`) ou un communiqué (`info`), enregistré puis diffusé par Socket.IO | alerte : `policier`; communiqué : `superviseur` (403 pour un policier, #202) |
| `GET` | `/api/alerts` | Liste des alertes en cours (filtres `severity`, `since`; `archived=true` : les diffusions retirées, #220) | `policier` |
| `PATCH` | `/api/alerts/:id` | Modifier le texte d'une alerte ou d'un communiqué : mention « modifié le … par … » (#220) | l'auteur ou `direction` (403 sinon) |
| `POST` | `/api/alerts/:id/archive` | Retirer une diffusion = l'archiver (aucun `DELETE`) : elle quitte les listes (#220) | l'auteur ou `direction` (403 sinon) |
| `POST` | `/api/alerts/:id/restore` | Remettre une diffusion retirée dans les listes (#220) | l'auteur ou `direction` (403 sinon) |
| `GET` | `/api/users` | Liste des comptes | `superviseur` |
| `GET` | `/api/users/:id` | Détail d'un compte | `superviseur` |
| `POST` | `/api/users` | Créer un compte policier (un superviseur) ou tout type de compte (direction) | `superviseur` (direction pour les rôles superviseur et direction) |
| `PATCH` | `/api/users/:id/deactivate` | Désactiver un compte (journal d'audit); impossible de se désactiver soi-même, et un superviseur ne peut pas désactiver la direction | `superviseur` |
| `PATCH` | `/api/users/:id/reactivate` | Réactiver un compte (journal d'audit) | `superviseur` |
| `PATCH` | `/api/users/:id/promote` | Changer le rôle et le grade (journal d'audit) | `direction` |
| `GET` | `/api/audit-logs` | Journal des actions sensibles | `direction` |
| `GET` | `/api/messages/contacts` | Agents à qui écrire, avec les non-lus et la date du dernier échange | `policier` |
| `GET` | `/api/messages/:userId` | Conversation avec un agent; marque comme lus les messages reçus | `policier` |
| `POST` | `/api/messages` | Envoyer un message privé (2000 caractères au plus) | `policier` |
| `GET` | `/api/messages/groups` | Mes groupes, avec membres, non-lus et dernier message | `policier` |
| `POST` | `/api/messages/groups` | Créer un groupe `{ name, member_ids }` (le créateur en est membre) | `policier` |
| `GET` | `/api/messages/groups/:groupId` | Le groupe et ses messages; tout passe à « lu » pour moi | Membre du groupe |
| `POST` | `/api/messages/groups/:groupId/messages` | Écrire dans le groupe | Membre du groupe |
| `POST` | `/api/messages/groups/:groupId/members` | Ajouter des membres | Créateur du groupe |
| `DELETE` | `/api/messages/groups/:groupId/members/:userId` | Retirer un membre (créateur), ou quitter (soi-même) | Créateur, ou soi-même |
| `GET` | `/api/messages/unread` | Nombre de messages non lus, privés et de groupe `{ total }` (#141) | `policier` |
| `PATCH` | `/api/messages/:messageId` | Modifier son message `{ body }`, pendant 15 minutes; refusé pour un appel manqué (#143) | Expéditeur |
| `DELETE` | `/api/messages/:messageId` | Supprimer son message (#144) | Expéditeur |
| `POST` | `/api/messages/attachments?recipient_id=` ou `?group_id=` | Envoyer un fichier, une image, un GIF ou un message vocal, en corps brut (10 Mo au plus) (#57, #59) | Participant |
| `GET` | `/api/messages/:messageId/attachment` | Lire la pièce jointe d'un message | Participant de la conversation ou membre du groupe |
| `POST` | `/api/messages/:messageId/reactions` | Réagir avec une emoji `{ emoji }`; la même emoji retire la réaction, une autre la remplace | Participant de la conversation ou membre du groupe |
| `GET` | `/api/uploads/avatars/:fichier` | Photos de profil (réservées aux agents connectés) | Connecté |

La recherche **par nom** du récit #9 a été ajoutée à la fin du sprint (`q`). Les caractères `%` et `_` tapés par l'agent sont cherchés tels quels, pas comme des jokers SQL.

La route de promotion vérifie que le rôle et le grade existent, puis ajoute une entrée au journal d'audit. Elle refuse aussi (400) un grade qui ne correspond pas au rôle, par exemple un `policier` lieutenant, selon les contraintes de rôle ci-dessus ; la même règle s'applique à la création d'un comptecd . Exemple de requête :

```json
{
    "role": "superviseur",
    "grade": "lieutenant"
}
```

### Événements Socket.IO

La connexion Socket.IO est authentifiée par le même jeton que l'API (cookie de session dans le navigateur). Les événements sont émis **après** l'écriture en base : un changement qui échoue n'est jamais diffusé.

**Ce que le serveur reçoit est vérifié (FC4).** Un événement WebSocket ne passe pas par les contrôleurs : `backend/serveur/src/sockets/valider.js` vérifie chaque champ avant usage. Les données doivent être un objet; un identifiant d'agent ou de groupe est un entier positif en nombre ou en chiffres seulement (`true`, `[2]`, `"0x10"` ou `"1e1"` sont refusés); un numéro d'appel fait 8 à 64 caractères `[A-Za-z0-9_-]`; un signal WebRTC ne garde que `type` + `sdp` (20 000 caractères au plus) ou un candidat ICE (1 000 caractères au plus). Une donnée invalide n'est ni relayée ni enregistrée; un événement avec réponse (`call:invite`, `group-call:join`, `group-call:status`) répond par une erreur. Un agent fait sonner au plus 3 appels à la fois. Tests : `tests/unit/sockets-validation.test.js` (un test par événement).

| Direction | Événement | Payload | Déclencheur |
|---|---|---|---|
| Serveur → clients | `criminal:added` | le dossier créé | `POST /api/criminals` |
| Serveur → clients | `criminal:updated` | le dossier complet, avec sa nouvelle `version` | `PATCH …/status` ou `PUT /api/criminals/:id` |
| Serveur → clients | `criminal:removed` | `{ id }` | `DELETE /api/criminals/:id` |
| Serveur → clients | `alert:broadcast` | l'alerte enregistrée (`id, message, severity, issued_by, created_at…`) et `issued_by_id`; chaque agent, sauf l'émetteur, en reçoit une notification sur n'importe quelle page (#63) | `POST /api/alerts` |
| Serveur → clients | `alert:updated` | l'alerte modifiée; chaque agent la remplace sur place (liste, notification) (#220) | `PATCH /api/alerts/:id` |
| Serveur → clients | `alert:archived` | l'alerte retirée; elle quitte les listes et passe dans « Retirées » (#220) | `POST /api/alerts/:id/archive` |
| Serveur → clients | `alert:restored` | l'alerte remise; elle revient à sa place, sans nouvelle notification (#220) | `POST /api/alerts/:id/restore` |
| Serveur → clients | `presence:update` | liste des connexions : `[{ id, badge_number, role, grade }]` | Connexion ou déconnexion d'un agent |
| Serveur → clients | `sighting:added` | le signalement, avec le nom du dossier et la position | `POST /api/sightings` |
| Serveur → **deux agents** | `message:new` | le message enregistré | `POST /api/messages` (au destinataire et aux autres onglets de l'expéditeur) |
| Serveur → **membres d'un groupe** | `group:message` | le message, avec le nom de l'expéditeur | `POST /api/messages/groups/:groupId/messages` |
| Serveur → **membres d'un groupe** | `group:updated` | `{ group_id }` | Création, ajout ou retrait de membres (anciens membres compris) |
| Serveur → **un agent** | `message:read` | `{ by }` : l'agent qui vient de lire | `GET /api/messages/:userId` (à l'expéditeur des messages lus) |
| Serveur → **un agent** | `messages:lus` | `{}` | Lecture d'une conversation ou d'un groupe : ses autres onglets remettent la pastille de non-lus à jour (#141) |
| Serveur → **participants** | `message:updated`, `message:deleted` | le message modifié ou supprimé | `PATCH` et `DELETE /api/messages/:messageId` |
| Serveur → **participants** | `message:reactions` | `{ id, reactions: [{ emoji, user_ids }] }` | `POST /api/messages/:messageId/reactions` |
| Client → serveur → **un agent** | `call:invite` → `call:incoming` | `{ to, callId, video }` ; réponse `{ ok, horsLigne }` | Un agent en appelle un autre (#56) ; hors ligne, l'appel lui parvient s'il se connecte pendant la sonnerie |
| Client → serveur → **un agent** | `call:accept`, `call:refuse`, `call:end`, `call:signal` | `{ to, callId }`, et pour `call:signal` l'offre, la réponse ou un candidat ICE | Signalisation WebRTC, relayée telle quelle entre les deux agents (décision 14) |
| Serveur → **un agent** | `call:handled` | `{ callId }` | L'appel a été pris ou refusé dans un autre onglet du même agent |

Chaque agent rejoint à la connexion une salle privée (`agent:<id>`), commune à tous ses onglets : les messages privés passent par cette salle et ne sont jamais diffusés aux autres agents.

À la soumission, un événement client → serveur `alert:send` était prévu. Il a été remplacé par la route `POST /api/alerts` : l'alerte passe ainsi par la même vérification de rôle et le même journal d'audit que le reste de l'API.

Le tableau de bord du frontend écoute déjà ces événements : il met à jour ses compteurs et son activité récente sans recharger la page.

---

## Matrice centralisee des permissions

Cette matrice indique le point de controle effectif. Les controles communs sont appliques par `auth.middleware.js` (session et compte actif), `rbac.middleware.js` (role) et `csrf.middleware.js` (origine et CSRF pour les requetes mutantes par cookie). Les controles de propriete ou de participation restent dans le service ou le controleur de la ressource.

| Surface | Role ou condition | Verification principale |
|---|---|---|
| `POST /api/auth/login`, OAuth GitHub | Public; `state` obligatoire pour OAuth | `routes/auth.routes.js`, `controllers/auth.controller.js` |
| Authentification et profil | Session valide; avatar = agent connecte | `middleware/auth.middleware.js`, routes auth |
| Dossiers, geocodage, signalements | `policier` minimum; modification/retrait d'un dossier = `superviseur` minimum | routes concernees + `rbac.middleware.js` |
| Alertes et communiques | Alerte : `policier`; communique : `superviseur`; modification/archivage : auteur ou `direction` | `routes/alerts.routes.js`, service alertes |
| Utilisateurs | Gestion courante : `superviseur`; promotion et reinitialisation 2FA : `direction` | `routes/users.routes.js`, `rbac.middleware.js` |
| Journal d'audit | `direction` | route audit + `rbac.middleware.js` |
| Messages prives et groupes | Session + participant; gestion des membres = createur du groupe | `routes/messages.routes.js`, services messages/groupes |
| Socket.IO, tous evenements | Session valide, compte actif | `sockets/index.js` |
| Appels individuels `call:*` | Appelant et destinataire participants de l'appel | `sockets/appels.js`, `sockets/valider.js` |
| Appels de groupe `group-call:*` | Agent membre du groupe; payload et etat valides | `sockets/appels-groupe.js`, `sockets/valider.js` |

> Toute nouvelle route ou tout nouvel evenement doit etre ajoute a cette matrice et a son test de refus. Une verification uniquement dans le frontend n'est pas suffisante.

## Maquettes

Les maquettes se trouvent dans le dossier [`maquettes/`](maquettes/).

| Fichier | Écran |
|---|---|
| `CrimeTracker-mobile-connexion.pdf` | Connexion par matricule et mot de passe |
| `CrimeTracker-mobile-ajout-personne-recherchee.pdf` | Ajout d'un dossier de personne recherchée |
| `CrimeTracker-mobile-alertes-temps-reel.pdf` | Alertes et communiqués diffusés en temps réel |
| `CrimeTracker-mobile-gestion-utilisateurs.pdf` | Gestion des utilisateurs et activation des comptes |

---

## Point de concurrence : deux agents modifient le même dossier

### Quoi
Deux agents ouvrent la même fiche et la changent presque en même temps : l'un passe le statut à « capturé » pendant que l'autre corrige la description, ou deux superviseurs modifient le dossier chacun de leur côté. Sans protection, le second enregistrement écraserait le premier sans que personne le sache (« le dernier écrit gagne »). Le choix du verrouillage optimiste est expliqué dans la décision 2.

### Comment
1. **Une version par dossier.** La table `criminal` a une colonne `version`. Le déclencheur PostgreSQL `trg_bump_criminal_version` (fonction `bump_criminal_version`, `schema.sql`) l'augmente de 1 à **chaque** `UPDATE`, quelle que soit la route qui modifie le dossier.
2. **Le client renvoie la version qu'il a lue.** `PATCH /api/criminals/:id/status` et `PUT /api/criminals/:id` exigent le champ `version` (400 s'il manque ou n'est pas un entier positif).
3. **Le serveur n'écrit que si rien n'a changé.** La requête est `UPDATE criminal SET … WHERE id = $id AND version = $version`. Si un autre agent a enregistré entre-temps, la version ne correspond plus : aucune ligne n'est modifiée, rien n'est écrasé.
4. **Réponse 409 avec l'état actuel.** Le service relit le dossier et répond `409` (« Conflit de version ») avec le dossier tel qu'il est maintenant en base (`criminal` dans le corps). Le contrôle et l'écriture sont une seule requête SQL : deux demandes simultanées ne peuvent pas réussir toutes les deux.
5. **Seuls les champs envoyés sont modifiés** (#187) : un `PUT` partiel n'efface plus les autres champs.

```mermaid
sequenceDiagram
    participant A as Agent A (version 3)
    participant B as Agent B (version 3)
    participant API as API
    participant DB as PostgreSQL
    B->>API: PUT /api/criminals/1 { …, version: 3 }
    API->>DB: UPDATE … WHERE id = 1 AND version = 3
    DB-->>API: 1 ligne (le déclencheur passe la version à 4)
    API-->>B: 200, dossier version 4 (+ criminal:updated à tous)
    A->>API: PUT /api/criminals/1 { …, version: 3 }
    API->>DB: UPDATE … WHERE id = 1 AND version = 3
    DB-->>API: 0 ligne (la version est 4)
    API-->>A: 409, dossier actuel (version 4)
```

### Ce que voit l'agent qui perd
- **Changement de statut** (fiche du dossier) : un message rouge dit que le dossier a été modifié entre-temps, par qui, et quel est son statut actuel ; la fiche affiche l'état réel, son changement n'est pas appliqué.
- **Modification complète** (« Modifier le dossier », superviseur et direction) : la fiche affiche aussitôt les informations actuelles, un message dit qui a modifié et que ses changements n'ont pas été appliqués ; son **brouillon reste dans le formulaire** pour qu'il le vérifie et réessaie. Le formulaire envoie la version lue **à son ouverture** : comme la fiche se met à jour en direct (`criminal:updated`), envoyer la version affichée au moment du clic écraserait sans conflit le travail de l'autre agent.
- Dans les deux cas, la fiche de chaque agent connecté se met à jour en temps réel dès qu'un enregistrement réussit.

### Limite connue
`PATCH /api/criminals/:id/address` n'exige pas encore la version : deux changements d'adresse simultanés se remplacent (le dernier gagne). Comme le déclencheur augmente quand même la version, un changement d'adresse fait bien échouer (409) un changement de statut ou une modification lancés en parallèle. Relevé dans la revue de #70.

### Tests
- Routes, base simulée : `backend/serveur/tests/routes/criminals.routes.test.js` (« 400 sans version », « 409 si quelqu'un a modifié le dossier entre-temps : rien n'est écrasé », tests #187).
- Vraie base PostgreSQL : `backend/serveur/tests/integration/postgres.test.js` (« PUT avec une version périmée : 409 et le dossier reste intact », version périmée sur le changement de statut).
- Interface : `frontend/src/tests/modifierDossier.test.jsx` (409 : état actuel affiché et brouillon gardé ; version lue à l'ouverture).
- Deux écritures **simultanées** sur le même dossier, vraie base (récit R2, #205) : `backend/serveur/tests/integration/concurrence.test.js` (deux changements de statut, dix en même temps, deux modifications complètes, statut contre modification, nouvel essai du perdant).

---

## Registre de décisions

### Décision 1 — Authentification à deux facteurs

**Question** : comment sécuriser la connexion des policiers, des superviseurs et de la direction ?

**Options envisagées** :
- Badge et mot de passe seuls : simple, mais un mot de passe volé ou deviné suffit pour accéder au registre.
- Badge, mot de passe et code envoyé par courriel ou SMS : ajoute une étape, mais dépend d'un service externe.
- Badge, mot de passe et code généré par une application d'authentification (TOTP) : ajoute une étape, sans dépendre d'un envoi externe.

**Choix retenu** : badge, mot de passe et code généré par une application d'authentification.

**Raison** : le registre contient des informations sensibles sur des personnes recherchées; un accès non autorisé aurait des conséquences importantes. Le deuxième facteur limite le risque qu'un mot de passe compromis suffise à se connecter, et un code TOTP ne dépend pas de la disponibilité d'un service de courriel ou de SMS.

**Prix de ce choix** : chaque policier doit configurer une application d'authentification avant sa première connexion, et une procédure de récupération doit être prévue en cas de perte de l'appareil.

**Mise à jour du sprint 1 — pas encore réalisée** : l'alpha se connecte avec le matricule et le mot de passe seulement (haché avec bcrypt). L'énoncé de l'alpha précise que des comptes locaux avec mot de passe suffisent : le deuxième facteur n'est donc pas réalisé dans l'alpha. La mention « Authentification à deux facteurs requise » de la page de connexion est listée comme simulée dans le README.

---

### Décision 2 — PostgreSQL avec verrouillage optimiste pour la concurrence

**Question** : comment gérer deux policiers qui modifient le même dossier simultanément ?

**Options envisagées** :
- Verrouillage pessimiste (`SELECT FOR UPDATE`) : bloque la ressource pendant la transaction
- Verrouillage optimiste (champ `version`) : détecte le conflit au moment de l'écriture
- Pas de gestion (dernier écrit gagne — `last-write-wins`)

**Choix retenu** : verrouillage optimiste avec champ `version` dans la table `CRIMINAL`.

**Raison** : les conflits simultanés seront rares (deux policiers sur le même dossier au même instant). Le verrouillage pessimiste pénaliserait inutilement tous les policiers. Le `last-write-wins` ne respecte pas l'exigence du projet.

**Prix de ce choix** : le client doit envoyer le numéro de version courant avec chaque mise à jour, et gérer le cas de rejet en affichant le statut actuel.

---

### Décision 3 — Socket.IO plutôt que Server-Sent Events (SSE) pour le temps réel

**Question** : comment diffuser les alertes et les changements en temps réel ?

**Options envisagées** :
- WebSockets natifs : contrôle complet, mais reconnexion à gérer manuellement.
- Socket.IO : reconnexion automatique et événements nommés.
- Server-Sent Events (SSE) : communication principalement du serveur vers les clients.
- Polling : simple, mais moins réactif et plus coûteux en requêtes.

**Choix retenu** : Socket.IO.

**Raison** : Socket.IO permet de diffuser les alertes, les changements de statut et la présence des policiers sans rechargement. Il gère aussi la reconnexion et la communication bidirectionnelle.

**Fonctionnement** : le serveur authentifie la session, enregistre l'action dans PostgreSQL, puis diffuse l'événement aux clients connectés.

**Deux alertes simultanées** : chaque alerte est enregistrée séparément dans `ALERT` avec un identifiant unique. Aucune alerte n'écrase l'autre; les deux sont ensuite diffusées aux clients.

**Déconnexion et erreurs** : Socket.IO tente automatiquement de se reconnecter. Une alerte qui n'est pas enregistrée n'est pas diffusée.

**Prix de ce choix** : Socket.IO ajoute une dépendance et une configuration supplémentaire avec Docker, mais il est plus adapté que SSE à la communication bidirectionnelle.

---

### Décision 4 — React + Vite et une API Express, plutôt que React Router v7 en rendu serveur

**Question** : la soumission prévoyait React Router v7 avec rendu serveur (SSR). Fallait-il garder ce choix ?

**Options envisagées** :
- React Router v7 en SSR : pages et données servies par le même serveur.
- Application React monopage (Vite) et API Express séparée : le navigateur appelle l'API REST.

**Choix retenu** : React + Vite côté client, API Express séparée, nginx devant les deux en production.

**Raison** : l'API sert aussi Swagger, les scripts de test et Socket.IO; la garder indépendante du rendu des pages simplifie chaque partie et permet de tester le backend seul (Jest + Supertest). L'équipe connaissait déjà React et Express, alors que le SSR de React Router v7 était nouveau pour tout le monde.

**Prix de ce choix** : deux services à construire et à déployer au lieu d'un, et pas de rendu serveur (la première page attend le JavaScript). Pour un outil interne réservé aux agents connectés, le référencement et le premier affichage ne sont pas un enjeu.

---

### Décision 5 — Session par jeton JWT dans un cookie httpOnly

**Question** : où garder la preuve de connexion de l'agent dans le navigateur ?

**Options envisagées** :
- Jeton JWT dans `localStorage`, envoyé dans l'en-tête `Authorization`.
- Jeton JWT dans un cookie `httpOnly`, envoyé automatiquement par le navigateur.
- Session côté serveur stockée en base.

**Choix retenu** : jeton JWT (8 h) dans un cookie `httpOnly`, `SameSite=Lax`. L'en-tête `Authorization: Bearer` reste accepté pour Swagger et les scripts.

**Raison** : le JavaScript de la page ne peut pas lire un cookie `httpOnly` : une faille XSS ne permet pas de voler le jeton. `SameSite=Lax` empêche l'envoi du cookie par un formulaire venant d'un autre site. Le même jeton authentifie aussi la connexion Socket.IO.

**Secret de signature** : `JWT_SECRET` est obligatoire et ne possède aucune valeur de repli. Le démarrage de l'API échoue si cette variable est absente ou vide; `.env.example` indique comment configurer une clé aléatoire.

**Limitation des connexions** : `POST /api/auth/login` accepte au plus cinq tentatives échouées par adresse IP sur une fenêtre de 15 minutes, puis répond `429` avec `Retry-After`. Les connexions réussies ne consomment pas le quota. Le compteur est stocké dans PostgreSQL, partagé entre les instances API, et la clé est un HMAC de l'adresse IP plutôt que l'adresse en clair. L'API ne fait confiance qu'au proxy nginx attendu pour lire l'adresse transmise.

**Protection CSRF** : un middleware global refuse, pour toute méthode qui modifie des données, les origines navigateur qui ne figurent pas dans la liste exacte `SOCKET_ALLOWED_ORIGINS`. Une requête authentifiée par cookie doit aussi fournir dans `X-CSRF-Token` le jeton signé placé dans le cookie lisible `crimetracker_csrf`. Le frontend ajoute cet en-tête automatiquement; les clients authentifiés par `Authorization: Bearer` ne sont pas concernés par le jeton CSRF. Les clients non navigateur sans en-tête `Origin` restent acceptés. Le flux OAuth conserve en plus sa vérification `state`.

**Révocation et autorisations courantes** : chaque route protégée et nouvelle connexion Socket.IO relit dans PostgreSQL l'état actif, le rôle, le grade et le matricule du compte. Les claims de profil du JWT ne font pas autorité : une désactivation ou une modification de rôle s'applique dès la requête ou connexion suivante. Le serveur publie ensuite une notification `LISTEN/NOTIFY` afin que chaque instance API déconnecte les sockets existants d'un compte désactivé. Les notifications perdues lors d'une coupure sont compensées à la reconnexion du listener par un rechargement des comptes désactivés. SQLite, réservé au développement local, ne fournit pas cette propagation entre processus. « Se souvenir de moi » garde le cookie 8 h; sinon il disparaît à la fermeture du navigateur.

---

### Décision 6 — nginx devant l'API : une seule origine

**Question** : comment le frontend joint-il l'API et Socket.IO, en développement comme en production ?

**Choix retenu** : en production, nginx sert le frontend et relaie `/api` et `/socket.io` vers l'API. En développement, le serveur Vite fait le même relais. Socket.IO et les méthodes HTTP mutantes autorisent uniquement les origines exactes définies par `SOCKET_ALLOWED_ORIGINS` (liste séparée par des virgules); les navigateurs qui présentent une origine différente sont refusés.

**Raison** : le navigateur ne voit qu'une seule origine (`localhost:8080`) en production. L'API n'autorise pas les connexions Socket.IO venant de sites inconnus; seul le port de nginx est publié et la base n'est pas joignable directement depuis l'extérieur.

**En-têtes HTTP** : Express applique les en-têtes Helmet (dont `nosniff`, `frameguard` et `Referrer-Policy`); nginx ajoute également `nosniff`, `X-Frame-Options`, `Referrer-Policy` et `Permissions-Policy` aux pages et ressources statiques. `Permissions-Policy` permet la caméra, le micro et la position **au site lui-même seulement** (`camera=(self), microphone=(self), geolocation=(self)`) : la valeur `()` les interdisait aussi à CrimeTracker et bloquait les appels et les messages vocaux. HSTS n'est pas activé tant que le serveur ne termine pas lui-même le HTTPS.

**Prix de ce choix** : un conteneur de plus, et une configuration nginx à maintenir (notamment les en-têtes `Upgrade` pour les WebSockets).

---

### Décision 7 — Script d'initialisation au démarrage plutôt qu'un outil de migration

**Question** : comment créer la base automatiquement sur un clone neuf, comme l'exige l'alpha ?

**Options envisagées** :
- Un outil de migration (node-pg-migrate, Knex…) avec un fichier par changement de schéma.
- Un script d'initialisation : l'API exécute `schema.sql` au démarrage, puis `seed.sql` si la table `app_user` est vide.

**Choix retenu** : le script d'initialisation (`initializeDatabase` dans `config/db-postgres.js`).

**Raison** : le schéma est petit et a peu changé pendant le sprint; un seul fichier SQL lisible suffit et ne demande aucun outil de plus. Les données vivent dans un volume Docker et survivent aux redémarrages.

**Prix de ce choix** : `schema.sql` ne s'applique qu'à une base vide. Une colonne ou une table ajoutée plus tard doit aussi pouvoir être créée sur une base existante.

**Ajustement au début du sprint 2** : ces ajouts sont regroupés dans `database/migrations.sql`, exécuté à chaque démarrage entre `schema.sql` et `seed.sql`. Chaque instruction y est rejouable sans effet (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`) : `app_user.avatar_url`, `sighting.latitude` et `longitude`, la table `message`. Si ce fichier grossit beaucoup, on passera à un outil de migration avec un fichier numéroté par changement.

---

### Décision 8 — Stratégie de tests et intégration continue

**Question** : comment vérifier à chaque poussée que rien n'est cassé, sans dépendre d'une base de données sur chaque poste ?

**Choix retenu** :
- **Tests unitaires et de routes** (Jest + Supertest) avec la base **simulée** : ils couvrent les validations, les rôles, les codes HTTP et les cas d'erreur, et tournent partout en quelques secondes.
- **Tests d'intégration** sur un vrai PostgreSQL, ignorés si aucune base n'est disponible.
- **CI GitHub Actions** à chaque poussée : tests, démarrage réel du serveur, compilation du frontend, puis `docker compose up` de la pile complète vérifiée à travers nginx.
- **Hook `pre-push`** local : les mêmes vérifications avant tout push sur `main`.

**Raison** : l'alpha exige des tests à chaque poussée et une CI verte. Simuler la base garde les tests rapides et indépendants de Docker; la vérification avec `docker compose` attrape les erreurs de configuration que les tests unitaires ne voient pas.

**Prix de ce choix** : les tests avec base simulée ne détectent pas une erreur de SQL; seuls les tests d'intégration et la CI Docker le font. Le frontend n'a pas encore de tests automatisés, seulement sa compilation.

---

### Décision 9 — Photo de profil envoyée en corps brut, vérifiée et protégée

**Question** : comment recevoir la photo de profil d'un agent ?

**Options envisagées** :
- `multipart/form-data` avec une bibliothèque comme multer.
- L'image brute dans le corps de la requête (`Content-Type: image/png`…), lue par `express.raw`.

**Choix retenu** : l'image brute, limitée à 2 Mo et aux formats JPG, PNG et WebP.

**Raison** : un seul fichier par requête, sans champ de formulaire : `express.raw` suffit, sans dépendance de plus. L'API vérifie les premiers octets du fichier (un `Content-Type` se falsifie facilement), choisit elle-même le nom du fichier, et ne sert les photos qu'aux agents connectés.

**Prix de ce choix** : les fichiers sont sur le disque du conteneur de l'API (dans un volume Docker); si l'application tourne un jour sur plusieurs serveurs, il faudra un stockage partagé.

---

### Décision 10 — Connexion GitHub (OAuth 2) avec arctic, compte créé avec le rôle policier

**Question** : comment un agent se connecte-t-il avec son compte GitHub, et quel rôle reçoit un compte jamais vu ?

**Options envisagées** :
- Passport (`passport-github2`) : très répandu, mais sa protection par `state` exige une session côté serveur, que nous n'avons pas (décision 5).
- arctic : une petite bibliothèque OAuth 2 (celle de Lucia) qui construit l'adresse d'autorisation et échange le code contre un jeton, sans imposer de session.
- Écrire l'échange OAuth nous-mêmes : refusé, l'énoncé exige une bibliothèque reconnue.

**Choix retenu** : arctic, avec ce flux :
1. `GET /api/auth/github` génère un `state` aléatoire, le pose dans un cookie `httpOnly` limité à `/api/auth/github` (10 min), puis redirige vers GitHub.
2. Au retour, `GET /api/auth/github/callback` exige le même `state` dans l'adresse et dans le cookie, ce qui protège le flux contre la falsification de requête (CSRF). Il échange ensuite le code (arctic) et lit le profil public (`https://api.github.com/user`).
3. Le compte est retrouvé par `github_id`, ou créé à la première connexion.
4. La session est ensuite **la même** que pour un mot de passe : JWT dans le cookie `crimetracker_session` (décision 5). Les rôles, les permissions et Socket.IO ne font aucune différence entre les deux connexions.

**Rôle et accès d'un nouveau compte GitHub** : par défaut, tout login GitHub est accepté et reçoit `policier`, grade « sergent autres fonctions », le rôle qui a le moins de droits. En production, `GITHUB_ALLOWED_LOGINS` peut contenir une liste blanche de logins séparés par des virgules; un login absent est alors refusé avant toute création de compte. Un compte accepté peut ensuite être désactivé par un superviseur ou la direction, et promu uniquement par la direction.

**Autres choix** :
- Aucune portée n'est demandée : le profil public suffit.
- Le courriel est le courriel public du compte GitHub s'il est libre, sinon l'adresse `<id>+<login>@users.noreply.github.com`. Un compte GitHub n'est **jamais** lié automatiquement à un compte existant par son courriel, pour éviter qu'on prenne le compte de quelqu'un d'autre.
- Le secret de l'OAuth App reste dans le `.env` du serveur; le navigateur ne voit passer que le code et le `state`.

**Prix de ce choix** :
- L'adresse de retour dépend du port : l'OAuth App doit déclarer celle de `docker compose up` (`localhost:8080`) et celle de Vite (`localhost:5173`), et `GITHUB_CALLBACK_URL` doit choisir la bonne.
- Le jeton d'accès GitHub n'est pas conservé : on ne s'en sert qu'une fois, pour lire le profil.

---

### Décision 11 — Adresses converties en position par le serveur, avec Nominatim (OpenStreetMap)

**Question** : comment placer sur la carte une adresse écrite, celle d'un dossier (#64) ou d'un signalement (#65) ?

**Options envisagées** :
- Le navigateur interroge directement un service de géocodage.
- Le serveur interroge Nominatim, le service d'OpenStreetMap, et ne renvoie que la position.
- Un service payant (Google, Mapbox), qui demande une clé et un compte.

**Choix retenu** : le serveur interroge Nominatim (`services/geocoding.service.js`). La route `GET /api/geocode` sert au formulaire de signalement. L'ajout d'un dossier et `PATCH /api/criminals/:id/address` placent l'adresse eux-mêmes.

**Raison** :
- Nominatim est gratuit, sans clé, et c'est la même source que les tuiles de la carte.
- Sa politique d'utilisation exige un User-Agent qui identifie l'application et au plus une requête par seconde. Le serveur peut garantir ces deux règles pour tous les agents : il espace les requêtes et garde les réponses en mémoire.
- La route exige une session, pour que l'API ne serve pas de relais ouvert.

**Prix de ce choix** :
- L'API doit pouvoir joindre Internet.
- Si Nominatim ne répond pas, le dossier est enregistré **sans** position. Le formulaire de signalement propose alors de cliquer sur la carte.
- Une requête par seconde suffit pour une équipe, mais pas pour un import massif de dossiers.

---

### Décision 12 — Pièces jointes en corps brut, type vérifié par le contenu, lecture réservée aux participants

**Question** : comment envoyer une image, un GIF, un PDF ou un message vocal dans la messagerie (#57, #59) sans ouvrir une faille ?

**Options envisagées** : un formulaire `multipart/form-data` (bibliothèque multer); le fichier en corps brut, comme la photo de profil (décision 9); un service de stockage externe.

**Choix retenu** : le fichier est envoyé en corps brut (`POST /api/messages/attachments`, 10 Mo au plus). Le serveur vérifie sa **signature** (les premiers octets), pas seulement le type annoncé : JPEG, PNG, WebP, GIF, PDF, WebM, Ogg, MP4 audio et MP3. Il l'enregistre sous un nom tiré au hasard dans `uploads/messages`, hors du dossier public. `GET /api/messages/:messageId/attachment` ne le sert qu'aux deux agents de la conversation ou aux membres du groupe.

**Raison** : même méthode que la photo de profil, déjà testée; un fichier renommé en `.png` mais qui est un exécutable est refusé (`415`); une adresse de fichier copiée ne donne rien à un autre agent (`403`).

**Prix de ce choix** : un fichier par envoi; nginx doit accepter 11 Mo sur `/api/` (`client_max_body_size`); les fichiers restent sur le disque de l'API (volume Docker), sans copie de sauvegarde.

### Décision 13 — Modifier un message pendant 15 minutes, le supprimer sans le faire disparaître du fil

**Question** : comment permettre de corriger ou de retirer un message (#143, #144) sans qu'un agent réécrive l'historique ?

**Choix retenu** : seul l'expéditeur modifie son message, pendant 15 minutes; la condition est **dans la requête SQL** (`created_at > now() - 15 minutes`), pas seulement dans le contrôleur. La suppression est « douce » : la ligne reste, son texte et sa pièce jointe sont effacés, le fil affiche « Message supprimé ». Les autres participants reçoivent `message:updated` ou `message:deleted`.

**Raison** : le délai vérifié au moment d'écrire évite une course entre la vérification et l'écriture; garder la ligne garde l'ordre du fil et les réponses compréhensibles.

**Prix de ce choix** : l'ancien texte n'est pas conservé (pas d'historique des versions); une pièce jointe ne se modifie pas, elle se supprime et se renvoie.

### Décision 14 — Appels audio et vidéo en WebRTC, le serveur ne relaie que la signalisation

**Question** : comment permettre à deux agents de se parler ou de se voir (#56) ?

**Options envisagées** : un service d'appel externe (Twilio, Jitsi); faire passer le son et l'image par le serveur; WebRTC pair à pair, avec Socket.IO pour la signalisation.

**Choix retenu** : WebRTC pair à pair. Le serveur relaie seulement `call:invite`, `call:accept`, `call:refuse`, `call:end` et `call:signal` entre les deux agents, après avoir validé chaque message (taille de l'offre, format du candidat ICE). Un serveur STUN public trouve l'adresse de chaque navigateur. Sur téléphone, l'appel vidéo passe en plein écran, avec le choix entre la caméra avant et la caméra arrière.

Appeler un agent **hors ligne** : l'invitation attend 30 secondes; s'il se connecte pendant ce temps, l'appel sonne chez lui. Un appel qui finit sans réponse laisse un message « Appel manqué » (`message.kind`) dans la conversation privée, compté dans les non-lus. Un agent ne peut avoir qu'une invitation à la fois vers le même collègue, pour éviter une rafale d'appels manqués.

**Raison** : aucun compte ni clé externe; le son et l'image ne passent pas par le serveur et ne sont pas enregistrés; la signalisation réutilise la connexion Socket.IO authentifiée.

**Prix de ce choix** :
- Le navigateur n'accorde le micro et la caméra qu'en **HTTPS** (ou sur `localhost`) : sur un téléphone ouvert par `http://192.168.x.x`, l'appel est impossible et l'application le dit.
- L'en-tête `Permissions-Policy` doit permettre le micro et la caméra au site (décision 6).
- Sans serveur TURN, deux réseaux très fermés (pare-feu d'entreprise, certains réseaux mobiles) peuvent empêcher l'appel.
- Les invitations en attente sont gardées en mémoire : un redémarrage du serveur les oublie.

### Décision 15 — Réactions emoji : une par agent et par message

**Question** : comment réagir à un message sans écrire de réponse ?

**Choix retenu** : une table `message_reaction` dont la clé primaire est `(message_id, user_id)`. Comme dans Messenger, toucher une autre emoji remplace la sienne, retoucher la même la retire. Le serveur n'accepte qu'une emoji (pas de texte), et seulement d'un participant de la conversation ou d'un membre du groupe. Les réactions arrivent avec chaque message (`reactions: [{ emoji, user_ids }]`) et en direct (`message:reactions`).

**Raison** : la clé primaire garantit la règle « une par agent » sans code de vérification; les réactions se relisent avec le fil, sans requête de plus.

**Prix de ce choix** : on ne peut pas mettre deux emoji différentes sur le même message.

### Décision 16 — Mise en ligne : machine virtuelle Azure mise à jour depuis les images de la CI

**Question** : comment rendre la bêta accessible en ligne, avec la même version que `main` ?

**Options envisagées** : GitHub Pages seul (frontend sans serveur, donc sans API ni temps réel); un hébergeur de conteneurs payant; une machine virtuelle Azure.

**Choix retenu** : une machine virtuelle Azure (Ubuntu) fait tourner `deploy/compose.yml` avec les images publiées par la CI sur GHCR. Caddy fournit le HTTPS (certificat automatique) devant nginx. Toutes les 5 minutes, une tâche `cron` récupère les nouvelles images et redémarre les conteneurs qui ont changé. GitHub Pages redirige vers cette adresse.

**Raison** : la même image que celle testée par la CI; le HTTPS est nécessaire pour la connexion GitHub et pour les appels (décision 14); rien à faire à la main après une fusion dans `main`.

**Prix de ce choix** : la base de données en ligne est distincte de la base locale de chaque membre; une mise à jour coupe le service quelques secondes pendant le redémarrage; les secrets (`.env`) sont copiés sur la machine à la main.

### Décision 17 — Direction de design E : menu par usage, barre du bas sur téléphone

**Question** : comment rendre l'interface plus claire sur ordinateur et utilisable sur téléphone, sur le terrain ?

**Choix retenu** : parmi les directions proposées, l'équipe a choisi la direction E. Le menu latéral range les pages par usage (Terrain, Communication, Gestion), se réduit à une colonne d'icônes et montre l'état du temps réel. Sous 860 px, il est remplacé par une barre de 5 boutons en bas de l'écran (Accueil, Registre, Carte, Messages, Plus). Les titres utilisent Barlow Condensed, le texte Inter, les matricules JetBrains Mono. Les animations sont courtes et coupées si le système demande moins de mouvement.

**Raison** : sur le terrain, un agent utilise surtout son téléphone d'une main; les quatre destinations les plus utilisées restent à portée du pouce. La simulation de 100 agents a montré que le contenu dépassait de l'écran sur téléphone.

**Prix de ce choix** : chaque page doit être reprise pour suivre la direction E; ce travail continue au sprint 3.

### Décision 18 — Compte rapide de l'équipe : gardé pour la démonstration, jamais créé en production

**Question** : le compte « matricule `1`, mot de passe `2` » a le rôle Direction. Il était recréé à chaque démarrage de l'API, y compris sur le serveur en ligne (#73, #86). Le garder ou le retirer ?

**Choix retenu** (Massyle, Product Owner, 3 novembre) : le garder pour la démonstration et les tests en local, et ne plus jamais le créer en production. Le réglage `COMPTE_EQUIPE` en décide : absent ou `true` en local (`compose.yml`), `false` dans `deploy/compose.yml`. En production, l'API ne l'ajoute plus au démarrage, et dans une base neuve elle le désactive juste après les données de départ.

**Raison** : un compte de direction au mot de passe public donne tous les droits à n'importe qui sur un site en ligne. En local, il fait gagner du temps à toute l'équipe et sert aux démonstrations.

**Prix de ce choix** : sur la machine Azure, le compte existe déjà dans la base (créé avant cette décision). Il reste actif tant qu'il sert à la démonstration, puis il est désactivé depuis la page Utilisateurs après la remise du 3 décembre. Les comptes de démonstration par rôle (`Alpha2026!`) ne changent pas.


### Décision 19 — Double authentification par application, facultative pour tous les comptes

**Question** : protéger la connexion par un deuxième facteur ? Pour quels comptes, et l'imposer ou non ?

**Choix retenu** (Massyle, Product Owner, 11 novembre) : une double authentification par application (TOTP, RFC 6238), comme Google Authenticator ou Microsoft Authenticator, **proposée à tous les comptes**, ceux avec mot de passe comme ceux qui se connectent par GitHub. Elle reste **facultative** : chacun l'active dans « Mon profil ».

- **Activation** : un code QR (adresse `otpauth://`) et une clé manuelle, puis un premier code à 6 chiffres. L'agent reçoit 10 codes de secours, montrés une seule fois.
- **Connexion** : quand elle est active, le mot de passe (ou GitHub) ne crée pas de session. Le serveur pose un cookie httpOnly de deuxième étape, valable 5 minutes et signé avec une autre clé que les sessions; la session n'est posée qu'après un bon code (`POST /api/auth/login/code`).
- **Stockage** : le secret est chiffré en base (AES-256-GCM, clé dérivée de `TOTP_KEY` ou, à défaut, de `JWT_SECRET`); les codes de secours sont hachés (bcrypt). Rien n'est lisible en clair dans la base.
- **Protections** : un code ne sert qu'une fois (dernier pas de 30 secondes gardé en base); 5 mauvais codes bloquent le compte 15 minutes; la limite de 5 échecs par adresse IP (#89) s'applique aussi aux codes.
- **Perte du téléphone** : un code de secours, ou la direction réinitialise la double authentification de l'agent (`POST /api/users/:id/2fa/reinitialiser`), jamais la sienne. Activation, désactivation, réinitialisation, code de secours utilisé et code raté sont inscrits au journal d'audit.

**Raison** : un compte de policier donne accès au registre des personnes recherchées; un mot de passe volé ne doit pas suffire. L'algorithme est écrit avec le module `crypto` de Node, sans dépendance, et vérifié sur les valeurs de référence de la RFC 6238.

**Prix de ce choix** : facultative, elle ne protège que les comptes qui l'activent. L'imposer à la direction rendrait inutilisables les comptes de démonstration que l'enseignant doit pouvoir parcourir. Changer `JWT_SECRET` sans définir `TOTP_KEY` rend les secrets illisibles : il faut alors réinitialiser la double authentification des comptes concernés.

## Traçabilité des décisions mises en œuvre par Michael — sprint 2

Les choix techniques liés au temps réel et à la carte ont été corrigés et validés dans les commits suivants :

| Commit | Date | Mise en œuvre documentée |
|---|---|---|
| [`74f6955`](https://github.com/dr-arobase/projet-DA_3/commit/74f6955) | 28 octobre 2026 | Correction de la propagation des événements temps réel, du rafraîchissement, des notifications et du parcours de carte |
| [`3126b96`](https://github.com/dr-arobase/projet-DA_3/commit/3126b96) | 28 octobre 2026 | Intégration des corrections du sprint 2 et rattachement au récit #11 |

Ces changements appliquent les décisions 3, 4, 6 et 11 : Socket.IO pour les événements, React + Vite côté client, une origine nginx en production et géocodage côté serveur. La fonctionnalité est livrée par la [PR #136](https://github.com/dr-arobase/projet-DA_3/pull/136), ensuite revue et fusionnée.
