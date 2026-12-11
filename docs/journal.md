**JOURNAL DE BORD — SPRINT 0**
Projet : CrimeTracker

**Bloc 1 — vendredi 21 août 2026**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•	Présentation de l’énoncé par le professeur.
•	Formation de l’équipe.
•	Exploration de différentes pistes de sujets en groupe.
Ce qui bloque : Aucun blocage signalé.
Décisions prises : Piste retenue pour le sujet : une application de gestion des avis de recherche destinée aux corps policiers nationaux.


**Bloc 2 — mercredi 26 août 2026**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•	Approfondissement du concept de CrimeTracker.
•	Identification des deux rôles principaux : agent et superviseur.
•	Discussion autour de la fonctionnalité en temps réel : le tableau de bord en direct a été retenu comme élément central de l’application.
•	Première réflexion sur la pile technologique : React Router v7, PostgreSQL et Socket.IO.
Ce qui bloque : Une hésitation subsistait entre Socket.IO et SSE pour la gestion du temps réel. La décision s’est finalement portée sur Socket.IO, notamment pour son fonctionnement bidirectionnel et parce que cette technologie est enseignée dans le cours.
Décisions prises : Nom de l’application : CrimeTracker. Pile technologique retenue : React Router v7, PostgreSQL, Docker, Socket.IO et GitHub Actions.


**Bloc 3 — vendredi 28 août 2026 (Point de contrôle 1)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•	Présentation de l’argumentaire au professeur.
•	Début de la mise en place générale du projet et de l’organisation du travail.
•	Révision de la vision du projet et des fonctionnalités principales.
•	Poursuite de la préparation de la structure du site et des prochaines étapes de développement.
Ce qui bloque : Aucun blocage majeur signalé.
Décisions prises : Les décisions déjà présentes dans notre vision et notre backlog sont maintenues. L’objectif est maintenant de travailler activement sur le site et de respecter les délais. L’équipe souhaite réaliser un projet ambitieux tout en veillant à ce qu’il demeure réaliste et réalisable dans le temps disponible.


**Bloc 4 — mercredi 2 septembre 2026**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•	Poursuite de l’organisation du projet et préparation du travail à réaliser.
•	Configuration des comptes Trello pour faciliter la distribution et le suivi des tâches entre les membres de l’équipe.
•	Répartition initiale des tâches afin de mieux organiser le développement et le suivi de l’avancement.
Ce qui bloque : Aucun blocage majeur signalé.
Décisions prises : Trello est retenu comme outil d’organisation et de suivi des tâches. Les membres de l’équipe peuvent maintenant suivre leur travail respectif et mieux coordonner les prochaines étapes du projet.



**Bloc 5 — vendredi 4 septembre 2026 (Point de contrôle 2)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•	Poursuite du développement et de l’organisation du projet.
•	Suivi des tâches distribuées dans Trello.
•	Vérification de l’avancement général du projet et ajustement des priorités au besoin.
Ce qui bloque : Aucun blocage majeur signalé.
Décisions prises : Maintien de l’organisation prévue et poursuite du développement afin de respecter les échéances du projet.



**Bloc 6 — mercredi 9 septembre 2026 (Remise)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•	Finalisation du travail prévu pour le Sprint 0.
•	Vérification générale du projet et préparation de la remise.
•	Révision des éléments réalisés afin de s’assurer que le travail respecte les attentes du projet.
Ce qui bloque : Aucun blocage majeur signalé.
Décisions prises : Finalisation du Sprint 0 et remise du travail dans les délais prévus.


**JOURNAL DE BORD — SPRINT 2**

