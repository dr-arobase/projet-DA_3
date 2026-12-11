# Explication en deux minutes : connexion et permissions

Quand un agent se connecte, le serveur vérifie son matricule et son mot de passe, puis place le jeton de session dans un cookie `HttpOnly` : le JavaScript de la page ne peut pas le lire. Les changements de données depuis le navigateur sont aussi protégés contre les requêtes intersites par une vérification d'origine et un jeton CSRF. La déconnexion et le changement de mot de passe révoquent les anciennes sessions.

Une connexion absente, invalide ou expirée reçoit `401` et doit revenir à la page de connexion. Un agent authentifié qui n'a pas le rôle nécessaire reçoit `403`. Les rôles sont hiérarchisés : `policier`, puis `superviseur`, puis `direction`. La page peut masquer les boutons interdits, mais ce n'est jamais la protection : l'API vérifie les droits à chaque requête en relisant le compte actif et son rôle dans la base.

La connexion GitHub utilise aussi une vérification `state` contre la falsification de requête. Un compte GitHub créé à la première connexion reçoit le rôle policier, le moins privilégié.

Socket.IO reprend les contrôles de session et de compte actif à la connexion. Pour les appels, le serveur vérifie l'appartenance à l'appel ou au groupe avant de relayer la signalisation : un client ne peut pas choisir librement les destinataires. Les tests de routes et de sockets couvrent les refus, notamment `backend/serveur/tests/routes/permissions.routes.test.js`, `backend/serveur/tests/unit/sockets.test.js`, `backend/serveur/tests/unit/appels.test.js` et `backend/serveur/tests/unit/appels-groupe.test.js`.

**À retenir** : l'interface aide l'utilisateur, mais c'est toujours l'API ou le serveur Socket.IO qui décide si l'action est autorisée.
