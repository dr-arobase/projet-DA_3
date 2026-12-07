// E37 : les valeurs provenant des utilisateurs restent du texte, y compris dans la carte Leaflet.
import { describe, expect, test, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ElementDiffusion from '../composants/ElementDiffusion.jsx';
import Notifications from '../composants/Notifications.jsx';
import { echapper } from '../pages/Carte.jsx';
import { surligner } from '../pages/Messagerie.jsx';
import * as tempsReel from '../composants/TempsReelContext.js';

vi.mock('../api.js', () => ({
  modifierAlerte: vi.fn(),
  retirerAlerte: vi.fn(),
  remettreAlerte: vi.fn(),
  listerAlertes: vi.fn(),
}));

vi.mock('../composants/AuthContext.js', () => ({
  useAuth: () => ({ utilisateur: { id: 99, role: 'policier' } }),
}));

vi.mock('../composants/TempsReelContext.js', () => ({
  useTempsReel: () => ({ reconnexions: 0 }),
  useEvenement: vi.fn(),
}));

const PAYLOAD = '<img src=x onerror="window.__xssExecuted = true">XSS';
const DIFFUSION = {
  id: 37,
  message: PAYLOAD,
  severity: 'urgent',
  issued_by_id: 7,
  issued_by: PAYLOAD,
  created_at: '2026-12-06T12:00:00Z',
  edited_at: null,
  edited_by: null,
  archived_at: null,
  archived_by: null,
};

describe('E37 - affichage des textes non exécutables', () => {
  test('la carte échappe le nom et le statut avant de les placer dans le HTML Leaflet', () => {
    expect(echapper(PAYLOAD)).toBe('&#60;img src=x onerror=&#34;window.__xssExecuted = true&#34;&#62;XSS');
  });

  test('un message de messagerie reste un texte, même avec la recherche', () => {
    const rendu = surligner(PAYLOAD, 'xss');
    const { container } = render(<p>{rendu}</p>);

    expect(container.querySelector('p')).toHaveTextContent(PAYLOAD);
    expect(container.querySelector('img')).toBeNull();
    expect(window.__xssExecuted).not.toBe(true);
  });

  test('une alerte est rendue comme texte', () => {
    const { container } = render(
      <ul><ElementDiffusion diffusion={DIFFUSION} utilisateur={{ id: 99, role: 'policier' }} /></ul>,
    );

    expect(screen.getByText(PAYLOAD)).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    expect(window.__xssExecuted).not.toBe(true);
  });

  test('une notification protège aussi le nom et le message', () => {
    const evenements = vi.mocked(tempsReel.useEvenement);
    render(<MemoryRouter><Notifications /></MemoryRouter>);
    const diffusion = evenements.mock.calls.find(([nom]) => nom === 'alert:broadcast')[1];

    act(() => diffusion(DIFFUSION));

    expect(screen.getByText(PAYLOAD, { selector: 'small' })).toBeInTheDocument();
    expect(screen.getByText(PAYLOAD, { selector: '.notification-message' })).toBeInTheDocument();
    expect(document.querySelector('.notifications img')).toBeNull();
    expect(window.__xssExecuted).not.toBe(true);
  });
});
