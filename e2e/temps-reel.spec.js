import { expect, test } from '@playwright/test';

async function connecter(page, matricule, motDePasse) {
  await page.goto('/connexion');
  await page.getByLabel('Matricule').fill(matricule);
  await page.getByLabel('Mot de passe').fill(motDePasse);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('complementary', { name: 'Menu principal' })).toBeVisible();
}

test('deux sessions reçoivent une alerte en direct et un policier se voit refuser l’annuaire', async ({ browser }) => {
  test.setTimeout(60_000);
  // Deux contextes isolent les cookies et les connexions Socket.IO des agents.
  const direction = await browser.newContext();
  const policier = await browser.newContext();

  try {
    const pageDirection = await direction.newPage();
    const pagePolicier = await policier.newPage();
    const message = `Test E2E temps réel ${Date.now()}`;

    await Promise.all([
      connecter(pageDirection, 'SM-002', 'Alpha2026!'),
      connecter(pagePolicier, 'PL-004', 'Alpha2026!'),
    ]);

    await expect(pagePolicier.getByRole('status').filter({ hasText: 'Temps réel connecté' })).toBeVisible();

    await pageDirection.getByRole('link', { name: 'Alertes' }).click();
    await pageDirection.getByLabel('Message').fill(message);
    await pageDirection.getByRole('button', { name: 'Diffuser', exact: true }).click();

    await expect(pageDirection.getByText('Diffusé à tous les agents connectés.')).toBeVisible();
    await expect(pagePolicier.getByText(message, { exact: true })).toBeVisible({ timeout: 15_000 });

    // Vérifie aussi le refus serveur, même si le menu masque l’annuaire au policier.
    const refus = await policier.request.get(new URL('/api/users', pagePolicier.url()).toString());
    expect(refus.status()).toBe(403);
  } finally {
    await Promise.all([direction.close(), policier.close()]);
  }
});
