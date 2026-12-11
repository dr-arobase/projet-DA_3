# Rétrospective du sprint 3

## Date

Mercredi 25 novembre 2026, deux jours avant le gel des fonctionnalités (vendredi 27 novembre). La remise de `finale-v1` était le jeudi 3 décembre, 23 h 59. Complétée le 10 décembre avec la fin du sprint.

## Participants

- Massyle (Product Owner)
- Eric (Scrum Master)
- Chrysler
- Michael

Chaque membre rédige sa partie à partir de son propre historique GitHub, comme au sprint 2. Celle de Massyle est ci-dessous; les autres restent à écrire par chacun.

## Bilan des actions du sprint 2

| Action promise au sprint 2 | Résultat au sprint 3 |
|---|---|
| Une revue par PR, avec un commentaire concret | **Pas tenue.** Les 19 PR de Massyle fusionnées au sprint 3 (#161 à #170, #201, #203, #224 à #226, #245, #248 à #250) n'ont aucune revue enregistrée sur GitHub. |
| Corriger la limite de tentatives de connexion (échecs seulement, par adresse IP et matricule) | **Tenue en retard.** Tâche E2 (Eric, #89) : dans `main` le 10 décembre (PR #252). |
| Étiquette de remise posée avant l'échéance | **Pas tenue.** Au 10 décembre, `finale-v1` n'est pas posée. |
| Terminer la direction de design E sur toutes les pages | **Tenue.** Le 25 novembre, 22 pages vérifiées à 375 px sur le site en ligne : aucune ne défile sur le côté. |

## L'équipe : ce qu'il faut retenir

Constats de Massyle, d'après GitHub. Chacun peut les corriger ou les compléter dans sa partie.

### Ce qui a bien fonctionné

- Les 13 récits `Must` du backlog sont livrés et testés.
- Chrysler a livré R2 et R6, deux exigences de la version finale, avec leurs tests, et a tenu son journal.
- Michael a livré la reconnexion en temps réel (R1) et l'affichage sur téléphone.
- Eric a revu 9 PR et a repris en décembre les tests à deux navigateurs et la sécurité, fusionnés le 10 décembre (PR #252).
- La revue de cette PR a servi : elle a trouvé deux bogues visibles (appels coupés après 35 s, carte) avant la mise en ligne.

### Ce qui est à améliorer

| Constat | Ce qu'on ferait autrement |
|---|---|
| **Travail inégal** : 19 PR fusionnées pour Massyle, 16 pour Chrysler, 2 pour Michael, 1 pour Eric | Répartir les récits selon le temps réel de chacun, et réagir après une semaine sans travail poussé |
| **Travail intégré trop tard** : la PR d'Eric (#251, puis #252) arrive le 9 décembre, avec 92 fichiers; sa CI échouait et un correctif de `main` y avait été perdu | De petites PR chaque semaine, fusionnées avant le gel |
| **Revues manquantes** : 8 PR approuvées sur 38 (celle de la #252 a été enregistrée juste après la fusion) | Faire exiger une approbation par GitHub avant la fusion |
| **Gel non respecté** : des nouveautés ont été ajoutées le 2 décembre | Après le gel, seulement des corrections |
| **Étiquette et réglages Azure en retard** | Répéter la remise une semaine avant, avec la liste de `deploy/EXPLOITATION.md` |
| **Journal et contributions complétés après coup** | Écrire l'entrée avant de quitter le bloc |

### Le commentaire de l'enseignement du 6 novembre

| Point à améliorer | Ce qui a été fait |
|---|---|
| Cohérence entre le backlog et le plan des sprints | Les deux documents ont les mêmes récits, points et responsables depuis le 11 novembre; état final et bilan ajoutés le 10 décembre |
| Précision du journal de bord | Tickets, PR, blocages et décisions notés dans chaque entrée; les entrées tardives sont marquées |
| Contributions individuelles | Une ligne par membre, avec ses PR, et un tableau de toute l'équipe dans `05-equipe.md` |

## Partie de Massyle (Product Owner)

Établie à partir de l'historique GitHub du 3 au 25 novembre : 17 PR fusionnées, 33 commits dans `main`, 3 PR de coéquipier revues (#195, #196, #197).

### Ce qui a bien fonctionné

- L'engagement du sprint (26 points, R1 à R6) et son ordre d'abandon ont été écrits le 3 novembre, au début du sprint, et l'avancement a été noté dans `04-sprints.md` (10 points restants le 20 novembre).
- Le plan de corrections a été fusionné le 4 novembre (#161 à #170) : relais TURN, Swagger complet, 404 en JSON, SQLite retiré, verrouillage optimiste, journal d'audit, textes invisibles refusés.
- Les demandes du Product Owner sont devenues des tickets, avec leurs critères et leurs points (#202, #219 à #223).
- La double authentification par application, pour tous les comptes, a été livrée avec ses codes de secours et ses tests (#225).
- Le site en ligne est plus solide : HSTS et CSP (#224, #245), sauvegarde quotidienne avec vérification de la restauration, journaux limités, surveillance toutes les 5 minutes (#245).
- J'ai créé un site pour assigner les tâches à toute l'équipe (2 novembre), puis une page personnelle pour Chrysler (9 novembre). J'y ai mis une règle : une tâche n'est cochée que si elle est vraiment dans `main`, avec sa preuve.
- Le plan de l'équipe en ligne, vérifié contre `main` à chaque point de contrôle, a montré à chacun où il en était, avec la preuve de chaque tâche terminée.
- Un essai du site en ligne le 25 novembre a trouvé de vrais défauts (carte grise à la première visite, faux « 0 » sur l'accueil, page Utilisateurs trop haute), corrigés le jour même (#248).

### Ce qui a été difficile

- **Encore aucune revue sur mes PR.** C'est l'action numéro un du sprint 2, et je ne l'ai pas tenue : j'ai fusionné moi-même, souvent quelques minutes après l'ouverture.
- Les réglages à faire sur la machine Azure n'ont pas suivi le code : Swagger est resté ouvert en ligne jusqu'à la PR #252 (#194), les données d'essai sont encore là (#209), la mémoire est presque pleine (#185) et le relais TURN n'est pas configuré (#188). Résultat : un appel entre la 4G et un Wi-Fi ne passe pas encore.
- La connexion GitHub laisse entrer n'importe quel compte, comme l'exige l'énoncé : deux inconnus sont devenus policiers en ligne.
- Le travail de l'équipe a été inégal : au 25 novembre, `main` ne contenait aucun commit d'Eric depuis la bêta (ses commits des 12 et 18 novembre étaient restés sur sa branche), et aucun de Michael depuis le 10 novembre.
- Le site des tâches n'a pas suffi : certaines listes étaient trop longues (jusqu'à 100 tâches), et une tâche assignée n'est pas une tâche faite.
- J'ai ajouté des nouveautés après le gel et laissé passer l'échéance de `finale-v1`.
- J'ai repris l'archivage (#221), assigné à Eric, au lieu de régler le retard avec lui plus tôt.

### Ce que je veux améliorer

- Ne plus fusionner mes propres PR : attendre l'approbation d'un coéquipier, avec un commentaire.
- Faire les réglages d'Azure le jour même où le code qui en dépend est fusionné, avec la liste de `deploy/EXPLOITATION.md`.
- Donner moins de tâches à la fois, les plus importantes d'abord.
- Parler à l'équipe dès qu'un membre n'a rien poussé depuis une semaine, plutôt qu'au point de contrôle suivant.

### Actions pour la fin du sprint

| Action | Comment on saura qu'elle est faite | Au 10 décembre |
|---|---|---|
| Une approbation de coéquipier sur chaque PR d'ici la remise | Chaque PR fusionnée après le 25 novembre a au moins une revue enregistrée sur GitHub | Non : #250 fusionnée sans revue |
| Appliquer `deploy/EXPLOITATION.md` sur Azure (Swagger, données de démonstration, sauvegarde, mémoire, relais TURN) | `/api-docs/` répond 404 en ligne, un appel 4G vers Wi-Fi est noté réussi dans #188 | En partie : Swagger fermé d'office par la PR #252; le reste est à faire |
| Poser `finale-v1` avant l'échéance | `git ls-remote --tags origin` montre `finale-v1` au plus tard le 3 décembre, sur un `main` dont la CI est verte | Non : pas posée |

## Partie d'Eric (Scrum Master)

À rédiger par Eric, à partir de son historique GitHub.

## Partie de Chrysler

À rédiger par Chrysler, à partir de son historique GitHub.

## Partie de Michael

À rédiger par Michael, à partir de son historique GitHub.
