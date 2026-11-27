// #221 : retirer un dossier l'archive; un superviseur ou la direction le retrouve dans « Archivés » et le réactive.
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PersonnesRecherchees from '../pages/PersonnesRecherchees.jsx';
import { AuthContext } from '../composants/AuthContext.js';
import { TempsReelContext } from '../composants/TempsReelContext.js';
import * as api from '../api.js';

vi.mock('../api.js', () => ({
  listerCriminels: vi.fn(),
  reactiverCriminel: vi.fn(),
}));

const archive = {
  id: 4, first_name: 'Lina', last_name: 'Morel', status: 'recherche', crimes: 'Fraude',
  archived_at: '2026-11-27T15:00:00Z', archived_by: 'Eric Tremblay',
};

function afficher(role, url = '/personnes-recherchees') {
  return render(
    <AuthContext.Provider value={{ utilisateur: { id: 1, role } }}>
      <TempsReelContext.Provider value={{ socket: null }}>
        <MemoryRouter initialEntries={[url]}><PersonnesRecherchees /></MemoryRouter>
      </TempsReelContext.Provider>
    </AuthContext.Provider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.listerCriminels.mockImplementation(async ({ archived } = {}) => (archived === 'true'
    ? { page: 1, limit: 10, total: 1, totalPages: 1, data: [archive] }
    : { page: 1, limit: 10, total: 0, totalPages: 0, data: [] }));
});

describe('Registre : dossiers archivés (#221)', () => {
  test('un policier ne voit pas l\'onglet « Archivés », même avec ?vue=archives dans l\'adresse', async () => {
    afficher('policier', '/personnes-recherchees?vue=archives');
    await screen.findByText('Le registre est vide.');
    expect(screen.queryByRole('button', { name: 'Archivés' })).not.toBeInTheDocument();
    expect(api.listerCriminels).toHaveBeenCalledWith(expect.objectContaining({ archived: undefined }));
  });

  test('un superviseur voit les archivés, qui ils sont, qui les a archivés, et les réactive', async () => {
    api.reactiverCriminel.mockResolvedValue({ message: 'Dossier réactivé' });
    afficher('superviseur', '/personnes-recherchees?vue=archives');

    expect(await screen.findByText('Lina Morel')).toBeInTheDocument();
    expect(screen.getByText('par Eric Tremblay')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Archivés' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Réactiver' }));
    await waitFor(() => expect(api.reactiverCriminel).toHaveBeenCalledWith(4));
    expect(await screen.findByText(/Le dossier de Lina Morel est de retour au registre/)).toBeInTheDocument();
  });

  test('aucune archive : une phrase qui dit d\'où elles viennent', async () => {
    api.listerCriminels.mockResolvedValue({ page: 1, limit: 10, total: 0, totalPages: 0, data: [] });
    afficher('direction', '/personnes-recherchees?vue=archives');
    expect(await screen.findByText(/Aucun dossier archivé/)).toBeInTheDocument();
  });
});
