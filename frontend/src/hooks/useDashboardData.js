// Données du tableau de bord, lues dans l'API puis tenues à jour en temps réel :
// chaque événement Socket.IO (dossier ajouté / modifié / retiré, alerte diffusée)
// ajoute une ligne d'activité et relance le calcul des compteurs.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api.js';
import { useEvenement, useTempsReel } from '../composants/TempsReelContext.js';

const NB_ACTIVITES = 6;

const LIBELLES_STATUT = { recherche: 'Recherché', capture: 'Capturé', libere: 'Libéré' };

const nomComplet = (c) => `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim();

function ilYA(date) {
  const secondes = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000);
  if (secondes < 60) return "à l'instant";
  if (secondes < 3600) return `il y a ${Math.floor(secondes / 60)} min`;
  if (secondes < 86400) return `il y a ${Math.floor(secondes / 3600)} h`;
  return `il y a ${Math.floor(secondes / 86400)} j`;
}

const estAujourdhui = (date) => new Date(date).toDateString() === new Date().toDateString();
// Le bandeau « Urgent » de l'accueil : seulement une alerte des dernières 24 h. Une alerte du 6 novembre,
// affichée le 27 avec sa seule heure, passait pour une alerte qui venait de sortir (essai du 27 novembre).
export const DUREE_BANDEAU_URGENT = 24 * 60 * 60 * 1000;
const estRecente = (date, maintenant = Date.now()) => maintenant - new Date(date).getTime() < DUREE_BANDEAU_URGENT;

const activiteAlerte = (a) => ({
  id: `alerte-${a.id}`, type: 'alerte', date: a.created_at,
  titre: a.message, auteur: a.issued_by ?? '—',
});

const activiteAjout = (c) => ({
  id: `ajout-${c.id}`, type: 'ajout', date: c.added_at,
  titre: `Nouvelle fiche — ${nomComplet(c)}`, auteur: c.added_by ?? '—',
});

// Tri du plus récent au plus ancien, sans doublon (un même id reçu deux fois)
function fusionner(...listes) {
  const parId = new Map();
  for (const a of listes.flat()) if (!parId.has(a.id)) parId.set(a.id, a);
  return [...parId.values()]
    .sort((x, y) => new Date(y.date) - new Date(x.date))
    .slice(0, NB_ACTIVITES);
}

export default function useDashboardData() {
  const { agentsConnectes, reconnexions, reconnexionRecuperee } = useTempsReel();
  const [compteurs, setCompteurs] = useState({ recherches: 0, captures: 0 });
  const [alertes, setAlertes] = useState([]);
  const [nombreAlertesDuJour, setNombreAlertesDuJour] = useState(0);
  const [activites, setActivites] = useState([]);
  const [erreur, setErreur] = useState('');
  // Tant que les compteurs ne sont pas arrivés, on n'affiche pas un faux « 0 » (audit du 25 novembre)
  const [charge, setCharge] = useState(false);
  const [, actualiserHorloge] = useState(0);
  const alertesConnues = useRef(new Set());
  const evenementsCriminelsRecus = useRef(new Set());

  const charger = useCallback(async () => {
    try {
      const aujourdHui = new Date();
      aujourdHui.setHours(0, 0, 0, 0);
      const [recherches, captures, recents, listeAlertes, urgentesDuJour] = await Promise.all([
        api.listerCriminels({ status: 'recherche', limit: 1 }),
        api.listerCriminels({ status: 'capture', limit: 1 }),
        api.listerCriminels({ limit: NB_ACTIVITES }),
        api.listerAlertes({ limit: 50 }),
        api.listerAlertes({ severity: 'urgent', since: aujourdHui.toISOString(), limit: 1 }),
      ]);
      setCompteurs({ recherches: recherches.total, captures: captures.total });
      alertesConnues.current = new Set(listeAlertes.data.map((a) => a.id));
      setAlertes(listeAlertes.data);
      setNombreAlertesDuJour(urgentesDuJour.total ?? 0);
      setActivites((enCours) => fusionner(
        enCours,
        recents.data.map(activiteAjout),
        listeAlertes.data.map(activiteAlerte),
      ));
      setErreur('');
      setCharge(true);
    } catch (err) {
      setErreur(err.message);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  useEffect(() => {
    if (reconnexions > 0 && !reconnexionRecuperee) charger();
  }, [reconnexions, reconnexionRecuperee, charger]);

  useEffect(() => {
    const minuterie = window.setInterval(() => actualiserHorloge((n) => n + 1), 30000);
    return () => window.clearInterval(minuterie);
  }, []);

  const ajouter = (activite) => setActivites((enCours) => fusionner([activite], enCours));

  const ajusterCompteurs = useCallback((ancienStatut, nouveauStatut) => {
    setCompteurs((anciens) => ({
      recherches: anciens.recherches
        + (nouveauStatut === 'recherche' ? 1 : 0)
        - (ancienStatut === 'recherche' ? 1 : 0),
      captures: anciens.captures
        + (nouveauStatut === 'capture' ? 1 : 0)
        - (ancienStatut === 'capture' ? 1 : 0),
    }));
  }, []);

  useEvenement('criminal:added', useCallback((c) => {
    const cle = `ajout:${c.id}`;
    if (evenementsCriminelsRecus.current.has(cle)) return;
    evenementsCriminelsRecus.current.add(cle);
    // Réactivé après un archivage (#221) : un nouvel archivage doit de nouveau compter
    evenementsCriminelsRecus.current.delete(`retrait:${c.id}`);
    ajouter(activiteAjout(c));
    ajusterCompteurs(null, c.status);
  }, [ajusterCompteurs]));

  useEvenement('criminal:updated', useCallback((c) => {
    const cle = `modification:${c.id}:${c.version}`;
    if (evenementsCriminelsRecus.current.has(cle)) return;
    evenementsCriminelsRecus.current.add(cle);
    ajusterCompteurs(c.previous_status, c.status);
    ajouter({
      id: `maj-${c.id}-${c.version}`, type: c.status === 'recherche' ? 'ajout' : 'classee',
      date: c.updated_at ?? new Date().toISOString(),
      titre: `${LIBELLES_STATUT[c.status] ?? 'Fiche modifiée'} — ${nomComplet(c)}`,
      auteur: c.updated_by ?? '—',
    });
  }, [ajusterCompteurs]));

  useEvenement('criminal:removed', useCallback(({ id, status }) => {
    const cle = `retrait:${id}`;
    if (evenementsCriminelsRecus.current.has(cle)) return;
    evenementsCriminelsRecus.current.add(cle);
    // Archivé (#221) : s'il est réactivé, son retour doit de nouveau compter
    evenementsCriminelsRecus.current.delete(`ajout:${id}`);
    ajusterCompteurs(status, null);
    ajouter({
      id: `retrait-${id}`, type: 'classee', date: new Date().toISOString(),
      titre: `Fiche n° ${id} archivée`, auteur: '—',
    });
  }, [ajusterCompteurs]));

  useEvenement('alert:broadcast', useCallback((a) => {
    if (alertesConnues.current.has(a.id)) return;
    alertesConnues.current.add(a.id);
    setAlertes((enCours) => [a, ...enCours]);
    if (a.severity === 'urgent' && estAujourdhui(a.created_at)) setNombreAlertesDuJour((n) => n + 1);
    ajouter(activiteAlerte(a));
  }, []));

  const derniere = alertes.find((a) => a.severity === 'info');
  const urgente = alertes.find((a) => a.severity === 'urgent' && estRecente(a.created_at));

  return {
    erreur,
    chargement: !charge && !erreur,
    stats: [
      // null : pas encore chargé (la page affiche « — »)
      { valeur: charge ? compteurs.recherches : null, libelle: 'Fiches actives' },
      { valeur: charge ? nombreAlertesDuJour : null, libelle: 'Alertes du jour', ton: 'danger' },
      { valeur: charge ? compteurs.captures : null, libelle: 'Fiches capturées' },
      { valeur: charge ? agentsConnectes : null, libelle: 'Agents connectés', ton: 'succes' },
    ],
    activites: activites.map((a) => ({ ...a, quand: ilYA(a.date) })),
    dernierCommunique: derniere && {
      prioritaire: derniere.severity === 'urgent',
      titre: derniere.message,
      auteur: derniere.issued_by ?? '—',
      heure: new Date(derniere.created_at).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }),
    },
    alerteUrgente: urgente && {
      message: urgente.message,
      heure: new Date(urgente.created_at).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }),
    },
    notifications: nombreAlertesDuJour,
  };
}
