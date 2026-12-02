import { useEffect, useState, useCallback } from 'react';
import { AuthContext } from './AuthContext.js';
import * as api from '../api.js';
import { lireSession, enregistrerSession, mettreAJourSession, effacerSession } from '../session.js';

export default function AuthProvider({ children }) {
  // L'utilisateur mémorisé permet d'afficher l'interface tout de suite ;
  // le cookie de session reste la seule preuve de connexion côté serveur.
  const [utilisateur, setUtilisateur] = useState(lireSession);

  // Au chargement, on vérifie que le cookie est encore valide
  useEffect(() => {
    if (!lireSession()) return;
    api.moi()
      .then(({ user }) => mettreAJourUtilisateur(user))
      .catch((err) => {
        // 401 : pas de cookie ou compte inactif ; 403 : jeton expiré ou invalide
        if (err.status === 401 || err.status === 403) {
          effacerSession();
          setUtilisateur(null);
        }
      });
  }, []);

  // Le cookie de session est commun à tous les onglets : se connecter avec un autre compte dans un
  // autre onglet change l'agent pour le serveur, mais cet onglet-ci affichait encore l'ancien nom
  // (« Vous » sur le mauvais compte, rapport de tests du 27 novembre). Quand l'onglet redevient
  // visible, on redemande au serveur qui est connecté, et on suit sa réponse.
  const idAffiche = utilisateur?.id;
  useEffect(() => {
    if (!idAffiche) return undefined;
    const verifier = () => {
      if (document.visibilityState !== 'visible') return;
      api.moi()
        .then(({ user }) => { if (user?.id !== idAffiche) mettreAJourUtilisateur(user); })
        .catch((err) => {
          if (err.status === 401 || err.status === 403) {
            effacerSession();
            setUtilisateur(null);
          }
        });
    };
    document.addEventListener('visibilitychange', verifier);
    window.addEventListener('focus', verifier);
    return () => {
      document.removeEventListener('visibilitychange', verifier);
      window.removeEventListener('focus', verifier);
    };
  }, [idAffiche]);

  // Une session ouverte avant la réinitialisation du mot de passe : l'API répond MOT_DE_PASSE_A_CHANGER,
  // on relit le profil (mdp_temporaire) et l'écran de changement s'affiche à la place de l'application.
  useEffect(() => {
    const relire = () => api.moi().then(({ user }) => mettreAJourUtilisateur(user)).catch(() => {});
    window.addEventListener('crimetracker:mot-de-passe-a-changer', relire);
    return () => window.removeEventListener('crimetracker:mot-de-passe-a-changer', relire);
  }, []);

  // Retourne { deuxFacteurs: true } quand le code de double authentification est demandé :
  // le serveur n'a pas encore posé de session.
  async function seConnecter(matricule, motDePasse, seSouvenir) {
    const reponse = await api.connexion(matricule, motDePasse, seSouvenir);
    if (reponse.deuxFacteurs) return { deuxFacteurs: true };
    enregistrerSession(reponse.user, seSouvenir);
    setUtilisateur(reponse.user);
    return reponse.user;
  }

  // Deuxième étape : le code de l'application (ou un code de secours) ouvre la session
  async function verifierCode(code, seSouvenir = false) {
    const { user } = await api.verifierCodeConnexion(code);
    enregistrerSession(user, seSouvenir);
    setUtilisateur(user);
    return user;
  }

  // Retour de GitHub : le serveur a déjà posé le cookie de session, on lit le profil
  const terminerConnexionGithub = useCallback(async () => {
    const { user } = await api.moi();
    enregistrerSession(user, false);
    setUtilisateur(user);
    return user;
  }, [setUtilisateur]);

  // Le profil a changé côté serveur (photo, etc.) : on garde l'interface et la session à jour
  function mettreAJourUtilisateur(user) {
    mettreAJourSession(user);
    setUtilisateur(user);
  }

  async function seDeconnecter() {
    try {
      await api.deconnexion();
    } catch {
      // On oublie l'utilisateur côté client même si le serveur ne répond pas
    }
    effacerSession();
    setUtilisateur(null);
  }

  const valeur = {
    utilisateur,
    estConnecte: Boolean(utilisateur),
    seConnecter,
    verifierCode,
    terminerConnexionGithub,
    seDeconnecter,
    mettreAJourUtilisateur,
  };

  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}
