// Statistiques du registre (M35) : tout est calculé en SQL, en un seul appel, pour une période choisie.
// Chaque chiffre répond à une question : capture-t-on vite ? où sont-ils vus ? qui fait quoi ?
// Les dossiers archivés (#221) ne comptent pas.
import { pool as db } from '../config/db.js';

// Les journées et les semaines suivent l'heure de Montréal (une capture à 21 h compte ce jour-là)
const FUSEAU = 'America/Toronto';

// 7 jours : un point par jour; 30 jours : par semaine; tout : par semaine, 26 semaines au plus
export const PERIODES = {
  7: { jours: 7, pas: 'day', maxPoints: 7 },
  30: { jours: 30, pas: 'week', maxPoints: 5 },
  tout: { jours: null, pas: 'week', maxPoints: 26 },
};

export function lirePeriode(valeur) {
  const cle = valeur === undefined || valeur === '' ? '30' : String(valeur);
  if (!Object.hasOwn(PERIODES, cle)) {
    const err = new Error('Période invalide : 7, 30 ou tout');
    err.statusCode = 400;
    throw err;
  }
  return cle;
}

// Moment de la capture d'un dossier capturé : le dernier passage à « Capturé » au journal d'audit;
// à défaut (données de démonstration chargées sans journal), sa dernière modification.
const CAPTURES = `
  SELECT c.id, c.added_at, c.added_by,
         COALESCE(j.quand, c.updated_at) AS capture_at,
         j.acteur AS capture_par
  FROM criminal c
  LEFT JOIN LATERAL (
    SELECT a.created_at AS quand, a.actor_id AS acteur
    FROM audit_log a
    WHERE a.target_type = 'criminal' AND a.target_id = c.id
      AND a.action = 'CRIMINAL_STATUS_CHANGED' AND a.details->>'status' = 'capture'
    ORDER BY a.created_at DESC LIMIT 1
  ) j ON true
  WHERE c.status = 'capture' AND c.archived_at IS NULL
`;

// Début de la période (null : depuis toujours)
const debutDe = (periode, maintenant = new Date()) => {
  const { jours } = PERIODES[periode];
  return jours ? new Date(maintenant.getTime() - jours * 24 * 60 * 60 * 1000) : null;
};

