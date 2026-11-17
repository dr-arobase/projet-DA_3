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

<<<<<<< HEAD
  async function seConnecter(matricule, motDePasse, seSouvenir) {
    const { user } = await api.connexion(matricule, motDePasse, seSouvenir);
=======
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
>>>>>>> 1770934527a33a2e8cb7113b956426b615134b65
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
<<<<<<< HEAD
=======
    verifierCode,
>>>>>>> 1770934527a33a2e8cb7113b956426b615134b65
    terminerConnexionGithub,
    seDeconnecter,
    mettreAJourUtilisateur,
  };

  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}
