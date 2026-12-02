// Bogues du rapport de tests du 27 novembre (site en ligne, compte Direction).
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import FicheDossier from '../pages/FicheDossier.jsx';
import NouveauDossier from '../pages/NouveauDossier.jsx';
import AuthProvider from '../composants/AuthProvider.jsx';
import { useAuth, AuthContext } from '../composants/AuthContext.js';
import { TempsReelContext } from '../composants/TempsReelContext.js';
import { initiale } from '../composants/Avatar.jsx';
import * as api from '../api.js';

vi.mock('../api.js', () => ({
  lireCriminel: vi.fn(),
  listerSignalementsDossier: vi.fn(),
  creerCriminel: vi.fn(),
  moi: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
});

describe('1. Adresse de dossier qui n\'est pas un nombre', () => {
  test('/personnes-recherchees/abc : « Dossier introuvable », sans appeler l\'API', () => {
    render(
      <AuthContext.Provider value={{ utilisateur: { id: 1, role: 'direction' } }}>
        <TempsReelContext.Provider value={{ socket: null }}>
          <MemoryRouter initialEntries={['/personnes-recherchees/abc']}>
            <Routes><Route path="/personnes-recherchees/:id" element={<FicheDossier />} /></Routes>
          </MemoryRouter>
        </TempsReelContext.Provider>
      </AuthContext.Provider>
    );
    expect(screen.getByRole('heading', { name: 'Dossier introuvable' })).toBeInTheDocument();
    expect(api.lireCriminel).not.toHaveBeenCalled();
    expect(api.listerSignalementsDossier).not.toHaveBeenCalled();
  });

  test.each(['7', '261', '1048'])('/personnes-recherchees/%s : un vrai numéro charge le dossier', async (id) => {
    api.lireCriminel.mockReturnValue(new Promise(() => {}));
    api.listerSignalementsDossier.mockReturnValue(new Promise(() => {}));
    render(
      <AuthContext.Provider value={{ utilisateur: { id: 1, role: 'direction' } }}>
        <TempsReelContext.Provider value={{ socket: null }}>
          <MemoryRouter initialEntries={[`/personnes-recherchees/${id}`]}>
            <Routes><Route path="/personnes-recherchees/:id" element={<FicheDossier />} /></Routes>
          </MemoryRouter>
        </TempsReelContext.Provider>
      </AuthContext.Provider>
    );
    expect(screen.queryByRole('heading', { name: 'Dossier introuvable' })).not.toBeInTheDocument();
    expect(api.lireCriminel).toHaveBeenCalledWith(id);
  });
});

describe('2. Erreur de date « fantôme »', () => {
  test('corriger la date efface son message d\'erreur', () => {
    const { container } = render(<MemoryRouter><NouveauDossier /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/Prénom/), { target: { value: 'Lina' } });
    fireEvent.change(screen.getByLabelText(/^Nom/), { target: { value: 'Morel' } });
    const date = container.querySelector('#date_of_birth');
    fireEvent.change(date, { target: { value: '2999-01-01' } });
    fireEvent.submit(date.closest('form'));
    expect(screen.getByText(/ne peut pas être dans le futur/)).toBeInTheDocument();
    expect(api.creerCriminel).not.toHaveBeenCalled();

    fireEvent.change(date, { target: { value: '1990-05-12' } });
    expect(screen.queryByText(/ne peut pas être dans le futur/)).not.toBeInTheDocument();
  });
});

describe('3. Initiales de l\'avatar', () => {
  test('la première lettre ou le premier chiffre, jamais un signe', () => {
    expect(initiale('<Zoé')).toBe('Z');
    expect(initiale('  émile')).toBe('é');
    expect(initiale('<<>>')).toBe('');
    expect(initiale(undefined)).toBe('');
  });
});

describe('« Vous » : un autre compte connecté dans un autre onglet', () => {
  function QuiSuisJe() {
    const { utilisateur } = useAuth();
    return <p data-testid="moi">{utilisateur?.first_name ?? 'personne'}</p>;
  }

  test('l\'onglet redevient visible : il suit le compte que le serveur connaît', async () => {
    sessionStorage.setItem('crimetracker_session', JSON.stringify({ id: 1, first_name: 'Massyle' }));
    api.moi.mockResolvedValue({ user: { id: 1, first_name: 'Massyle' } });
    render(<AuthProvider><QuiSuisJe /></AuthProvider>);
    await act(async () => {});
    expect(screen.getByTestId('moi')).toHaveTextContent('Massyle');

    // Dans un autre onglet, quelqu'un s'est connecté avec le compte 1 / 2
    api.moi.mockResolvedValue({ user: { id: 9, first_name: 'Test' } });
    await act(async () => { window.dispatchEvent(new Event('focus')); });
    expect(screen.getByTestId('moi')).toHaveTextContent('Test');
  });
});
