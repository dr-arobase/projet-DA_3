import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Import des routes
import authRoutes from './routes/auth.routes.js';
import criminalsRoutes from './routes/criminals.routes.js';
import usersRoutes from './routes/users.routes.js';
import sightingsRoutes from './routes/sightings.routes.js';
import alertsRoutes from './routes/alerts.routes.js';
import auditLogsRoutes from './routes/auditLogs.routes.js';
import messagesRoutes from './routes/messages.routes.js';
import geocodeRoutes from './routes/geocode.routes.js';
import turnRoutes from './routes/turn.routes.js';

// Import des middlewares globaux
import { errorHandler } from './middleware/error.middleware.js';
import { verifyToken } from './middleware/auth.middleware.js';
import { verifyCsrf } from './middleware/csrf.middleware.js';
import { AVATARS_DIR, AVATARS_URL, PHOTOS_DIR, PHOTOS_URL } from './middleware/upload.middleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Chargement de la documentation OpenAPI / Swagger depuis swagger.json
const swaggerDocument = JSON.parse(fs.readFileSync(path.join(__dirname, 'swagger.json'), 'utf8'));

const app = express();

// L'API n'est accessible qu'à travers nginx, qui transmet l'adresse du client.
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false,
  hsts: false,
  // nginx est l'unique propriétaire de ces en-têtes; évite les doublons en amont.
  frameguard: false,
  noSniff: false,
}));

// Middlewares de parsing
// Jusqu'à 1 Mo : une alerte ou un communiqué n'a pas de limite de caractères (au-delà : 413)
app.use(express.json({ limit: '1mb' }));
app.use(verifyCsrf);

<<<<<<< HEAD
// Swagger reste disponible localement, mais ne révèle pas la carte d'API en production.
if (process.env.NODE_ENV !== 'production') {
=======
// Serveur Swagger UI. En production, API_DOCS=false le retire (#194) : la liste des routes
// n'a pas à être publique. En local et dans les tests, il reste ouvert pour le développement.
const docsActives = process.env.API_DOCS !== 'false';
if (docsActives) {
>>>>>>> main
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

// Enregistrement des routes de l'API
app.use('/api/auth', authRoutes);
app.use('/api/criminals', criminalsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/sightings', sightingsRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/audit-logs', auditLogsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/geocode', geocodeRoutes);
app.use('/api/turn', turnRoutes);

// Fichiers envoyés (photos de profil) : réservés aux agents connectés.
// Le navigateur envoie le cookie de session tout seul pour les <img> de même origine.
// Seules les photos de profil sont servies telles quelles ; les pièces jointes de la messagerie
// (uploads/messages) passent par GET /api/messages/:id/attachment, qui vérifie la conversation
app.use(AVATARS_URL, verifyToken, express.static(AVATARS_DIR, { fallthrough: false }));
// Photos des dossiers : réservées aux agents connectés, comme les photos de profil
app.use(PHOTOS_URL, verifyToken, express.static(PHOTOS_DIR, { fallthrough: false }));

// Route d'accueil / de test
app.get('/', (req, res) => {
  res.json({
    message: 'API CrimeTracker opérationnelle',
    ...(docsActives ? { documentation: '/api-docs' } : {}),
  });
});

// Route inconnue (#97) : une réponse JSON en français, comme le reste de l'API,
// au lieu de la page HTML « Cannot GET » d'Express (qui révèle aussi le framework)
app.use((req, res) => {
  res.status(404).json({ message: 'Route introuvable' });
});

// Middleware global de gestion des erreurs
app.use(errorHandler);

export default app;
