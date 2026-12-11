/**
 * Test de charge léger Socket.IO : 20 clients, une alerte diffusée à tous,
 * comptage des erreurs et mesure RSS avant/après.
 * Usage : BASE_URL=http://localhost:3000 SOCKET_TOKEN=... npm run test:charge
 */
import { io } from 'socket.io-client';

const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const token = process.env.SOCKET_TOKEN;
const nombre = Number(process.env.SOCKET_CLIENTS || 20);
const timeoutMs = Number(process.env.SOCKET_TIMEOUT_MS || 10_000);

if (!token) throw new Error('SOCKET_TOKEN doit contenir un JWT d’un compte actif.');
if (!Number.isInteger(nombre) || nombre < 1) throw new Error('SOCKET_CLIENTS doit être un entier positif.');

const clients = [];
const erreurs = [];
const rssAvant = process.memoryUsage().rss;

const attendreConnexion = (socket, index) => new Promise((resolve, reject) => {
  const minuterie = setTimeout(() => reject(new Error(`client ${index + 1}: délai de connexion dépassé`)), timeoutMs);
  socket.once('connect', () => { clearTimeout(minuterie); resolve(); });
  socket.once('connect_error', (error) => {
    clearTimeout(minuterie);
    reject(new Error(`client ${index + 1}: ${error.message}`));
  });
});

for (let index = 0; index < nombre; index += 1) {
  const socket = io(baseUrl, {
    auth: { token },
    transports: ['websocket'],
    reconnection: false,
    timeout: timeoutMs,
    autoConnect: false,
  });
  clients.push(socket);
  socket.on('connect_error', (error) => erreurs.push(`client ${index + 1}: ${error.message}`));
  socket.on('error', (error) => erreurs.push(`client ${index + 1}: ${error.message || error}`));
}

try {
  const connexions = clients.map((socket, index) => {
    const attente = attendreConnexion(socket, index);
    socket.connect();
    return attente;
  });
  await Promise.all(connexions);
  console.log(`${nombre} connexions Socket.IO ouvertes.`);

  const alertResponse = await fetch(`${baseUrl}/api/alerts`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ severity: 'urgent', message: `Test de charge ${new Date().toISOString()}` }),
  });
  if (!alertResponse.ok) throw new Error(`diffusion d’alerte refusée : HTTP ${alertResponse.status}`);

  await new Promise((resolve) => setTimeout(resolve, 500));
  const rssApres = process.memoryUsage().rss;
  console.log(`Alerte diffusée à ${nombre} clients.`);
  console.log(`RSS : ${(rssAvant / 1024 / 1024).toFixed(1)} Mo avant, ${(rssApres / 1024 / 1024).toFixed(1)} Mo après.`);
  if (erreurs.length) throw new Error(erreurs.join('; '));
} finally {
  clients.forEach((socket) => socket.close());
}
