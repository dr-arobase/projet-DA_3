// Appels audio et vidéo à deux (#56).
// Le serveur ne fait que relayer la signalisation WebRTC (invitation, réponse, offre, candidats ICE)
// entre deux agents connectés. Le son et l'image passent directement d'un navigateur à l'autre :
// ils ne transitent jamais par le serveur et ne sont pas enregistrés.
//
// Appeler un agent hors ligne : l'invitation attend DUREE_SONNERIE ; s'il se connecte entre-temps,
// ça sonne chez lui. Un appel qui finit sans réponse laisse un message « Appel manqué » (laisserAppelManque).

const MAX_SDP = 20000; // une description de session fait quelques milliers de caractères
const MAX_CANDIDAT = 1000;
const RAISONS_REFUS = ['refuse', 'occupe', 'sans-reponse'];
export const DUREE_SONNERIE = 30 * 1000; // comme la sonnerie côté navigateur

// Invitations et appels acceptés gardent leur paire d'agents pour contrôler chaque événement.
// En mémoire : un redémarrage du serveur coupe de toute façon les appels en cours.
const invitations = new Map();

// Un agent vient de se connecter : les appels qui lui sont destinés et sonnent encore lui parviennent
export function livrerAppelsEnAttente(userId, envoyerA, maintenant = Date.now()) {
  for (const [callId, i] of invitations) {
    if (!i.accepted && i.to === userId && i.expire > maintenant) {
      envoyerA(userId, 'call:incoming', { callId, video: i.video, from: i.from });
    }
  }
}

// Pour les tests
export function oublierInvitations() { invitations.clear(); }

const lireId = (valeur) => {
  const id = Number(valeur);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Identifiant d'appel choisi par l'appelant (crypto.randomUUID côté navigateur)
const lireCallId = (valeur) => (typeof valeur === 'string' && /^[\w-]{8,64}$/.test(valeur) ? valeur : null);

// Ne garde d'un message de signalisation que ce que WebRTC attend ; null s'il est invalide
export function nettoyerSignal(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.type === 'offer' || data.type === 'answer') {
    if (typeof data.sdp !== 'string' || data.sdp.length === 0 || data.sdp.length > MAX_SDP) return null;
    return { type: data.type, sdp: data.sdp };
  }
  const c = data.candidate;
  if (c && typeof c === 'object' && typeof c.candidate === 'string' && c.candidate.length <= MAX_CANDIDAT) {
    return {
      candidate: {
        candidate: c.candidate,
        sdpMid: typeof c.sdpMid === 'string' ? c.sdpMid.slice(0, 64) : null,
        sdpMLineIndex: Number.isInteger(c.sdpMLineIndex) ? c.sdpMLineIndex : null,
      },
    };
  }
  return null;
}

// estConnecte(id) : l'agent a au moins un onglet ouvert ; envoyerA(id, événement, données) : à tous ses onglets
export function registerCallHandlers(socket, { estConnecte, envoyerA, laisserAppelManque = () => {} }) {
  const moi = socket.user;
  const repondre = (ack, resultat) => { if (typeof ack === 'function') ack(resultat); };

  // Seul le couple associé au callId peut échanger la signalisation ou terminer l'appel.
  const clore = (callId, manque) => {
    const i = invitations.get(callId);
    if (!i) return;
    clearTimeout(i.timer);
    invitations.delete(callId);
    if (manque && !i.accepted) {
      Promise.resolve()
        .then(() => laisserAppelManque({ fromId: i.from.id, toId: i.to, video: i.video }))
        .catch((err) => console.error('Appel manqué non enregistré :', err));
    }
  };

  socket.on('call:invite', (payload, ack) => {
    const callId = lireCallId(payload?.callId);
    const to = lireId(payload?.to);
    if (!callId || !to || to === moi.id) return repondre(ack, { error: 'Appel invalide' });

    // Une invitation à la fois vers le même agent : pas de rafale d'« appels manqués »
    const maintenant = Date.now();
    const dejaEnCours = [...invitations.values()].some((i) =>
      i.from.id === moi.id && i.to === to && (i.accepted || i.expire > maintenant));
    if (dejaEnCours || invitations.has(callId)) return repondre(ack, { error: 'Un appel vers cet agent est déjà en cours' });

    const video = payload.video === true;
    const from = { id: moi.id, badge_number: moi.badge_number };
    const invitation = { from, to, video, expire: Date.now() + DUREE_SONNERIE, accepted: false };
    invitations.set(callId, invitation);
    // Filet de sécurité : sans nouvelles de l'appelant (onglet fermé), l'invitation finit en appel manqué
    invitation.timer = setTimeout(() => clore(callId, true), DUREE_SONNERIE + 5000);
    invitation.timer.unref?.();

    // Hors ligne : ça sonnera s'il se connecte avant la fin de la sonnerie
    if (!estConnecte(to)) return repondre(ack, { ok: true, horsLigne: true });
    envoyerA(to, 'call:incoming', { callId, video, from });
    return repondre(ack, { ok: true });
  });

  socket.on('call:accept', (payload) => {
    const callId = lireCallId(payload?.callId);
    const invitation = callId && invitations.get(callId);
    if (!invitation || invitation.accepted || invitation.to !== moi.id || invitation.expire <= Date.now()) return;

    invitation.accepted = true;
    clearTimeout(invitation.timer);
    envoyerA(invitation.from.id, 'call:accept', { callId, from: moi.id });
    // L'appel a été pris dans un onglet : les autres onglets de l'appelé arrêtent de sonner.
    socket.to(`agent:${moi.id}`).emit('call:handled', { callId });
  });

  socket.on('call:refuse', (payload) => {
    const callId = lireCallId(payload?.callId);
    const invitation = callId && invitations.get(callId);
    if (!invitation || invitation.accepted || invitation.to !== moi.id) return;

    const reason = RAISONS_REFUS.includes(payload.reason) ? payload.reason : 'refuse';
    clore(callId, reason !== 'refuse');
    envoyerA(invitation.from.id, 'call:refuse', { callId, from: moi.id, reason });
  });

  socket.on('call:end', (payload) => {
    const callId = lireCallId(payload?.callId);
    const invitation = callId && invitations.get(callId);
    if (!invitation) return;

    const estAppelant = invitation.from.id === moi.id;
    const estAppelee = invitation.to === moi.id;
    if (!estAppelant && !(invitation.accepted && estAppelee)) return;

    const to = estAppelant ? invitation.to : invitation.from.id;
    clore(callId, !invitation.accepted);
    if (estConnecte(to)) envoyerA(to, 'call:end', { callId, from: moi.id });
  });

  // Offre, réponse et candidats ICE, validés puis relayés tels quels à l'autre agent
  socket.on('call:signal', (payload) => {
    const callId = lireCallId(payload?.callId);
    const invitation = callId && invitations.get(callId);
    if (!invitation?.accepted) return;
    const to = invitation.from.id === moi.id
      ? invitation.to
      : invitation.to === moi.id
        ? invitation.from.id
        : null;
    if (!to || payload.to !== to || !estConnecte(to)) return;
    const data = nettoyerSignal(payload?.data);
    if (!data) return;
    envoyerA(to, 'call:signal', { callId, from: moi.id, data });
  });
}
