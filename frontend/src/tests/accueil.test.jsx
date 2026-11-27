// Essai du site en ligne du 27 novembre, avec chaque compte :
// - un policier n'avait pas « Diffuser une alerte » dans ses actions rapides, alors qu'il en a le droit (C43, #202);
// - pendant le chargement, l'accueil disait « Aucune activité pour l'instant », ce qui était faux.
import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from '../pages/Home.jsx';
import { AuthContext } from '../composants/AuthContext.js';
import useDashboardData from '../hooks/useDashboardData.js';

vi.mock('../api.js', () => ({ listerCriminels: vi.fn() }));
vi.mock('../hooks/useDashboardData.js', () => ({ default: vi.fn() }));

const donnees = (plus = {}) => ({
  erreur: '', chargement: false, stats: [], activites: [], dernierCommunique: null, alerteUrgente: null, notifications: 0, ...plus,
});

function afficher(role) {
  return render(
    <AuthContext.Provider value={{ utilisateur: { id: 1, badge_number: 'PL-003', role } }}>
      <MemoryRouter><Home /></MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Accueil : actions rapides selon le rôle', () => {
  test.each(['policier', 'superviseur', 'direction'])('%s : « Diffuser une alerte » est proposé', (role) => {
    useDashboardData.mockReturnValue(donnees());
    afficher(role);
    expect(screen.getByRole('link', { name: /Diffuser une alerte/ })).toHaveAttribute('href', '/alertes');
  });

  test('le communiqué reste réservé : absent pour un policier, présent pour un superviseur', () => {
    useDashboardData.mockReturnValue(donnees());
    const { unmount } = afficher('policier');
    expect(screen.queryByRole('link', { name: /Diffuser un communiqué/ })).not.toBeInTheDocument();
    unmount();
    afficher('superviseur');
    expect(screen.getByRole('link', { name: /Diffuser un communiqué/ })).toBeInTheDocument();
  });
});

describe('Accueil : activité récente', () => {
  test('pendant le chargement : « Chargement de l\'activité… », pas un faux « Aucune activité »', () => {
    useDashboardData.mockReturnValue(donnees({ chargement: true }));
    afficher('policier');
    expect(screen.getByText('Chargement de l\'activité…')).toBeInTheDocument();
    expect(screen.queryByText('Aucune activité pour l\'instant.')).not.toBeInTheDocument();
  });

  test('une fois chargé et vraiment vide : « Aucune activité pour l\'instant. »', () => {
    useDashboardData.mockReturnValue(donnees({ chargement: false }));
    afficher('policier');
    expect(screen.getByText('Aucune activité pour l\'instant.')).toBeInTheDocument();
  });
});