**Bloc 1 — mercredi 7 octobre 2026 (8 h - 11 h)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•   Cadrage du sprint 2 et vérification des tickets à traiter pour la bêta.
•   Répartition des tâches documentaires et fonctionnelles entre les membres.
•   Vérification du backlog et de la cohérence avec le journal et les tickets.
•   Massyle a fusionné le nettoyage du dépôt (PR #44 à #47 : routeur `dossier.js` jamais branché, `yamljs`, dossier `idée/`, dossier des photos de profil) et les écrans manquants : Alertes, Communiqués, Annuaire, Statistiques, Utilisateurs et 404 (PR #48), messagerie privée et carte des signalements (PR #49).
Ce qui bloque :
•   La documentation et les tickets ont été tenus à jour avec un léger retard après le sprint 1.
Décisions prises :
•   Le sprint 2 est organisé en travaux de validation fonctionnelle, documentation et préparation de revue.
•   Les entrées du journal sont complétées à la fin de chaque bloc pour éviter les écritures après coup.
•   Chaque membre est responsable d'au moins un récit ou d'un lot de validation, avec une attente de revue avant toute fusion.

**Bloc 2 — vendredi 9 octobre 2026 (15 h - 18 h)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•   Vérification des tâches de documentation (README, équipe, risques, journal) et préparation du nettoyage des dossiers de support.
•   Analyse des tickets de validation du sprint 2 et préparation des critères à couvrir lors des tests navigateur.
•   Revue de la cohérence des tickets et de la documentation de la bêta.
Ce qui bloque :
•   Certaines tâches de validation demeurent à couvrir dans des scénarios de bout en bout et nécessitent plusieurs navigateurs.
Décisions prises :
•   Les entrées de ce bloc sont rédigées après coup, conformément au point de contrôle du sprint 2, pour documenter précisément le travail effectué et les décisions prises.
•   La revue des PR et la préparation de la démonstration sont intégrées comme livrables du sprint 2, avec l'objectif de couvrir au moins deux rôles et une action refusée.
•   Le dossier `docs/retrospectives/plan-equipe/` est retiré car il correspond au plan du sprint 1 et ne doit plus être conservé dans la documentation de la bêta.


**Bloc 3 — mercredi 21 octobre 2026 (Point de contrôle 1)**
Présences : Massyle, Eric, Chrysler, Michael
Tickets suivis : #10, #12, #16, #53, #54, #55, #62, #63, #64, #65, #66
Ce qui a avancé :
•   Massyle : les tickets #50 et #53 à #66 avaient été livrés les 15 et 16 octobre (PR #51 à #72 : connexion GitHub, annuaire, messagerie et groupes, accents, notifications, carte), avec la vérification de bout en bout et l'audit du 15 octobre (#67, 61 tickets #73 à #133). Aucun commit de Massyle n'a été fait pendant ce bloc.
•   Eric a repris la révocation des sessions lors de la désactivation d'un compte (ticket #16).
•   Chrysler a travaillé sur la validation des alertes et des dossiers liés (ticket #12) ainsi que sur la création de comptes (ticket #10).
•   Michael a vérifié la cohérence des parcours du sprint et préparé les corrections de l'interface et du temps réel.
Ce qui bloque :
•   Les intégrations nécessitent une nouvelle vérification après les fusions et plusieurs scénarios navigateur restent à couvrir.
Décisions prises :
•   Les corrections de sécurité et de validation sont prioritaires avant la revue.
•   Les fonctionnalités d'interface sont livrées par petites PR liées à leurs tickets, puis vérifiées sur les rôles agent et superviseur.


**Bloc 4 — vendredi 23 octobre 2026**
Présences : Massyle, Eric, Chrysler, Michael
Tickets suivis : #10, #12, #16, #62, #64, #65, #66
Ce qui a avancé :
•   Les correctifs de pagination, de validation des identifiants, des champs du registre et des erreurs exposées ont été intégrés.
•   Eric a terminé le partage PostgreSQL des révocations de compte du ticket #16.
•   Chrysler a finalisé les validations des alertes et des dossiers liés du ticket #12 et les contrôles de création de compte du ticket #10.
•   Massyle : aucun commit pendant ce bloc d'après l'historique GitHub. L'intégration des services de comptes et d'alertes de Chrysler a été faite plus tard, le 29 octobre (PR #139).
•   Michael a recensé les régressions restantes et préparé le lot de corrections de la PR #136.
Ce qui bloque :
•   Les corrections de sécurité, de validation et de pagination doivent encore être rejouées ensemble sur une installation propre.
Décisions prises :
•   Les contrôles d'entrée restent obligatoires côté API, avec des limites de pagination explicites et des messages d'erreur sans détail interne.
•   La revue finale se fera sur `main` après intégration des correctifs, sans contourner la CI.


**Bloc 5 — mercredi 28 octobre 2026 (Point de contrôle 2)**
Présences : Massyle, Eric, Chrysler, Michael
Tickets suivis : #11, #12, #16, #53, #54, #55, #62, #63, #64, #65, #66
Ce qui a avancé :
•   Les fonctionnalités de la bêta ont été regroupées pour la démonstration : notifications, temps réel, carte, messagerie, annuaire et pages de gestion.
•   Michael a corrigé les parcours temps réel et carte, le rafraîchissement du tableau de bord, les notifications, les profils et les accès de l'interface (PR #136).
•   Les tickets #12 et #16 ont été vérifiés avec leurs corrections d'API et de révocation de session.
•   La documentation de remise et les risques ont été révisés avant la dernière revue.
•   Massyle a publié le frontend sur GitHub Pages (PR #134), puis l'a redirigé vers l'application en ligne (PR #135); il a déployé l'application sur une machine virtuelle Azure, en HTTPS, mise à jour automatiquement depuis les images de `main`.
Ce qui bloque :
•   La PR #136 doit encore passer la revue et la CI; le récit #11 doit être relié explicitement à la PR qui le livre.
Décisions prises :
•   La PR #136 est le lot de correction final du sprint et doit être testée par démarrage Docker, tests automatisés et vérification navigateur.
•   Le récit #11 est considéré livré seulement après fusion de cette PR et ajout d'une trace dans son ticket.


**Bloc 6 — vendredi 30 octobre 2026 (Rétrospective et remise)**
Présences : Massyle, Eric, Chrysler, Michael
Tickets suivis : #11, #12, #16 et les tickets de la bêta #53 à #66
Ce qui a avancé :
•   La PR [#136](https://github.com/dr-arobase/projet-DA_3/pull/136) a été revue et fusionnée dans `main`.
•   Les corrections du temps réel et de la carte, les parcours d'alertes, les profils, les pages de gestion et la documentation ont été remis.
•   Le récit #11 a été fermé après vérification de la mise à jour temps réel du tableau de bord.
•   L'équipe a préparé la remise et la rétrospective, avec un suivi des correctifs de sécurité de la PR #137.
•   Massyle, le 29 octobre : intégration du travail de Chrysler (PR #139 : validations, permissions, services), clé JWT réelle retirée des `.env.example`, puis messagerie : non-lus sur le menu (PR #142), modifier pendant 15 minutes et supprimer (PR #145), fichiers, images, GIF et messages vocaux (PR #146), appels audio et vidéo (PR #147), nouvel affichage du fil et émojis (PR #148, #149, #152).
•   Massyle, le 30 octobre : boutons d'appel (PR #153), fondations de la direction de design E (PR #155), puis réactions emoji, appels sur téléphone et vers un agent hors ligne, page Utilisateurs avec recherche et pagination, nouvelle page de connexion (PR #158). Il a aussi approuvé la PR #156 de Michael.
Ce qui bloque :
•   La PR #137 de sécurité reste à finaliser et à faire passer dans la CI avant sa remise définitive.
•   Aucune des PR de Massyle du sprint 2 n'a été revue par un coéquipier, et l'étiquette `beta-v1` n'a pas été posée à l'échéance du 29 octobre.
Décisions prises :
•   La version remise est celle de `main` après fusion de la PR #136; toute correction supplémentaire passe par une PR dédiée.
•   La rétrospective retient comme actions l'écriture du journal au fil des blocs, la traçabilité systématique des tickets et une vérification navigateur avant chaque fusion.

---

**JOURNAL DE BORD — SPRINT 1**

**Bloc 1 — mercredi 16 septembre 2026 (8 h - 11 h)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•   Lancement officiel du Sprint 1 et cadrage des exigences pour la version Alpha.
•   Organisation des rôles et revue du backlog d'équipe.
•   Réflexion sur la structure initiale du projet et les priorités de développement.
Ce qui bloque : Aucun blocage majeur.
Décisions prises : Lancer le développement backend et la configuration de l'environnement dès le bloc suivant.


**Bloc 2 — vendredi 18 septembre 2026 (15 h - 18 h)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•   Ajout du schéma PostgreSQL initial et du plan de rétrospective d'équipe (`dr-arobase`).
•   Mise en place de la documentation et création de la structure de base du backend (`MichaelLaurore`).
•   Configuration initiale des fichiers `Dockerfile` et `docker-compose.yml`.
Ce qui bloque : Nécessité d'aligner les routes d'authentification et la structure des criminels.
Décisions prises : Valider le schéma de base de données avant d'avancer sur les tests d'intégration.


**Bloc 3 — mercredi 23 septembre 2026 (8 h - 11 h)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•   Mise en place de la chaîne CI avec GitHub Actions et tests continus (`Lenrics-01`).
•   Organisation de la structure backend et ajout des spécifications OpenAPI / Swagger (`dr-arobase`).
•   Développement initial des routes `dossier.js`, `auth.js` et `criminal.js` (`MichaelLaurore`).
•   Ajout du fichier `.gitignore` pour exclure les dépendances `node_modules` et fichiers de configuration locaux.
Ce qui bloque : Ajustements requis dans la CI (`ci.yml`) pour stabiliser l'exécution automatisée des tests.
Décisions prises : Poursuivre le développement des contrôleurs backend et valider la CI à chaque push.


**Bloc 4 — vendredi 25 septembre 2026 (15 h - 18 h)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•   Configuration complète du serveur Node/Express (`app.js`, `server.js`, connexions DB et scripts npm).
•   Intégration de Swagger pour la documentation interactive de l'API.
•   Ajout des premiers tests d'intégration backend avec Jest et Supertest (`dr-arobase`).
•   Ajustements sur les endpoints de gestion des dossiers (`MichaelLaurore`).
Ce qui bloque : Résolution de conflits mineurs lors du déplacement du dossier `docs/` et dans le `README.md`.
Décisions prises : Finaliser les routes d'authentification et de gestion des criminels pour le début de la semaine suivante.


**Bloc 5 — mercredi 30 septembre 2026 (8 h - 11 h)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•   Finalisation de l'authentification par session/cookie, gestion du temps réel via Socket.IO, rôles, utilisateurs, signalements et journaux d'audit (`nleukeu76`, `dr-arobase`).
•   Création du frontend React (page de connexion, tableau de bord, suivi en temps réel).
•   Ajout d'une suite complète de tests backend (Socket.IO, routes REST).
•   Conteneurisation complète de la stack avec `docker compose up` et verrouillage de la CI pour les déploiements.
Ce qui bloque : Retard accumulé dans la tenue au fil de l'eau du journal et l'attribution des tickets GitHub.
Décisions prises : Consacrer la fin de semaine à la création des pages frontend du registre et à la régularisation de la documentation.


**Bloc 6 — vendredi 2 octobre 2026 (15 h - 18 h — Remise)**
Présences : Massyle, Eric, Chrysler, Michael
Ce qui a avancé :
•   Création et intégration complète des pages frontend du registre : liste, fiche détaillée, ajout, changement de statut et retrait (`dr-arobase`, PR #35, tickets #4 à #9).
•   Mise en place de la recherche par nom, de l'affichage clair des éléments simulés et de la documentation du Sprint 1.
•   Ajout d'un compte de démo rapide de l'équipe (matricule 1, mot de passe 2) dans `seed.sql` (`dr-arobase`, PR #36, revue par `Lenrics-01`).
•   Revue finale des Pull Requests (#35, #36), fusion sur `main` et rédaction rétrospective du journal de bord.
Ce qui bloque : La saisie du journal n'ayant pas été faite au jour le jour lors des premiers blocs, les dates ont été régularisées de manière transparente et honnête.
Décisions prises : Apposer le tag `alpha-v1` sur le dernier commit validé par la CI et remettre la version alpha.


**Note — mardi 6 octobre 2026 (soir, avant la remise)**
Fusion de la PR #38 (bilan du sprint, contributions et risques) **sans approbation d'un coéquipier** : aucun coéquipier n'était disponible pour la revoir avant l'échéance de minuit. La protection de `main` a été désactivée le temps de cette fusion seulement, puis réactivée aussitôt. C'est l'exception prévue par nos règles (« sauf urgence documentée dans le journal »); la PR reste ouverte aux commentaires de l'équipe après coup.
Même chose pour la PR #41 (modèles d'issues et de PR, `CONTRIBUTING.md`, `.editorconfig`, ticket #24), reprise de la PR #34 sans ses suppressions devenues obsolètes : fusionnée sans revue pour la même raison, protection réactivée aussitôt.

**Bloc de finition — lundi 2 novembre 2026**
Présence : Michael
Ce qui a avancé :
•   Correction du comportement client des réponses 403 : seules les sessions absentes, invalides ou expirées renvoient à la connexion.
•   Ajout des états de chargement et d'erreur de la messagerie et de la recherche de dossiers au fil de la frappe.
•   Préparation des scénarios E2E, du script de démonstration et de la documentation du sprint 3.
Ce qui bloque :
•   La configuration TURN et la validation d'un appel sur réseau cellulaire nécessitent une infrastructure Azure et des identifiants hors dépôt.
Décisions prises :
•   Documenter explicitement les limites non vérifiables localement plutôt que de les présenter comme validées.

**Bloc de finition — mardi 3 novembre 2026**
Présence : Michael
Tickets suivis : #88, #104, #112, #114
Ce qui a avancé :
•   Le tableau de bord distingue les activités de dossiers des diffusions et affiche le dernier communiqué d'information, sans remplacer celui-ci par une alerte urgente.
•   Le compteur « Alertes du jour » utilise le total paginé de l'API avec un filtre de date, et les temps relatifs de l'activité sont recalculés toutes les 30 secondes.
•   Les libellés de rôles, de grades, les abréviations et le formatage des dates sont centralisés dans `frontend/src/agents.js` et `frontend/src/registre.js`.
•   Le README décrit la bêta, les fonctionnalités reportées et la variable obligatoire `JWT_SECRET`.
Ce qui bloque :
•   La configuration d'une approbation obligatoire sur `main` et la revue effective des anciennes PR sont des réglages et actions GitHub à effectuer par un administrateur et un coéquipier; elles ne peuvent pas être produites par une modification du dépôt.
Décisions prises :
•   Soumettre ces corrections dans une PR dédiée avec `Closes #88`, `Closes #104`, `Closes #112` et `Closes #114`, puis demander une revue concrète avant la fusion.

**Bloc des lundi 2 et mardi 3 novembre 2026 — Massyle (Product Owner)** (entrée rédigée après coup le 10 décembre, d'après l'historique GitHub)
Présence : Massyle
Tickets suivis : #172 à #194
Ce qui a avancé :
•   Vérification complète de l'application et du site en ligne : 23 tickets ouverts le 2 novembre (#172 à #194), chacun avec un responsable.
•   Création du site de l'équipe, le plan du sprint 3 en ligne, suite de la liste de tâches partagée le 29 octobre : chaque tâche a un responsable, une gravité, une échéance, un critère « Terminé quand » et l'endroit où elle se trouve. Chacun coche ses tâches sur la page et peut y proposer des idées (boîte à idées).
•   Engagement du sprint 3 écrit le 3 novembre dans `04-sprints.md` : 26 points, un responsable par récit et un ordre d'abandon.
•   Messagerie (brouillon par conversation, recherche dans le fil), sonnerie des appels, `SECURITY.md`, code de conduite, licence et `CODEOWNERS`.
Ce qui bloque :
•   Les PR #161 à #170 attendent une revue.
Décisions prises :
•   Le plan en ligne dit à chacun quoi faire; les tickets GitHub et `main` restent la preuve du travail fait.

**Bloc de finition — mercredi 4 novembre 2026**
Présence : Michael
Tickets suivis : #120
Ce qui a avancé :
•   Analyse du parcours de reconnexion temps réel et du comportement existant du bandeau de coupure.
•   Identification des surfaces à resynchroniser après une reconnexion : alertes, conversation ouverte, contacts et groupes.
Ce qui bloque :
•   Le parcours complet sur le site en ligne et la coupure réseau réelle de 30 secondes nécessitent l'environnement déployé.
Décisions prises :
•   Conserver la récupération native de Socket.IO et compléter les données manquées par une relecture API.

**Bloc du mercredi 4 novembre 2026 — Massyle (Product Owner)** (entrée rédigée après coup le 10 décembre, d'après l'historique GitHub)
Présence : Massyle
Tickets suivis : #87, #91, #94, #97 à #101
Ce qui a avancé :
•   Plan de corrections fusionné (PR #161 à #170) : relais TURN, Swagger complet, 404 en JSON, mode SQLite retiré, file du géocodage limitée, verrouillage optimiste, journal d'audit, textes invisibles refusés.
•   PR #201 (messagerie, appels, standards du dépôt) et #203 (appels de groupe jusqu'à 6 personnes, photo de groupe et photo de dossier) fusionnées.
•   Revue des PR #195, #196 et #197 de Michael : corrections demandées.
Ce qui bloque :
•   Les 12 PR ont été fusionnées sans revue d'un coéquipier, contrairement à notre définition de « terminé ».

**Bloc du vendredi 6 novembre 2026 — Massyle (Product Owner)** (entrée rédigée après coup le 10 décembre, d'après l'historique GitHub)
Présence : Massyle
Tickets suivis : demandes du PO (devenues #202 et #219 à #223)
Ce qui a avancé :
•   Lecture du commentaire de l'enseignement sur la soumission. Trois points à améliorer : la cohérence entre le backlog et le plan des sprints, la précision du journal, les contributions individuelles.
•   Essai du site en ligne comme un vrai utilisateur; les problèmes trouvés sont ajoutés au plan de l'équipe.
•   Demandes du PO : alertes permises aux policiers, textes plus longs, archiver au lieu de supprimer, modifier et retirer une diffusion, page « Archives », page Utilisateurs.
Décisions prises :
•   Les policiers diffusent des alertes; les communiqués restent aux superviseurs et à la direction.
•   Un dossier retiré est archivé et peut être réactivé, jamais effacé.

**Lundi 9 novembre 2026 — Massyle (Product Owner)** (entrée rédigée après coup le 10 décembre, d'après l'historique GitHub)
Ce qui a avancé :
•   Création d'un deuxième site pour Chrysler, à sa demande : toutes ses tâches, ligne par ligne, pour savoir quoi faire sans chercher dans le plan commun.

**Bloc de finition — mercredi 11 novembre 2026**
Présence : Michael
Tickets suivis : #120
Ce qui a avancé :
•   Renforcement de la reconnexion temps réel : le bandeau existant reste visible pendant la coupure et les données manquées sont relues après reconnexion.
•   Les alertes manquées sont récupérées par l'API avec déduplication, et la messagerie recharge la conversation, les contacts et les groupes après une reconnexion.
•   Validation du lint et du build frontend.
Ce qui bloque :
•   Le parcours complet sur le site en ligne et la coupure réseau réelle de 30 secondes nécessitent l'environnement déployé.
Décisions prises :
•   Conserver la récupération native de Socket.IO lorsqu'elle réussit et utiliser la relecture API comme filet de sécurité lorsqu'elle échoue ou dépasse sa fenêtre de 30 secondes.

**Bloc du mercredi 11 novembre 2026 — Massyle (Product Owner)**
Présence : Massyle (À COMPLÉTER : les autres présents)
Tickets suivis : #17, #120, #193, #195, #196, #197, #202, #204, #205 à #223
Ce qui a avancé :
•   Vérification de chaque tâche du plan contre `main`, les PR et les tickets : les cases cochées sans que le travail soit dans `main` ont été décochées, celles qui étaient faites ont été cochées.
•   PR #197 de Michael (expérience mobile, signalements sur la fiche, refus 403) : les trois corrections demandées à la revue du 4 novembre sont faites, la PR est revue par Eric et fusionnée; #195 et #196, incluses dans #197, sont fermées. Vérifié sur le site en ligne : registre et annuaire en cartes à 375 px, plus de texte sous 12 px.
•   PR #204 de Michael (reconnexion temps réel, R1) fusionnée; #120 fermé.
•   Tickets : 19 créés pour les tâches importantes qui n'en avaient pas, dont les récits R2 (#205), R6 (#206) et R3 (#207); #17, #112, #114, #174, #175, #177, #186 et #193 fermés, chacun avec sa preuve. Tous les tickets ouverts sont dans le Project avec un responsable et un état.
•   Boîte à idées triée : chaque idée devient un ticket, attend « plus tard » ou est refusée avec sa raison.
Ce qui bloque :
•   Le compte 1 / 2 se connecte encore sur le site en ligne (#208) : à désactiver depuis la page Utilisateurs en ligne.
•   Aucune sauvegarde de la base Azure (#184) ni relais TURN configuré (#188) : il faut une session sur le serveur.
•   Le journal n'avait pas d'entrée d'Eric, de Chrysler ni de Massyle depuis le 30 octobre.
Décisions prises :
•   Une tâche n'est cochée que si son critère est vrai dans `main` : le travail dans une PR non fusionnée ne compte pas encore. Raison : c'est ce que l'enseignant regarde à l'étiquette.
•   Chrysler commence par R2 et R6, qui ne se coupent jamais; les demandes du PO passent après les récits engagés (ordre écrit dans `04-sprints.md`).
•   Chacun écrit son entrée de journal à la fin de chaque bloc, le jour même; Massyle vérifie chaque vendredi.

**Bloc du vendredi 13 novembre 2026 (point de contrôle) — Chrysler**
Présence : Chrysler 
Tickets suivis : #84, #98, #187, #202, C35, C36, C39
Ce qui a avancé :
•   #187 et FC2 (PR #230) : un `PUT` sur un dossier ne modifie plus que les champs envoyés (avant, un corps partiel effaçait la description et les crimes); formulaire « Modifier le dossier » pour le superviseur et la direction, avec gestion du conflit 409 (état actuel affiché, brouillon gardé). Testé à deux navigateurs; 4 tests de routes, 1 test sur PostgreSQL, 5 tests d'interface.
•   #202 (PR #228) : un policier peut diffuser une alerte; le communiqué reste réservé au superviseur et à la direction (403). Les alertes faites seulement de caractères invisibles sont refusées.
•   PR #229 : le journal `TOTP_RESET` est maintenant attendu (`await`) avant la réponse; le test d'intégration de la double authentification échouait sur ma machine.
•   C36 : section « Point de concurrence » dans `03-conception.md` (PR ouverte). C35 et C28 : ma ligne du sprint 3 et correction de celle du sprint 2 dans `05-equipe.md` (PR ouverte). C39 : explication écrite du registre et du verrouillage optimiste dans un ticket, à faire relire par Massyle.
Ce qui bloque :
•   Sur ma machine, le vérificateur avant push dépasse les délais des tests du frontend quand Docker tourne : contourné en arrêtant l'application et en lançant Vitest un fichier à la fois.
Décisions prises et écarts :
•   J'ai fusionné moi-même mes PR #228, #229 et #230 sans relecture préalable, ce qui est contraire à nos règles. J'ai demandé une relecture après coup; à partir de maintenant, j'attends l'approbation et je laisse le relecteur fusionner.
•   La limite de 2 000 caractères (C41) est abandonnée : elle est remplacée par la décision du PO « sans limite » (#219, PR #226); ma PR correspondante est fermée.
•   Je n'ai pas écrit d'entrée les 10 et 12 novembre. Travail de ces jours : revues des PR #170, #168, #169 et #163 à #167 (10 nov.); `criminal_id` non numérique → 400 sur les signalements, pour #84 (10 nov., PR en revue); réalignement de mon `main` local après la réécriture de l'historique sur GitHub (10 nov.); #202 (12 nov.).
•   Prochaine priorité, selon l'ordre du PO du 11 novembre : les récits R2 (#205, deux écritures simultanées) et R6 (#206, présence fiable).


**Bloc du samedi 14 novembre 2026 — Chrysler**
Présence : Chrysler
Tickets suivis : #84, #205, #206, #220
Ce qui a avancé :
•   #205 (R2, PR #235 fusionnée) : test d'intégration sur PostgreSQL de deux écritures simultanées sur le même dossier : une seule réussit (200), l'autre reçoit 409 avec l'état du gagnant; dix requêtes en même temps donnent un succès et neuf conflits; le perdant qui réessaie avec la version reçue réussit. La section « Point de concurrence » de `03-conception.md` pointe vers ce test (PR #232).
•   #206 (R6, PR ouverte) : un agent compte pour une seule présence, quel que soit son nombre d'onglets; fermer un onglet parmi plusieurs ne le retire pas, fermer le dernier le retire tout de suite. Si la connexion tombe sans fermeture (navigateur planté, réseau perdu), il disparaît en 20 s au plus (ping 10 s + attente 5 s, au lieu de 45 s avec les réglages par défaut de Socket.IO). 5 nouveaux tests de sockets.
•   #84, partie 2 (PR ouverte) : les filtres de `GET /api/alerts` mal formés (`severity` inconnue ou répétée, `since` qui n'est pas une date ou une date impossible) donnent 400 au lieu de 500. 15 nouveaux tests.
•   #220, demande du PO C42 (PR ouverte) : l'auteur d'une alerte ou d'un communiqué, ou la direction, peut la modifier (mention « modifié le … par … ») et la retirer. Retirer = archiver : la diffusion quitte les listes, passe dans « Retirées » et peut être remise. Tout se voit en direct chez les autres agents et chaque action est inscrite au journal d'audit. Tests des refus (403, 404, 409), test sur PostgreSQL et tests d'interface.
Ce qui bloque :
•   Le vérificateur avant push échoue encore sur ma machine (délais des tests du frontend, `connexion.test.jsx`) quand Docker tourne : contourné en arrêtant `api` et `client` avant le push.
•   La page « Archives » commune (#222) n'existe pas encore : en attendant, les diffusions retirées se consultent et se remettent depuis le bouton « Retirées » des pages Alertes et Communiqués. Eric peut utiliser `GET /api/alerts?archived=true` pour sa page.
Décisions prises :
•   Les PR de #84 partie 2 et de #220 touchent les mêmes fichiers d'alertes : la branche de #220 part de celle de #84, qui doit être fusionnée d'abord.
•   J'attends l'approbation d'un coéquipier et je laisse le relecteur fusionner chacune de ces PR.
•   Prochaine priorité : C37 (retirer le code mort du backend).
**Bloc du mercredi 18 novembre 2026 — Chrysler**
Présence : Chrysler
Tickets suivis : #94, #84, C37, C38, FC4, FC5
Ce qui a avancé :
•   Fusionnées depuis le 14 novembre, après relecture : #236 (présence fiable, R6), #237 (#84 partie 2, filtres d'alertes), #238 (#220, modifier et retirer une diffusion), #239 (journal du 14).
•   C37 (PR #240) : code mort retiré du backend (`isAccountActive`, `estActive`, calculs en commentaire, `scripts/test-socket.js`), avec la liste avant/après dans la PR. Aucun changement de comportement.
•   C38 (PR #241, #94) : validation des champs qui restaient sur les routes qui écrivent. Noms faits de caractères invisibles refusés (dossiers, comptes); description et crimes limités à 10 000 caractères; `criminal_id` non numérique → 400 au lieu de 500 sur les signalements (partie 1 de #84, jamais fusionnée avant); mot de passe qui n'est pas du texte → 400 au lieu de 500, et 72 octets au plus (limite de bcrypt). Un test de refus par champ.
•   FC4 (PR #242) : chaque événement reçu par Socket.IO est vérifié avant usage (`sockets/valider.js`); les identifiants acceptaient `true`, `[2]` ou `"0x10"`. Au plus 3 appels qui sonnent en même temps. Un test par événement.
•   FC5 (PR #243) : inventaire `docs/inventaire-tests.md` (récit → test, permission → test de refus). Trous comblés : tests d'interface des statistiques (#20) et de la reconnexion du temps réel (R1); 10 routes ajoutées au test des permissions.
Ce qui bloque :
•   R5 (#181, test à deux navigateurs dans la CI) n'est pas encore dans `main` : c'est le seul récit sans test automatisé dans l'inventaire.
Décisions prises :
•   Limite de 10 000 caractères pour la description et les crimes d'un dossier : à valider par Massyle (PO).
•   À partir d'aujourd'hui, Claude (assistant IA) écrit le code et ouvre les PR avec moi; chaque commit porte la mention `Co-Authored-By: Claude`. Je relis et teste chaque PR, et un coéquipier l'approuve avant la fusion.
•   Prochaine priorité : C40 (ma partie de la présentation : le registre et la concurrence, avec la démonstration à deux navigateurs).


**Bloc du vendredi 20 novembre 2026 — Massyle (Product Owner)**
Présence : Massyle (À COMPLÉTER : les autres présents)
Tickets suivis : #207 (R3), #180, #184, #185, #104, #194, #208, #209
Ce qui a avancé :
•   Vérification de tout le plan contre `main` (2c7da6f) : lint sans erreur, 907 tests du backend et 35 du frontend réussis, build réussi; le site en ligne roule la même version. Les tâches de Chrysler fusionnées aujourd'hui (#240 à #244) sont vérifiées une à une dans le code : C37, C38, FC4, C54 et C77 terminées; C64 en partie (la date de naissance future est refusée, mais aucun test ne le vérifie).
•   R3 : HSTS ajouté dans nginx, avec un test (#180); sauvegarde quotidienne de la base et des photos et vérification de la restauration, essayées sur une pile d'essai (#184); journaux des conteneurs limités; surveillance du site toutes les 5 minutes qui ouvre un ticket s'il tombe; `deploy/EXPLOITATION.md` donne les commandes à lancer sur Azure.
•   README final (#104) : adresse du site en ligne et section « Ce qui est simulé ».
•   Avancement du sprint mis à jour dans `04-sprints.md` : 10 points restants (R3 et R5).
•   Préparation de la fin : déroulé de la présentation orale (`docs/presentation-orale.md`) et explication du déploiement et de la CI pour l'entretien (`docs/deploiement-et-ci.md`).
Ce qui bloque :
•   Sur la machine Azure, rien n'est encore appliqué : Swagger répond encore (#194), le compte 1 / 2 se connecte (#208), les données d'essai sont encore là (#209). Les commandes sont prêtes dans `deploy/EXPLOITATION.md`.
•   Aucun commit d'Eric ni de Michael depuis le 11 novembre.
Décisions prises :
•   R1 est compté terminé : son test automatisé est dans `main` (PR #243).
•   Si R5 (#181) n'est pas dans `main` au gel du vendredi 27 novembre, il est coupé selon l'ordre d'abandon.
•   Prochaine priorité : appliquer `deploy/EXPLOITATION.md` sur Azure, puis l'essai d'un appel en 4G avec le relais TURN (#188).

**Bloc du mercredi 25 novembre 2026 — Massyle (Product Owner)** (entrée rédigée après coup le 10 décembre, d'après l'historique GitHub)
Présence : Massyle
Tickets suivis : #188, #207
Ce qui a avancé :
•   PR #248 fusionnée : appels sur les réseaux lents ou différents (relais hébergé possible, nouvel essai du chemin réseau), carte grise après la connexion corrigée, corrections visuelles vues sur le site en ligne.
•   PR #249 fusionnée : page de connexion, faux « 0 » de l'accueil pendant le chargement, « Appeler » depuis l'annuaire, ma partie de la rétrospective du sprint 3.
Ce qui bloque :
•   Aucun relais TURN configuré sur Azure (#188) : un appel entre la 4G et un Wi-Fi ne passe pas.
Décisions prises :
•   Le mode sombre est reporté : c'est une nouvelle fonction, et le gel est le 27 novembre.

**Bloc du vendredi 27 novembre 2026 (gel des fonctionnalités) — Massyle (Product Owner)** (entrée rédigée après coup le 10 décembre, d'après l'historique GitHub)
Présence : Massyle
Tickets suivis : #221, #181
Ce qui a avancé :
•   Essai du site en ligne avec plusieurs comptes; bogues corrigés (adresse de dossier invalide, message d'erreur de date, initiales de l'avatar, bandeau « Urgent » trop vieux).
•   Archivage des dossiers (#221), repris à la place d'Eric : un dossier retiré quitte le registre, la carte et les statistiques, et un superviseur peut le réactiver.
•   Statistiques calculées en SQL, par période.
•   Vérification du plan de l'équipe : avancement de chacun comparé à `main`.
Ce qui bloque :
•   R5 (#181, test à deux navigateurs) n'est pas dans `main` au gel.
Décisions prises :
•   R5 est coupé de l'engagement, selon la règle écrite le 20 novembre.

**Mercredi 2 et jeudi 3 décembre 2026 (remise) — Massyle (Product Owner)** (entrée rédigée après coup le 10 décembre, d'après l'historique GitHub)
Présence : Massyle
Tickets suivis : #194, #207, #221
Ce qui a avancé :
•   PR #250 fusionnée le 2 décembre, CI verte, en ligne : archivage, page Statistiques refaite, mot de passe oublié (mot de passe temporaire donné par un superviseur), fenêtres de confirmation, numéros de dossier à plusieurs chiffres.
•   La CI avait d'abord échoué à cause de failles publiées après le 25 novembre dans des dépendances; elles sont mises à jour. 941 tests du backend et 81 du frontend réussis.
•   3 décembre : correctif pour fermer Swagger d'office en production (#194), prêt sur une branche mais pas encore fusionné. Préparation de la présentation orale.
Ce qui bloque :
•   Réglages Azure non faits : Swagger encore ouvert, données de démonstration non chargées.
•   L'étiquette `finale-v1` n'a pas été posée à l'échéance du 3 décembre.
Écarts :
•   Des nouveautés (page Statistiques, mot de passe oublié) ont été ajoutées après le gel du 27 novembre.
•   La PR #250 a été fusionnée sans revue d'un coéquipier.

**Bloc de reprise — dimanche 6 décembre 2026**
Présence : Eric (reprise technique sur la branche `feature/merge-main-reprise-taches`)
Tickets suivis : documentation sécurité, permissions et exploitation
Ce qui a avancé :
• La branche a intégré le `main` actuel, puis les protections de session, de connexion et des événements d'appel ont été vérifiées.
• La documentation du cookie de session, du CSRF, de la révocation par `session_version`, du RBAC et des contrôles Socket.IO a été centralisée.
• Une matrice route/événement → rôle → point de contrôle a été ajoutée à `docs/03-conception.md`.
• La procédure de rotation de `JWT_SECRET` a été ajoutée dans `docs/rotation-jwt-secret.md`.
Vérifications : suites backend (897 réussis, 60 ignorés), frontend (81 réussis), lint backend/frontend et build frontend validés avant ce bloc.
Décision : aucune clé réelle ni donnée de production n'est écrite dans le dépôt; les opérations Azure restent à exécuter par un opérateur autorisé.

**Bloc de reprise des tests — lundi 7 décembre 2026**
Présence : Eric (Lenrics-01)
Contributions :
• Reprise de la branche après intégration de `main` et vérification des contrôles de sécurité.
• Ajout et validation des scénarios Playwright E45 à E50 : temps réel, conflit de modification, messagerie, permissions, session et affichage mobile.
• Ajout des tests CSRF E52 et du contrôle de limite de connexion derrière nginx E54.
• Ajout de la révocation des sessions Socket.IO E56 et des tests d’isolation des conversations E58.
• Vérification des suites backend concernées et correction des écarts détectés pendant la reprise.
Ce qui reste : la revue par un coéquipier et la fusion dans `main` doivent encore être faites par l’équipe.
Décisions : conserver une PR unique de reprise pour faciliter la revue des tests et de la documentation.

**Bloc de finition — mercredi 9 décembre 2026**
Présence : Eric (Lenrics-01)
Contributions :
• E59 : tests contre la traversée de chemin dans les noms de pièces jointes et contre les types MIME falsifiés.
• E62 : vérification des règles de mot de passe : moins de 8 caractères, matricule comme mot de passe et dépassement de 72 octets.
• E73 : ajout du workflow de vérification post-déploiement pour le frontend, la connexion, `/api/auth/me` et Socket.IO.
• E74 : ajout du script de charge ouvrant 20 connexions Socket.IO, diffusant une alerte et mesurant les erreurs ainsi que la mémoire RSS.
• Mise à jour de la documentation d’exploitation et du suivi des tâches.
Ce qui reste : le workflow post-déploiement nécessite les secrets `POST_DEPLOY_BADGE` et `POST_DEPLOY_PASSWORD`; le test de charge doit être exécuté sur un environnement autorisé. Les contributions documentaires restantes seront traitées dans une prochaine PR.
Décisions : ne pas présenter les vérifications de production comme exécutées tant que les accès et les secrets n’ont pas été fournis.

**Jeudi 10 décembre 2026 — Massyle (Product Owner)**
Tickets suivis : #207, #198, #181, PR #252
Ce qui a avancé :
•   Bilan du sprint 3, avancement, backlog, contributions de l'équipe, rétrospective et inventaire des tests mis à jour. Les entrées manquantes de Massyle depuis le 2 novembre sont ajoutées et marquées « après coup ».
•   Vérification des 13 récits `Must` du backlog : tous terminés, ticket fermé et test automatisé dans `main`.
•   Correction de l'entrée du 20 novembre : Eric avait un commit du 12 novembre et un du 18 novembre sur sa branche; ils n'étaient pas dans `main`.
•   PR #252 d'Eric (elle remplace la #251) relue, corrigée puis fusionnée, CI et CodeQL verts : Playwright à deux navigateurs, sécurité des sessions, page « Archives ». Corrigé pendant la revue : un appel décroché était coupé de la signalisation au bout de 35 s et noté « Appel manqué », le correctif de la carte avait disparu, les tests Playwright ne passaient pas, les codes 2FA incorrects ne comptaient plus par adresse IP. 983 tests du backend, 88 du frontend et 7 scénarios Playwright réussis.
Ce qui bloque :
•   Swagger se ferme d'office en production avec la PR #252 (#194); le 7 décembre, le site ne contenait que 2 dossiers (#209).
Décisions prises :
•   `finale-v1` sera posée seulement après l'accord de Massyle, sur un `main` dont la CI est verte. La date réelle restera visible.
