import express from 'express';
import {
  getUsers, getUserById, createUser, deactivateUser, reactivateUser, promoteUser, reinitialiserDeuxFacteurs
} from '../controllers/users.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';
import { validateId } from '../middleware/validateId.middleware.js';

const router = express.Router();

// Tout identifiant de l'URL doit être un entier positif (sinon 400)
router.param('id', validateId);

// Toutes ces routes exigent un agent connecté
router.use(verifyToken);

router.get('/', requireRole('superviseur'), getUsers);
router.get('/:id', requireRole('superviseur'), getUserById);
router.post('/', requireRole('superviseur'), createUser);
router.patch('/:id/deactivate', requireRole('superviseur'), deactivateUser);
router.patch('/:id/reactivate', requireRole('superviseur'), reactivateUser);
router.patch('/:id/promote', requireRole('direction'), promoteUser);
// La direction réinitialise la double authentification d'un agent qui a perdu son téléphone
router.post('/:id/2fa/reinitialiser', requireRole('direction'), reinitialiserDeuxFacteurs);

export default router;
