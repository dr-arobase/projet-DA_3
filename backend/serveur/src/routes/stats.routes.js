import express from 'express';
import { verifyToken } from '../middleware/auth.middleware.js';
import { lirePeriode, statistiques } from '../services/stats.service.js';

const router = express.Router();

// GET /api/stats?periode=7|30|tout (M35) : toutes les statistiques en un appel, pour tout agent connecté
router.get('/', verifyToken, async (req, res) => {
  let periode;
  try {
    periode = lirePeriode(req.query.periode);
  } catch (err) {
    return res.status(err.statusCode ?? 400).json({ message: err.message });
  }
  try {
    return res.json(await statistiques(periode));
  } catch (err) {
    console.error('Statistiques :', err.message);
    return res.status(500).json({ message: 'Erreur interne lors du calcul des statistiques' });
  }
});

export default router;
