# Rotation de `JWT_SECRET` en production

Cette opération invalide toutes les sessions existantes. Elle se fait pendant une fenêtre annoncée, avec un secret généré aléatoirement et jamais copié dans Git, les logs ou le chat.

1. Prévenir les utilisateurs et vérifier que la version déployée lit `JWT_SECRET` depuis `.env`.
2. Faire une sauvegarde et conserver l’ancienne valeur dans un coffre-fort, sans l’afficher dans le terminal.
3. Générer une nouvelle valeur hors du dépôt : `openssl rand -hex 32`.
4. Remplacer `JWT_SECRET` dans `.env`, limiter les permissions du fichier, puis recréer uniquement l’API :

   ```sh
   docker compose up -d --no-deps --force-recreate api
   ```

5. Vérifier `docker compose ps`, les logs sans secret, puis `GET /api/auth/me` : les anciennes sessions doivent recevoir `401`.
6. Tester une nouvelle connexion et un appel Socket.IO.
7. Si le service ne redémarre pas, remettre l’ancienne valeur, recréer l’API et investiguer avant une nouvelle tentative.

Cette rotation ne remplace pas `TOTP_KEY`. Modifier cette seconde clé rend les secrets 2FA existants illisibles et exige leur réinitialisation. La procédure générale de déploiement et de retour arrière est dans [`docs/deploiement-et-ci.md`](deploiement-et-ci.md) et [`deploy/EXPLOITATION.md`](../deploy/EXPLOITATION.md).
