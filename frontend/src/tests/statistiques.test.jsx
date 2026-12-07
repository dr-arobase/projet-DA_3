// Récit 18 (#20) : statistiques globales du registre, tenues à jour en temps réel (FC5 : trou comblé)
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, act, fireEvent, waitFor } from '@testing-library/react';
import Statistiques from '../pages/Statistiques.jsx';
import { TempsReelContext } from '../composants/TempsReelContext.js';
import * as api from '../api.js';

vi.mock('../api.js', () => ({
  listerCriminels: vi.fn(),
  listerAlertes: vi.fn(),
  statistiques: vi.fn(),
}));

// Ce que renvoie GET /api/stats (M35)
const STATS = {
  periode: '30',
  evolution: { pas: 'semaine', points: [{ debut: '2026-11-23', ajoutes: 2, captures: 1, alertes: 3, signalements: 4 }] },
  delaiCapture: { jours: 4.5, nombre: 2 },
  lieux: [{ lieu: 'Métro Berri-UQAM', nombre: 3 }, { lieu: 'Rue Masson', nombre: 1 }],
  crimes: [{ crime: 'Vol qualifié', nombre: 2 }],
  agents: [{ agent: 'Chrysler Jean', ajoutes: 2, captures: 1, signalements: 0 }],
};

// Socket simulé : garde les gestionnaires pour déclencher un événement comme le serveur
function fauxSocket() {
  const gestionnaires = {};
  return {
    gestionnaires,
    on: (e, h) => { (gestionnaires[e] ??= new Set()).add(h); },
    off: (e, h) => gestionnaires[e]?.delete(h),
    recevoir: (e, p) => gestionnaires[e]?.forEach((h) => h(p)),
  };
}

// Totaux par statut que renvoie l'API (limit=1 : seul le total compte)
function totaux({ recherche, capture, libere, urgentes = 0 }) {
  api.listerCriminels.mockImplementation(async ({ status } = {}) => {
    const parStatut = { recherche, capture, libere };
    return status ? { total: parStatut[status], data: [] } : { total: recherche + capture + libere, data: [] };
  });
  api.listerAlertes.mockImplementation(async ({ severity } = {}) => (
    severity ? { total: urgentes, data: [] } : { data: [] }
  ));
}

function afficher(socket, agentsConnectes = 3) {
  render(
    <TempsReelContext.Provider value={{ socket, agentsConnectes }}>
      <Statistiques />
    </TempsReelContext.Provider>
  );
}

const tuile = (libelle) => screen.getByText(libelle).previousSibling;

beforeEach(() => {
  vi.clearAllMocks();
  api.statistiques.mockResolvedValue(STATS);
});

describe('Statistiques (#20)', () => {
  test('tuiles : total du registre, taux de capture, alertes urgentes du jour et agents connectés', async () => {
    totaux({ recherche: 6, capture: 3, libere: 1, urgentes: 2 });
    afficher(fauxSocket(), 4);

    expect(await screen.findByText('10')).toBeInTheDocument();
    expect(tuile('Dossiers au registre')).toHaveTextContent('10');
    expect(tuile('Taux de capture')).toHaveTextContent('30 %');
    expect(tuile("Alertes urgentes aujourd'hui")).toHaveTextContent('2');
    expect(tuile('Agents connectés')).toHaveTextContent('4');
    expect(screen.getByText('3 (30 %)')).toBeInTheDocument();
  });

  test('les alertes urgentes sont comptées depuis minuit, côté serveur', async () => {
    totaux({ recherche: 1, capture: 0, libere: 0, urgentes: 0 });
    afficher(fauxSocket());
    await screen.findByText('Dossiers au registre');

    const appel = api.listerAlertes.mock.calls.find(([p]) => p.severity === 'urgent')[0];
    const depuis = new Date(appel.since);
    expect([depuis.getHours(), depuis.getMinutes(), depuis.getSeconds()]).toEqual([0, 0, 0]);
    expect(appel.limit).toBe(1);
  });

  test('un dossier capturé ailleurs met les statistiques à jour sans recharger la page', async () => {
    const socket = fauxSocket();
    totaux({ recherche: 4, capture: 0, libere: 0 });
    afficher(socket);
    expect(await screen.findByText('0 %')).toBeInTheDocument();

    totaux({ recherche: 3, capture: 1, libere: 0 });
    await act(async () => socket.recevoir('criminal:updated', { id: 1, status: 'capture' }));

    expect(await screen.findByText('25 %')).toBeInTheDocument();
  });

  test('une panne de l\'API est affichée', async () => {
    api.listerCriminels.mockRejectedValue(new Error('Erreur serveur'));
    api.listerAlertes.mockResolvedValue({ total: 0, data: [] });
    afficher(fauxSocket());

    expect(await screen.findByRole('alert')).toHaveTextContent('Erreur serveur');
  });
});

describe('Statistiques calculées par le serveur (M35)', () => {
  test('délai moyen de capture, lieux les plus signalés, crimes et agents les plus actifs', async () => {
    totaux({ recherche: 1, capture: 1, libere: 0 });
    afficher(fauxSocket());

    expect(await screen.findByText('4,5 j')).toBeInTheDocument();
    expect(screen.getByText('Délai moyen de capture (2 captures)')).toBeInTheDocument();
    expect(screen.getByText('Métro Berri-UQAM')).toBeInTheDocument();
    expect(screen.getByText('Vol qualifié')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Chrysler Jean' })).toBeInTheDocument();
    expect(api.statistiques).toHaveBeenCalledWith('30');
  });

  test('changer de période recharge les statistiques de cette période, par jour sur 7 jours', async () => {
    totaux({ recherche: 1, capture: 0, libere: 0 });
    afficher(fauxSocket());
    await screen.findByText('4,5 j');

    api.statistiques.mockResolvedValue({ ...STATS, periode: '7', evolution: { pas: 'jour', points: STATS.evolution.points } });
    fireEvent.click(screen.getByRole('button', { name: '7 jours' }));

    await waitFor(() => expect(api.statistiques).toHaveBeenLastCalledWith('7'));
    expect(await screen.findByRole('heading', { name: 'Évolution par jour' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '7 jours' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('rien sur la période ni au registre : des phrases claires, pas des barres vides', async () => {
    totaux({ recherche: 0, capture: 0, libere: 0 });
    api.statistiques.mockResolvedValue({
      ...STATS,
      evolution: { pas: 'semaine', points: [{ debut: '2026-11-23', ajoutes: 0, captures: 0, alertes: 0, signalements: 0 }] },
      delaiCapture: { jours: null, nombre: 0 }, lieux: [], crimes: [], agents: [],
    });
    afficher(fauxSocket());

    expect(await screen.findByText(/Aucune activité sur cette période/)).toBeInTheDocument();
    expect(screen.getByText('Aucun signalement sur cette période.')).toBeInTheDocument();
    expect(screen.getAllByText("Aucun dossier au registre pour l'instant.").length).toBeGreaterThan(0);
    expect(screen.getByText("Aucune activité d'agent sur cette période.")).toBeInTheDocument();
  });
});