export async function statistiques(periode = '30', { maintenant = new Date() } = {}) {
  const { pas, maxPoints } = PERIODES[periode];
  const debut = debutDe(periode, maintenant);

  const [evolution, delai, lieux, crimes, agents] = await Promise.all([
    // Un point par jour ou par semaine : dossiers ajoutés, captures, alertes, signalements
    db.query(
      `WITH bornes AS (
         SELECT generate_series(
           date_trunc($1, COALESCE($2::timestamptz,
             LEAST((SELECT MIN(added_at) FROM criminal WHERE archived_at IS NULL), now())) AT TIME ZONE '${FUSEAU}'),
           date_trunc($1, now() AT TIME ZONE '${FUSEAU}'),
           ('1 ' || $1)::interval
         ) AS debut
       ),
       derniers AS (SELECT debut FROM bornes ORDER BY debut DESC LIMIT $3),
       captures AS (${CAPTURES})
       SELECT to_char(b.debut, 'YYYY-MM-DD') AS debut,
         (SELECT COUNT(*) FROM criminal c WHERE c.archived_at IS NULL
            AND c.added_at AT TIME ZONE '${FUSEAU}' >= b.debut
            AND c.added_at AT TIME ZONE '${FUSEAU}' < b.debut + ('1 ' || $1)::interval)::int AS ajoutes,
         (SELECT COUNT(*) FROM captures k
            WHERE k.capture_at AT TIME ZONE '${FUSEAU}' >= b.debut
              AND k.capture_at AT TIME ZONE '${FUSEAU}' < b.debut + ('1 ' || $1)::interval)::int AS captures,
         (SELECT COUNT(*) FROM alert al LEFT JOIN criminal ac ON ac.id = al.criminal_id
            WHERE al.archived_at IS NULL AND (al.criminal_id IS NULL OR ac.archived_at IS NULL)
            AND al.created_at AT TIME ZONE '${FUSEAU}' >= b.debut
            AND al.created_at AT TIME ZONE '${FUSEAU}' < b.debut + ('1 ' || $1)::interval)::int AS alertes,
         (SELECT COUNT(*) FROM sighting s JOIN criminal c ON c.id = s.criminal_id AND c.archived_at IS NULL
            WHERE s.reported_at AT TIME ZONE '${FUSEAU}' >= b.debut
              AND s.reported_at AT TIME ZONE '${FUSEAU}' < b.debut + ('1 ' || $1)::interval)::int AS signalements
       FROM derniers b ORDER BY b.debut`,
      [pas, debut, maxPoints]
    ),
    // Délai moyen entre l'ajout d'un dossier et sa capture (captures de la période)
    db.query(
      `WITH captures AS (${CAPTURES})
       SELECT ROUND((AVG(EXTRACT(EPOCH FROM (capture_at - added_at))) / 86400)::numeric, 1)::float AS jours,
              COUNT(*)::int AS nombre
       FROM captures WHERE ($1::timestamptz IS NULL OR capture_at >= $1)`,
      [debut]
    ),
    // Les 5 lieux les plus signalés (même lieu malgré les majuscules et les espaces)
    db.query(
      `SELECT MIN(s.location) AS lieu, COUNT(*)::int AS nombre
       FROM sighting s JOIN criminal c ON c.id = s.criminal_id AND c.archived_at IS NULL
       WHERE ($1::timestamptz IS NULL OR s.reported_at >= $1)
       GROUP BY lower(btrim(s.location))
       ORDER BY nombre DESC, lieu LIMIT 5`,
      [debut]
    ),
    // Répartition des dossiers du registre par crime reproché (le registre entier, pas la période)
    db.query(
      `SELECT COALESCE(NULLIF(MIN(btrim(c.crimes)), ''), 'Non précisé') AS crime, COUNT(*)::int AS nombre
       FROM criminal c WHERE c.archived_at IS NULL
       GROUP BY lower(COALESCE(NULLIF(btrim(c.crimes), ''), 'Non précisé'))
       ORDER BY nombre DESC, crime LIMIT 6`
    ),
    // Les 5 agents les plus actifs de la période : fiches ajoutées, captures, signalements
    db.query(
      `WITH captures AS (${CAPTURES}),
       activite AS (
         SELECT added_by AS agent, 1 AS ajoutes, 0 AS captures, 0 AS signalements
           FROM criminal WHERE archived_at IS NULL AND added_by IS NOT NULL
            AND ($1::timestamptz IS NULL OR added_at >= $1)
         UNION ALL
         SELECT capture_par, 0, 1, 0 FROM captures
           WHERE capture_par IS NOT NULL AND ($1::timestamptz IS NULL OR capture_at >= $1)
         UNION ALL
         SELECT s.reported_by, 0, 0, 1 FROM sighting s JOIN criminal c ON c.id = s.criminal_id AND c.archived_at IS NULL
           WHERE s.reported_by IS NOT NULL AND ($1::timestamptz IS NULL OR s.reported_at >= $1)
       )
       SELECT (u.first_name || ' ' || u.last_name) AS agent,
              SUM(a.ajoutes)::int AS ajoutes, SUM(a.captures)::int AS captures, SUM(a.signalements)::int AS signalements
       FROM activite a JOIN app_user u ON u.id = a.agent
       GROUP BY u.id, u.first_name, u.last_name
       ORDER BY SUM(a.ajoutes + a.captures + a.signalements) DESC, agent LIMIT 5`,
      [debut]
    ),
  ]);

  return {
    periode,
    evolution: { pas: pas === 'day' ? 'jour' : 'semaine', points: evolution.rows },
    delaiCapture: { jours: delai.rows[0]?.jours ?? null, nombre: delai.rows[0]?.nombre ?? 0 },
    lieux: lieux.rows,
    crimes: crimes.rows,
    agents: agents.rows,
  };
}
