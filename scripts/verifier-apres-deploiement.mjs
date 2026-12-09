/**
 * Vérification synthétique d'une mise en ligne : frontend, connexion, session et Socket.IO.
 * Variables : SITE_URL, POST_DEPLOY_BADGE et POST_DEPLOY_PASSWORD.
 */
import { io } from '../backend/node_modules/socket.io-client/build/esm/index.js';

const site = (process.env.SITE_URL || 'https://crimetracker-da3.westus2.cloudapp.azure.com').replace(/\/$/, '');
const badge = process.env.POST_DEPLOY_BADGE;
const password = process.env.POST_DEPLOY_PASSWORD;

if (!badge || !password) {
  throw new Error('POST_DEPLOY_BADGE et POST_DEPLOY_PASSWORD doivent être définis pour le contrôle post-déploiement.');
}

const obtenir = async (url, options) => {
  const response = await fetch(`${site}${url}`, options);
  const texte = await response.text();
  return { response, texte };
};

const page = await obtenir('/');
if (!page.response.ok || !page.texte.includes('<div id="root">')) {
  throw new Error(`Frontend indisponible : HTTP ${page.response.status}`);
}
console.log(`Frontend : HTTP ${page.response.status}`);

const connexion = await obtenir('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ badge_number: badge, password }),
});
if (connexion.response.status !== 200) {
  throw new Error(`Connexion impossible : HTTP ${connexion.response.status}`);
}
const cookies = connexion.response.headers.getSetCookie?.() ?? [];
const session = cookies.find((cookie) => cookie.startsWith('crimetracker_session='))?.split(';', 1)[0];
if (!session) throw new Error('La connexion n’a pas fourni de cookie de session. Le compte exige peut-être la 2FA.');
console.log('Connexion : OK');

const profil = await obtenir('/api/auth/me', { headers: { Cookie: session } });
if (profil.response.status !== 200) throw new Error(`Session invalide sur /api/auth/me : HTTP ${profil.response.status}`);
console.log('/api/auth/me : HTTP 200');

await new Promise((resolve, reject) => {
  const socket = io(site, {
    extraHeaders: { Cookie: session },
    transports: ['websocket'],
    reconnection: false,
    timeout: 10_000,
  });
  const terminer = (erreur) => {
    socket.close();
    if (erreur) reject(erreur); else resolve();
  };
  socket.once('connect', () => terminer());
  socket.once('connect_error', (error) => terminer(new Error(`Socket.IO indisponible : ${error.message}`)));
});
console.log('Socket.IO : connexion authentifiée OK');
