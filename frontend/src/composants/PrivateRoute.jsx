import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.js';
import NouveauMotDePasse from './NouveauMotDePasse.jsx';

// Redirige vers /connexion si aucun jeton n'est présent
export default function PrivateRoute() {
  const { estConnecte, utilisateur } = useAuth();
  const location = useLocation();

  if (!estConnecte) {
    return <Navigate to="/connexion" replace state={{ depuis: location.pathname }} />;
  }
  // Mot de passe temporaire : l'agent en choisit un nouveau avant toute autre page
  if (utilisateur?.mdp_temporaire) return <NouveauMotDePasse />;
  return <Outlet />;
}
