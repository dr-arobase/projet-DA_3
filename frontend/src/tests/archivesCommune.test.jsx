import { describe, expect, test, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Archives from '../pages/Archives.jsx';
import { AuthContext } from '../composants/AuthContext.js';
import * as api from '../api.js';

vi.mock('../api.js', () => ({
  listerCriminels: vi.fn(),
  listerAlertes: vi.fn(),
  listerGroupes: vi.fn(),
  reactiverCriminel: vi.fn(),
  remettreAlerte: vi.fn(),
  reactiverGroupe: vi.fn(),
}));

const DOSSIER = { id: 4, first_name: 'Lina', last_name: 'Morel', status: 'recherche', archived_at: '2026-12-01T15:00:00Z', archived_by: 'Eric Tremblay' };
const ALERTE = { id: 8, message: 'Alerte archivée', severity: 'urgent', issued_by_id: 1, issued_by: 'Test Agent', archived_at: '2026-12-01T15:00:00Z' };
const GROUPE = { id: 12, name: 'Patrouille nord', archived_at: '2026-12-01T15:00:00Z', archived_by: 'Test Agent' };

function afficher() {
  return render(
    <AuthContext.Provider value={{ utilisateur: { id: 1, role: 'superviseur' } }}>
      <MemoryRouter><Archives /></MemoryRouter>
    </AuthContext.Provider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.listerCriminels.mockResolvedValue({ data: [DOSSIER] });
  api.listerAlertes.mockImplementation(({ severity }) => Promise.resolve({ data: severity === 'urgent' ? [ALERTE] : [] }));
  api.listerGroupes.mockResolvedValue([GROUPE]);
});

describe('Archives communes (#42)', () => {
  test('affiche les quatre onglets et charge chaque type d’archive', async () => {
    afficher();

    expect(await screen.findByText('Lina Morel')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Dossiers/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Alertes/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Communiqués/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Groupes/ })).toBeInTheDocument();
    expect(api.listerGroupes).toHaveBeenCalledWith({ archived: 'true' });
  });

  test('permet de restaurer une alerte et un groupe depuis leurs onglets', async () => {
    afficher();
    await screen.findByText('Lina Morel');

    fireEvent.click(screen.getByRole('tab', { name: /Alertes/ }));
    expect(await screen.findByText('Alerte archivée')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remettre' }));
    await waitFor(() => expect(api.remettreAlerte).toHaveBeenCalledWith(ALERTE.id));

    fireEvent.click(screen.getByRole('tab', { name: /Groupes/ }));
    expect(await screen.findByText('Patrouille nord')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Réactiver' }));
    await waitFor(() => expect(api.reactiverGroupe).toHaveBeenCalledWith(GROUPE.id));
  });
});
