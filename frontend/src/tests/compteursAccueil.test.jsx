// Audit du 25 novembre : sur un serveur lent, l'accueil affichait « 0 fiche active » le temps du chargement.
// Les compteurs montrent « … » tant que les données ne sont pas arrivées, puis les vrais nombres.
import { describe, test, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import useDashboardData from '../hooks/useDashboardData.js';
import { TempsReelContext } from '../composants/TempsReelContext.js';
import * as api from '../api.js';

vi.mock('../api.js', () => ({
  listerCriminels: vi.fn(),
  listerAlertes: vi.fn(),
}));

const avecTempsReel = ({ children }) => (
  <TempsReelContext.Provider value={{ socket: null, agentsConnectes: 2, reconnexions: 0, reconnexionRecuperee: false }}>
    {children}
  </TempsReelContext.Provider>
);

describe('Compteurs de l\'accueil', () => {
  test('pendant le chargement : aucun faux « 0 », puis les vrais nombres', async () => {
    let repondre;
    const enAttente = new Promise((r) => { repondre = r; });
    api.listerCriminels.mockImplementation(async ({ status } = {}) => {
      await enAttente;
      return { total: status === 'recherche' ? 7 : 3, data: [] };
    });
    api.listerAlertes.mockImplementation(async () => {
      await enAttente;
      return { total: 1, data: [] };
    });

    const { result } = renderHook(() => useDashboardData(), { wrapper: avecTempsReel });

    // Rien n'est arrivé : aucun compteur ne prétend valoir 0
    expect(result.current.stats.map((s) => s.valeur)).toEqual([null, null, null, null]);
    expect(result.current.chargement).toBe(true);

    repondre();
    await waitFor(() => expect(result.current.stats[0].valeur).toBe(7));
    expect(result.current.stats.map((s) => s.valeur)).toEqual([7, 1, 3, 2]);
    expect(result.current.chargement).toBe(false);
  });

  test('bandeau « Urgent » : seulement une alerte des dernières 24 h, pas une vieille alerte', async () => {
    const ilYa = (heures) => new Date(Date.now() - heures * 3600 * 1000).toISOString();
    api.listerCriminels.mockResolvedValue({ total: 0, data: [] });
    const avec = (alertes) => api.listerAlertes.mockImplementation(async ({ severity } = {}) => (
      severity ? { total: 0, data: [] } : { data: alertes }));

    avec([{ id: 1, severity: 'urgent', message: 'Communiqué du 6 novembre', created_at: ilYa(20 * 24) }]);
    const vieille = renderHook(() => useDashboardData(), { wrapper: avecTempsReel });
    await waitFor(() => expect(vieille.result.current.chargement).toBe(false));
    expect(vieille.result.current.alerteUrgente).toBeFalsy();
    vieille.unmount();

    avec([{ id: 2, severity: 'urgent', message: 'Suspect armé rue Masson', created_at: ilYa(2) }]);
    const recente = renderHook(() => useDashboardData(), { wrapper: avecTempsReel });
    await waitFor(() => expect(recente.result.current.alerteUrgente?.message).toBe('Suspect armé rue Masson'));
  });

  test('si l\'API ne répond pas : un message d\'erreur, et toujours pas de faux « 0 »', async () => {
    api.listerCriminels.mockRejectedValue(new Error('Serveur injoignable'));
    api.listerAlertes.mockRejectedValue(new Error('Serveur injoignable'));

    const { result } = renderHook(() => useDashboardData(), { wrapper: avecTempsReel });

    await waitFor(() => expect(result.current.erreur).toBe('Serveur injoignable'));
    expect(result.current.stats.every((s) => s.valeur === null)).toBe(true);
  });
});
