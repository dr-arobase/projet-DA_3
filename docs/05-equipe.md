# Organisation de l'équipe — CrimeTracker

## Membres

| Prénom | Rôle |
|---|---|
| Massyle | Product Owner |
| Eric | Scrum Master |
| Chrysler | Testeur |
| Michael | Testeur |

**Massyle** est Product Owner : il priorise et ordonne le backlog en concertation avec l'équipe. **Eric** est Scrum Master : il anime la mêlée quotidienne, la planification et la rétrospective. **Chrysler** et **Michael** agissent comme testeurs : ils valident les critères d'acceptation et les tests avant chaque revue de sprint. Le professeur joue le rôle de client.

---

## Sprint 3 — toute l'équipe

Établi le 10 décembre d'après GitHub, pour les PR fusionnées dans `main` depuis la fin de la bêta (31 octobre).

| Membre | PR fusionnées | Dont approuvées par un coéquipier | PR revues | Récits engagés |
|---|---:|---:|---:|---|
| **Massyle** | 19 | 0 | 4 | R3 (en partie) |
| **Chrysler** | 16 | 6 | — (voir sa ligne) | R2, R6 (terminés) |
| **Michael** | 2 | 1 | 0 | R1 (terminé), R4 hors engagement (en partie) |
| **Eric** | 1 (PR #252, 10 décembre) | 1 | 9 | R5 (coupé au gel, terminé après l'échéance) |

Le nombre de PR ne dit pas la taille du travail; il montre surtout que les revues ont manqué et que le travail n'a pas été réparti également.

## Sprint 3 — ligne de Michael

| Membre | Récits responsables | Réalisé |
|---|---|---|
| **Michael** | M2–M3, M5–M15, M16–M32 | Temps réel et mise à jour locale du tableau de bord; cartes mobiles; annuaire et actions de contact; recherche en direct; états d'erreur; documentation et scénarios de revue. |


## Sprint 3 — ligne de Chrysler

| Membre | Récits et tickets | Réalisé | Demandes de tirage |
|---|---|---|---|
| **Chrysler** | #202 (un policier diffuse une alerte), #187 (modifier un dossier sans effacer les champs absents), FC2 / #98 (conflit de version affiché à l'écran), #84 (en partie) | Diffusion d'alerte ouverte aux policiers, communiqué réservé (403), caractères invisibles refusés dans les alertes (12-13 nov.); modification partielle d'un dossier et formulaire « Modifier le dossier » avec gestion du 409 et brouillon gardé, 5 tests d'interface et un test sur PostgreSQL (13 nov.); correction du journal `TOTP_RESET` écrit sans `await` (13 nov.); `criminal_id` non numérique → 400 sur les signalements (10 nov., PR en revue); revues des PR #170, #168, #169 et #163 à #167 | [#228](https://github.com/dr-arobase/projet-DA_3/pull/228), [#229](https://github.com/dr-arobase/projet-DA_3/pull/229), [#230](https://github.com/dr-arobase/projet-DA_3/pull/230) (fusionnées le 13 nov. par l'auteur, sans relecture préalable : relecture demandée après coup) |

## Sprint 3 — ligne d'Eric

Écrite par Massyle d'après GitHub; à relire et à compléter par Eric.

| Membre | Récits et tickets | Réalisé | Demandes de tirage |
|---|---|---|---|
| **Eric** | R5 (#181, test à deux navigateurs), sécurité (#81, #82, #211, #214, #215), #222 (page « Archives ») | **Revues** : #195, #196, #197, #236, #238 et #240 à #243. **Code, dans `main` depuis le 10 décembre** (avec deux commits de correction de Massyle après sa revue) : sécurité et déploiement (12 nov.); puis, du 6 au 9 décembre, scénarios Playwright, tests CSRF, XSS et WebSocket, révocation des sessions, page « Archives », quota des pièces jointes, contrôles de sécurité dans la CI et documentation des permissions | [#252](https://github.com/dr-arobase/projet-DA_3/pull/252) |

## Sprint 3 — ligne de Massyle

| Membre | Récits et tickets | Réalisé | Demandes de tirage |
|---|---|---|---|
| **Massyle** | R3 (#207, site final en ligne), #73 et #86 (compte 1 / 2, décision 18), #194 (Swagger fermé), #180 (HSTS), #184 (sauvegarde), #185 (mémoire), #209 (données de démonstration), #104 (README final) | **Product Owner** : engagement et ordre d'abandon du sprint 3 (3 nov.); demandes du PO transformées en tickets avec critères et points (#202, #219 à #223); tableau du Project tenu à jour. **Code** : plan de corrections fusionné le 4 nov. (#161 à #170 : TURN, Swagger complet, 404 JSON, SQLite retiré, file du géocodage, verrouillage optimiste, journal d'audit, textes invisibles); appels de groupe et photos (#203); double authentification par application pour tous les comptes, avec codes de secours, blocage et réinitialisation par la direction (#225); alertes et communiqués sans limite (#226); Swagger fermé en production, CSP et 13 dossiers fictifs (#224); HSTS, sauvegarde quotidienne, journaux limités, surveillance du site et marche à suivre sur Azure (`deploy/EXPLOITATION.md`). **Revues** : #195, #196 et #197 de Michael (corrections poussées sur #197 à sa demande). **Fin du sprint** : appels sur réseaux lents et corrections visuelles (#248, #249); archivage et réactivation des dossiers (#221), statistiques par période, mot de passe oublié et failles des dépendances (#250). Aucune de ses 19 PR n'a été approuvée par un coéquipier | [#161](https://github.com/dr-arobase/projet-DA_3/pull/161) à [#170](https://github.com/dr-arobase/projet-DA_3/pull/170), [#201](https://github.com/dr-arobase/projet-DA_3/pull/201), [#203](https://github.com/dr-arobase/projet-DA_3/pull/203), [#224](https://github.com/dr-arobase/projet-DA_3/pull/224), [#225](https://github.com/dr-arobase/projet-DA_3/pull/225), [#226](https://github.com/dr-arobase/projet-DA_3/pull/226), [#245](https://github.com/dr-arobase/projet-DA_3/pull/245), [#248](https://github.com/dr-arobase/projet-DA_3/pull/248) à [#250](https://github.com/dr-arobase/projet-DA_3/pull/250) |

**Organisation de l'équipe (Massyle, PO)** :

- **Plan de l'équipe en ligne**, créé par Massyle le 2 novembre pour assigner les tâches ([page du plan](https://claude.ai/artifact/14CDYX9ZTzaYGyy4uLLa5F)) : chaque tâche du sprint 3 a un responsable, une gravité, une échéance, un critère « Terminé quand » et l'endroit où elle se trouve (ticket, PR, fichier). Chacun coche ses tâches sur la page; l'avancement de chaque personne s'affiche (tâches terminées sur le total).
- **La règle du plan (11 novembre)** : une tâche n'est cochée que si elle est vraiment dans `main` (PR fusionnée, tests verts, site en ligne essayé). Chaque tâche porte la date et le résultat de la dernière vérification (« fait », « en partie », « pas fait »); une tâche cochée à tort est décochée.
- **Une page de tâches par personne**, ligne par ligne, envoyée au coéquipier qui la demande (Chrysler, 100 tâches), pour savoir quoi faire sans chercher dans le plan.
- **Les tickets suivent le plan** : un ticket ouvert pour chaque problème vu sur le site en ligne; un ticket fermé sans correction est rouvert avec ce qui manque.
- **Chaque mercredi**, un message à l'équipe : les tâches en retard, par personne, tirées du plan.

---

## Rituels

| Rituel | Quand | Durée | Comment |
|---|---|---|---|
| **Mêlée quotidienne** | Chaque jour de cours ensembles (en classe) + Pendant la pause commune le mardi pendant environ 1h, format : ce que j'ai fait / ce que je vais faire / ce qui bloque |
| **Planification de sprint** | Premier bloc de chaque sprint | 30–45 min | En classe, on découpe les récits en tâches GitHub et on s'assigne |
| **Revue de sprint** | Dernier bloc de chaque sprint | 20 min | Démo de l'incrément au prof |
| **Rétrospective** | Juste après la revue | 15 min | Format : ce qui a bien marché / ce qu'on change / une action concrète |

---

## Définition de « terminé » (*Definition of Done*)

Un récit est **terminé** si et seulement si :

- [ ] Le code est fusionné dans `main` via une demande de tirage (PR) relue et approuvée par au moins un coéquipier
- [ ] L'intégration continue (GitHub Actions) est verte sur `main`
- [ ] Des tests automatisés couvrent le comportement ajouté (au moins les chemins heureux et le principal cas d'erreur)
- [ ] Tous les critères d'acceptation du récit sont satisfaits et vérifiables
- [ ] L'application démarre depuis un clone neuf avec `docker compose up` sans erreur
- [ ] Aucun secret (mot de passe, clé API) n'est commis dans le dépôt

---

## Conventions

### Branches
- `main` : branche stable, toujours verte en CI
- Nomenclature : `feature/<numéro-ticket>-<description-courte>` (ex. `feature/4-ajouter-criminel`)
- Nomenclature pour corrections : `fix/<numéro-ticket>-<description-courte>`
- Pas de commit direct sur `main` — toujours passer par une PR

### Messages de commit
Chaque message doit suivre la formule : type(partie-du-projet): explications

feat : pour une nouvelle fonctionnalité (ex: feat(criminel): ajouter le formulaire)

fix : pour corriger un bug (ex: fix(auth): corriger la connexion)

test : pour ajouter ou modifier des tests

docs : pour modifier de la documentation (README, etc.)

chore : pour les tâches de configuration ou de nettoyage

Fermer un ticket automatiquement :
Écris Closes #numéro dans ton message pour fermer la tâche GitHub correspondante (ex: Closes #4).

### Conventions de nommage du code

Pour limiter les écarts et les ambiguïtés, le code doit suivre une convention de nommage cohérente :

- Utiliser le français pour les libellés visibles par l'utilisateur et les messages de l'interface ; utiliser l'anglais pour les identifiants techniques, variables internes, fichiers, routes et clés de base de données, lorsqu'ils ne sont pas affichés à l'utilisateur.
- Éviter de mélanger les langues dans un même symbole ou composant : par exemple, `searchDossiers` est préférable à `recherche_dossiers` si le code est en anglais, et `dossierEnCours` est préférable à `currentDossier` si la logique est en français.
- Les noms de fichiers et dossiers doivent rester en anglais, sauf les composants et pages déjà nommés selon le domaine métier et documentés au projet.
- Les routes, colonnes SQL et contrôleurs suivent la convention anglaise ; les libellés affichés restent français.
- Les commits, PR et tickets reflètent les mots-clés de l'issue/du ticket concerné dans le même langage que le contexte métier.

### Revue de code
- Toute Pull Request doit avoir **1 approbation** avant fusion
- Le relecteur vérifie : logique, sécurité (pas d'injection, pas de secrets exposés), conformité à la DoD
- On ne fusionne pas sa propre PR sauf urgence documentée dans le journal

---

## Contributions individuelles — sprint 2

| Membre | Récits responsables | Autres réalisations | Demandes de tirage |
|---|---|---|---|
| **Massyle** | #50 (connexion GitHub), #53 (annuaire), #54-#55 (messagerie et groupes), #56 (appels audio et vidéo), #57-#59 (fichiers, émojis, messages vocaux), #62 (accents), #63 (notifications), #64-#66 (carte), #141 (non-lus), #143-#144 (modifier, supprimer un message) | Product Owner : engagement du sprint 2 écrit le 15 octobre; vérification de bout en bout et audit (#67, 61 tickets #73 à #133); nettoyage du dépôt; pages Alertes, Communiqués, Annuaire, Statistiques, Utilisateurs et 404; intégration du travail de Chrysler (#139); mise en ligne sur GitHub Pages puis sur Azure (HTTPS, mise à jour automatique depuis `main`); réactions emoji, appels sur téléphone et vers un agent hors ligne; direction de design E. Revues : PR #156 approuvée, PR #137 revue. Aucune des 28 PR de Massyle n'a été revue par un coéquipier | [#44](https://github.com/dr-arobase/projet-DA_3/pull/44) à [#49](https://github.com/dr-arobase/projet-DA_3/pull/49), [#51](https://github.com/dr-arobase/projet-DA_3/pull/51), [#52](https://github.com/dr-arobase/projet-DA_3/pull/52), [#60](https://github.com/dr-arobase/projet-DA_3/pull/60), [#61](https://github.com/dr-arobase/projet-DA_3/pull/61), [#68](https://github.com/dr-arobase/projet-DA_3/pull/68), [#69](https://github.com/dr-arobase/projet-DA_3/pull/69), [#70](https://github.com/dr-arobase/projet-DA_3/pull/70), [#72](https://github.com/dr-arobase/projet-DA_3/pull/72), [#116](https://github.com/dr-arobase/projet-DA_3/pull/116), [#134](https://github.com/dr-arobase/projet-DA_3/pull/134), [#135](https://github.com/dr-arobase/projet-DA_3/pull/135), [#139](https://github.com/dr-arobase/projet-DA_3/pull/139), [#142](https://github.com/dr-arobase/projet-DA_3/pull/142), [#145](https://github.com/dr-arobase/projet-DA_3/pull/145) à [#149](https://github.com/dr-arobase/projet-DA_3/pull/149), [#152](https://github.com/dr-arobase/projet-DA_3/pull/152), [#153](https://github.com/dr-arobase/projet-DA_3/pull/153), [#155](https://github.com/dr-arobase/projet-DA_3/pull/155), [#158](https://github.com/dr-arobase/projet-DA_3/pull/158) (détail dans `04-sprints.md`) |
| **Eric** | #16 (révocation des sessions d'un compte désactivé) | Coordination du sprint, corrections d'authentification, partage PostgreSQL des révocations et revue des correctifs de sécurité | [#137](https://github.com/dr-arobase/projet-DA_3/pull/137) |
| **Chrysler** | #10 (création de compte), #12 (validation des alertes et dossiers liés) | Validation des identifiants, des champs du registre et de la pagination; refactorisation des services de comptes et d'alertes; vérification fonctionnelle des parcours de la bêta |Commits [`225b0de`](https://github.com/dr-arobase/projet-DA_3/commit/225b0de) (#12), [`714878a`](https://github.com/dr-arobase/projet-DA_3/commit/714878a) (#10, grade et rôle), [`5dc0c71`](https://github.com/dr-arobase/projet-DA_3/commit/5dc0c71) (validation des identifiants), [`431314a`](https://github.com/dr-arobase/projet-DA_3/commit/431314a) (champs du registre), [`a8f4276`](https://github.com/dr-arobase/projet-DA_3/commit/a8f4276) (pagination), [`5753663`](https://github.com/dr-arobase/projet-DA_3/commit/5753663) (code mort), [`5547601`](https://github.com/dr-arobase/projet-DA_3/commit/5547601) (services), intégrés dans `main` par [#139](https://github.com/dr-arobase/projet-DA_3/pull/139) (29 oct.) et [#157](https://github.com/dr-arobase/projet-DA_3/pull/157) (30 oct.)|
| **Michael** | #11 (tableau de bord temps réel) | Mise en œuvre et validation du parcours temps réel du tableau de bord; correction de la propagation des mises à jour, du rafraîchissement et des notifications; stabilisation de la carte et des accès aux pages de gestion, des profils et de l'authentification; vérification des régressions sur les rôles agent et superviseur avant la revue; préparation et intégration de la PR finale #136; rédaction et mise à jour de la documentation du sprint, de la conception, des risques, du journal de bord et des éléments de remise. Historique Git du sprint 2 : [`74f6955`](https://github.com/dr-arobase/projet-DA_3/commit/74f6955), [`3126b96`](https://github.com/dr-arobase/projet-DA_3/commit/3126b96), [`9ea8e72`](https://github.com/dr-arobase/projet-DA_3/commit/9ea8e72), [`18c25f9`](https://github.com/dr-arobase/projet-DA_3/commit/18c25f9) | [#136](https://github.com/dr-arobase/projet-DA_3/pull/136) |

---

## Contributions individuelles — sprint 1

Établi à partir de l'historique Git de `main` (`git shortlog -sn --since=2026-09-10 main`), des branches, des demandes de tirage et des tickets GitHub au 6 octobre. Comptes GitHub : Massyle = `massyle` / `dr-arobase`, Eric = `Lenrics-01` (aussi « Gouife A Djiben » et « Eric, Christian », même adresse), Chrysler = `nleukeu` / `nleukeu76`, Michael = `MichaelLaurore`.

| Membre | Récits responsables (tickets) | Réalisé dans le dépôt | Commits dans `main` | Demandes de tirage |
|---|---|---|---|---|
| **Massyle** | #3 (avec Chrysler et Michael), #24 | Structure du backend et schéma PostgreSQL; Swagger; tests Jest/Supertest du backend; frontend (connexion, tableau de bord en temps réel, pages du registre : liste, fiche, ajout, statut, retrait, recherche); page « Mon profil » (photo, mot de passe); session par cookie httpOnly; Docker (`compose.yml`, images de production, `deploy/`); CI complète; protection de `main`; README et documents du sprint | 28 | [#35](https://github.com/dr-arobase/projet-DA_3/pull/35) et [#36](https://github.com/dr-arobase/projet-DA_3/pull/36) (fusionnées, revues par Eric), [#23](https://github.com/dr-arobase/projet-DA_3/pull/23) et [#34](https://github.com/dr-arobase/projet-DA_3/pull/34) (ouvertes) |
| **Eric** | Aucun récit engagé (voir plus bas) | Premier `ci.yml` (GitHub Actions); validation des entrées; tests de routes; revue de [#35](https://github.com/dr-arobase/projet-DA_3/pull/35) et [#36](https://github.com/dr-arobase/projet-DA_3/pull/36) | 13 | [#22](https://github.com/dr-arobase/projet-DA_3/pull/22) (ouverte) |
| **Chrysler** | #3, #4, #5, #6, #7, #8, #9 (backend) | Routes du backend (registre, utilisateurs, signalements, alertes, journal d'audit), rôles, Socket.IO et présence en temps réel | 4 | Aucune : branche `chystbranch` fusionnée dans `main` le 30 septembre sans PR |
| **Michael** | #3, #4, #5, #6, #8 (backend) | Authentification (routes, contrôleur), routes des dossiers (`criminal`, `dossier.js`, retiré ensuite car jamais branché dans `app.js`, ticket #43), premiers `Dockerfile` et `docker-compose.yml`, Swagger, organisation de `docs/`, entrées du journal du sprint 1 | 18 | [#37](https://github.com/dr-arobase/projet-DA_3/pull/37) (fusionnée, revue par Massyle) |

**Écarts constatés** :
- Eric n'a été responsable d'aucun récit du sprint 1, alors que chaque membre doit l'être d'au moins un. Son travail a porté sur l'intégration continue, la validation et les tests, et sur la revue des PR. Au sprint 2, il est responsable d'au moins un récit dès la planification.
- Le nombre de commits ne mesure pas l'effort : Chrysler a livré la plus grande partie des routes du backend en 4 commits volumineux.
- Les écrans du registre (#4 à #9) ont été livrés dans une seule grande PR (#35); la revue s'est limitée à une approbation. Au sprint 2 : une PR par ticket, et une revue avec au moins un commentaire concret.

### Définition de « terminé » : appliquée en retard

La définition de « terminé » n'a pas changé, mais elle **n'a pas été respectée** pendant la plus grande partie du sprint 1 : jusqu'au 30 septembre, le travail était poussé directement sur `main` ou fusionné sans demande de tirage revue. Depuis :
- `main` est protégée sur GitHub (ticket [#28](https://github.com/dr-arobase/projet-DA_3/issues/28)) : PR obligatoire et les deux vérifications de la CI vertes, administrateurs compris. L'approbation d'un coéquipier a été exigée par GitHub du 2 au 6 octobre; depuis le 6 octobre, elle n'est plus imposée par GitHub et reste une règle d'équipe;
- les PR #35, #36 et #37 sont passées par cette règle;
- chaque récit passe par sa branche `feature/<ticket>-…` et une PR avec `Closes #n`, et le relecteur laisse un commentaire concret, pas seulement une approbation.

---

## Contributions individuelles — sprint 0 (soumission)

| Membre | Rôle | Contributions principales | Liens utiles |
|---|---|---|---|
| **Massyle** | Product Owner | Priorisation du backlog, cadrage du produit, définition des besoins et gestion de la conformité du projet | [#3](https://github.com/dr-arobase/projet-DA_3/issues/3), [#4](https://github.com/dr-arobase/projet-DA_3/issues/4), [#10](https://github.com/dr-arobase/projet-DA_3/issues/10), [63b682b](https://github.com/dr-arobase/projet-DA_3/commit/63b682b) |
| **Eric** | Scrum Master | Coordination de la planification, suivi des sprints, organisation et animation des rituels | [#11](https://github.com/dr-arobase/projet-DA_3/issues/11), [#12](https://github.com/dr-arobase/projet-DA_3/issues/12), [#13](https://github.com/dr-arobase/projet-DA_3/issues/13), [df7a67b](https://github.com/dr-arobase/projet-DA_3/commit/df7a67b) |
| **Chrysler** | Testeur | Vérification des critères d'acceptation, revue des parcours utilisateur et validation fonctionnelle | [#6](https://github.com/dr-arobase/projet-DA_3/issues/6), [#7](https://github.com/dr-arobase/projet-DA_3/issues/7), [#8](https://github.com/dr-arobase/projet-DA_3/issues/8), [c7297e3](https://github.com/dr-arobase/projet-DA_3/commit/c7297e3) |
| **Michael** | Testeur | Validation des cas d'erreur, revue des maquettes et contrôle de la cohérence du backlog | [#14](https://github.com/dr-arobase/projet-DA_3/issues/14), [#15](https://github.com/dr-arobase/projet-DA_3/issues/15), [#16](https://github.com/dr-arobase/projet-DA_3/issues/16), [e4ff297](https://github.com/dr-arobase/projet-DA_3/commit/e4ff297) |

Les contributions sont rattachées aux tickets GitHub et aux commits du dépôt pour garder une traçabilité claire entre le travail produit et le backlog de la remise.
