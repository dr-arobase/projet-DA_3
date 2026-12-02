// Mot de passe oublié : un superviseur ou la direction donne un mot de passe temporaire,
// l'agent doit en choisir un nouveau avant toute autre page.
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../composants/AuthContext.js';
import PrivateRoute from '../composants/PrivateRoute.jsx';
import Utilisateurs from '../pages/Utilisateurs.jsx';
import * as api from '../api.js';

vi.mock('../api.js', () => ({
  listerUtilisateurs: vi.fn(),
  reinitialiserMotDePasse: vi.fn(),
  reinitialiserDeuxFacteurs: vi.fn(),
  changerMotDePasse: vi.fn(),
}));

const AGENTS = [
  { id: 1, first_name: 'Massyle', last_name: 'Riahi', badge_number: 'PO-001', email: 'po@x', role: 'direction', grade: 'directeur_general', is_active: true, created_at: '2026-10-28' },
  { id: 2, first_name: 'Eric', last_name: 'Tremblay', badge_number: 'SM-002', email: 'sm@x', role: 'superviseur', grade: 'lieutenant', is_active: true, created_at: '2026-10-28' },
  { id: 3, first_name: 'Chrysler', last_name: 'Jean', badge_number: 'PL-003', email: 'pl3@x', role: 'policier', grade: 'sergent_autres_fonctions', is_active: true, created_at: '2026-10-28' },
  { id: 9, first_name: 'Andy', last_name: 'D', badge_number: 'GH-200618067', email: 'x@users.noreply.github.com', role: 'policier', grade: 'sergent_autres_fonctions', is_active: true, created_at: '2026-11-23' },
];
const BOUTON = 'Réinitialiser le mot de passe';
const ligne = (matricule) => screen.getByText(matricule).closest('tr');

function afficherUtilisateurs(utilisateur) {
  render(<AuthContext.Provider value={{ utilisateur }}><Utilisateurs /></AuthContext.Provider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  api.listerUtilisateurs.mockResolvedValue(AGENTS);
});

describe('Utilisateurs : réinitialiser le mot de passe', () => {
  test('la direction le propose pour tout compte, sauf le sien et les comptes GitHub', async () => {
    afficherUtilisateurs({ id: 1, role: 'direction' });
    await screen.findByText('PL-003');
    expect(within(ligne('PL-003')).getByRole('button', { name: BOUTON })).toBeInTheDocument();
    expect(within(ligne('SM-002')).getByRole('button', { name: BOUTON })).toBeInTheDocument();
    expect(within(ligne('PO-001')).queryByRole('button', { name: BOUTON })).not.toBeInTheDocument();
    expect(within(ligne('GH-200618067')).queryByRole('button', { name: BOUTON })).not.toBeInTheDocument();
  });

  test('un superviseur le propose seulement pour les policiers', async () => {
    afficherUtilisateurs({ id: 2, role: 'superviseur' });
    await screen.findByText('PL-003');
    expect(within(ligne('PL-003')).getByRole('button', { name: BOUTON })).toBeInTheDocument();
    expect(within(ligne('PO-001')).queryByRole('button', { name: BOUTON })).not.toBeInTheDocument();
  });

  test('après confirmation, le mot de passe temporaire est montré une seule fois', async () => {
    api.reinitialiserMotDePasse.mockResolvedValue({ mot_de_passe_temporaire: 'Kq7m-Xa3P-tR9w' });
    const user = userEvent.setup();
    afficherUtilisateurs({ id: 1, role: 'direction' });
    await screen.findByText('PL-003');

    await user.click(within(ligne('PL-003')).getByRole('button', { name: BOUTON }));
    expect(screen.getByRole('heading', { name: 'Réinitialiser le mot de passe ?' })).toBeInTheDocument();
    expect(api.reinitialiserMotDePasse).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    expect(api.reinitialiserMotDePasse).toHaveBeenCalledWith(3);
    expect(await screen.findByText('Kq7m-Xa3P-tR9w')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "C'est noté" }));
    expect(screen.queryByText('Kq7m-Xa3P-tR9w')).not.toBeInTheDocument();
  });
});

describe('Connexion avec un mot de passe temporaire', () => {
  function afficherApplication(utilisateur, mettreAJourUtilisateur = vi.fn()) {
    render(
      <AuthContext.Provider value={{ estConnecte: true, utilisateur, mettreAJourUtilisateur, seDeconnecter: vi.fn() }}>
        <MemoryRouter>
          <Routes>
            <Route element={<PrivateRoute />}>
              <Route index element={<p>Tableau de bord</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );
    return mettreAJourUtilisateur;
  }

  test('l\'agent voit seulement l\'écran pour choisir un nouveau mot de passe', () => {
    afficherApplication({ id: 3, mdp_temporaire: true });
    expect(screen.getByRole('heading', { name: 'Choisissez votre mot de passe' })).toBeInTheDocument();
    expect(screen.queryByText('Tableau de bord')).not.toBeInTheDocument();
  });

  test('un mot de passe trop court ou mal confirmé est refusé avant l\'envoi', async () => {
    const user = userEvent.setup();
    afficherApplication({ id: 3, mdp_temporaire: true });
    await user.type(screen.getByLabelText('Mot de passe temporaire'), 'Kq7m-Xa3P-tR9w');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'court');
    await user.type(screen.getByLabelText('Confirmer le nouveau mot de passe'), 'court');
    await user.click(screen.getByRole('button', { name: /Enregistrer et continuer/ }));
    expect(screen.getByRole('alert')).toHaveTextContent(/au moins 8 caractères/);
    expect(api.changerMotDePasse).not.toHaveBeenCalled();
  });

  test('le nouveau mot de passe enregistré, l\'application est rendue', async () => {
    api.changerMotDePasse.mockResolvedValue({ message: 'Mot de passe mis à jour' });
    const user = userEvent.setup();
    const mettreAJour = afficherApplication({ id: 3, mdp_temporaire: true });
    await user.type(screen.getByLabelText('Mot de passe temporaire'), 'Kq7m-Xa3P-tR9w');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'MonNouveau!2026');
    await user.type(screen.getByLabelText('Confirmer le nouveau mot de passe'), 'MonNouveau!2026');
    await user.click(screen.getByRole('button', { name: /Enregistrer et continuer/ }));

    await waitFor(() => expect(api.changerMotDePasse).toHaveBeenCalledWith('Kq7m-Xa3P-tR9w', 'MonNouveau!2026'));
    expect(mettreAJour).toHaveBeenCalledWith({ id: 3, mdp_temporaire: false });
  });

  test('sans mot de passe temporaire, l\'application s\'affiche normalement', () => {
    afficherApplication({ id: 3, mdp_temporaire: false });
    expect(screen.getByText('Tableau de bord')).toBeInTheDocument();
  });
});
