import { expect, test } from '@playwright/test';

async function connecter(page, matricule, motDePasse) {
  await page.goto('/connexion');
  await page.getByLabel('Matricule').fill(matricule);
  await page.getByLabel('Mot de passe').fill(motDePasse);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  // Pas le menu latéral : il est masqué sur téléphone
  await expect(page).not.toHaveURL(/\/connexion/);
}

// Appel direct à l'API avec les mêmes en-têtes que le frontend (origine et jeton CSRF)
async function entetesApi(page, baseURL) {
  const cookies = await page.context().cookies();
  const csrf = cookies.find((cookie) => cookie.name === 'crimetracker_csrf');
  return { Origin: baseURL, 'X-CSRF-Token': decodeURIComponent(csrf.value) };
}

async function deconnecter(page) {
  await page.locator('.profil-bouton').click();
  await page.getByRole('menuitem', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/connexion$/);
}

test('deux sessions reçoivent une alerte en direct et un policier se voit refuser l’annuaire', async ({ browser }) => {
  test.setTimeout(60_000);
  const direction = await browser.newContext();
  const policier = await browser.newContext();
  try {
    const pageDirection = await direction.newPage();
    const pagePolicier = await policier.newPage();
    const message = `Test E2E temps réel ${Date.now()}`;
    await Promise.all([connecter(pageDirection, 'SM-002', 'Alpha2026!'), connecter(pagePolicier, 'PL-004', 'Alpha2026!')]);
    await expect(pagePolicier.getByRole('status').filter({ hasText: 'Temps réel connecté' })).toBeVisible();
    await pageDirection.getByRole('link', { name: 'Alertes', exact: true }).click();
    await pageDirection.getByRole('textbox', { name: 'Message' }).fill(message);
    await pageDirection.getByRole('button', { name: 'Diffuser', exact: true }).click();
    await expect(pageDirection.getByText('Diffusé à tous les agents connectés.')).toBeVisible();
    await expect(pagePolicier.locator('.notification-message', { hasText: message })).toBeVisible({ timeout: 15_000 });
    expect((await policier.request.get('/api/users')).status()).toBe(403);
  } finally { await Promise.all([direction.close(), policier.close()]); }
});

test('la présence des deux navigateurs est visible dans l’annuaire', async ({ browser }) => {
  const direction = await browser.newContext();
  const policier = await browser.newContext();
  try {
    const pageDirection = await direction.newPage();
    const pagePolicier = await policier.newPage();
    await Promise.all([connecter(pageDirection, 'SM-002', 'Alpha2026!'), connecter(pagePolicier, 'PL-004', 'Alpha2026!')]);
    await expect(pageDirection.getByRole('status').filter({ hasText: 'Temps réel connecté' })).toBeVisible();
    await expect(pagePolicier.getByRole('status').filter({ hasText: 'Temps réel connecté' })).toBeVisible();
    await pageDirection.goto('/annuaire');
    await expect(pageDirection.getByRole('heading', { name: 'Connectés maintenant' })).toBeVisible();
    const ligne = pageDirection.getByRole('row').filter({ hasText: 'Michael Fortin' });
    await expect(ligne.getByText('En ligne', { exact: true })).toBeVisible({ timeout: 15_000 });
  } finally { await Promise.all([direction.close(), policier.close()]); }
});

test('un conflit de modification est refusé avec une version périmée', async ({ page, baseURL }) => {
  await connecter(page, 'SM-002', 'Alpha2026!');
  const headers = await entetesApi(page, baseURL);
  const creation = await page.request.post('/api/criminals', { headers, data: {
    first_name: 'E2E', last_name: `Conflit-${Date.now()}`, date_of_birth: '1990-01-01',
    nationality: 'Canadienne', status: 'recherche', description: 'Dossier de test Playwright', crimes: 'Test E45-E50',
  } });
  expect(creation.status()).toBe(201);
  const { criminal } = await creation.json();
  try {
    const [premiere, seconde] = await Promise.all([
      page.request.patch(`/api/criminals/${criminal.id}/status`, { headers, data: { status: 'capture', version: criminal.version } }),
      page.request.patch(`/api/criminals/${criminal.id}/status`, { headers, data: { status: 'libere', version: criminal.version } }),
    ]);
    expect([premiere.status(), seconde.status()].sort()).toEqual([200, 409]);
    const conflit = premiere.status() === 409 ? premiere : seconde;
    const donnees = await conflit.json();
    expect(donnees.message).toContain('modifié entre-temps');
    expect(donnees.criminal.version).toBe(criminal.version + 1);
  } finally { await page.request.delete(`/api/criminals/${criminal.id}`, { headers }); }
});

test('un message privé arrive en direct dans le second navigateur', async ({ browser }) => {
  const direction = await browser.newContext();
  const policier = await browser.newContext();
  try {
    const pageDirection = await direction.newPage();
    const pagePolicier = await policier.newPage();
    await Promise.all([connecter(pageDirection, 'PO-001', 'Alpha2026!'), connecter(pagePolicier, 'PL-004', 'Alpha2026!')]);
    const contacts = await pageDirection.request.get('/api/messages/contacts');
    expect(contacts.ok()).toBeTruthy();
    const agents = await contacts.json();
    const destinataire = agents.find((agent) => agent.badge_number === 'PL-004');
    expect(destinataire).toBeTruthy();
    const contactsPolicier = await (await policier.request.get('/api/messages/contacts')).json();
    const expediteur = contactsPolicier.find((agent) => agent.badge_number === 'PO-001');
    expect(expediteur).toBeTruthy();
    const message = `Message E45-E50 ${Date.now()}`;
    await Promise.all([pageDirection.goto(`/messagerie?avec=${destinataire.id}`), pagePolicier.goto(`/messagerie?avec=${expediteur.id}`)]);
    await expect(pageDirection.getByRole('heading', { name: 'Messagerie' })).toBeVisible();
    await expect(pagePolicier.getByRole('heading', { name: 'Messagerie' })).toBeVisible();
    await pageDirection.locator('textarea[aria-label^="Message à"]').fill(message);
    await pageDirection.getByRole('button', { name: 'Envoyer', exact: true }).click();
    await expect(pagePolicier.getByText(message, { exact: true })).toBeVisible({ timeout: 15_000 });
  } finally { await Promise.all([direction.close(), policier.close()]); }
});

test('les actions réservées restent refusées à un policier', async ({ page }) => {
  await connecter(page, 'PL-004', 'Alpha2026!');
  await page.goto('/utilisateurs');
  await expect(page.getByRole('heading', { name: 'Accès réservé' })).toBeVisible();
  await expect(page.getByText('réservée aux superviseurs et à la direction')).toBeVisible();
  expect((await page.request.get('/api/users')).status()).toBe(403);
});

test('connexion, déconnexion et protection des pages sont respectées', async ({ page }) => {
  await page.goto('/personnes-recherchees');
  await expect(page).toHaveURL(/\/connexion$/);
  await connecter(page, 'PL-004', 'Alpha2026!');
  await deconnecter(page);
  await page.goto('/personnes-recherchees');
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible();
});

test('l’interface reste utilisable à 375 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await connecter(page, 'PL-004', 'Alpha2026!');
  await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible();
  await page.goto('/messagerie');
  await expect(page.getByRole('heading', { name: 'Messagerie' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= 375)).toBeTruthy();
});
