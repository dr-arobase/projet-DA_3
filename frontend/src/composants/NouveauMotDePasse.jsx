import { useState } from 'react';
import * as api from '../api.js';
import { useAuth } from './AuthContext.js';
import { IconeBouclier, IconeCadenas, IconeChevron } from './Icones.jsx';
import '../styles/auth.css';

const MIN = 8; // même règle que l'API (MIN_PASSWORD_LENGTH)

// Mot de passe oublié : l'agent s'est connecté avec le mot de passe temporaire donné par son superviseur.
// Avant toute autre page, il en choisit un nouveau (l'API refuse le reste : MOT_DE_PASSE_A_CHANGER).
export default function NouveauMotDePasse() {
  const { utilisateur, mettreAJourUtilisateur, seDeconnecter } = useAuth();
  const [temporaire, setTemporaire] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  async function soumettre(e) {
    e.preventDefault();
    if (!temporaire || !nouveau) return setErreur('Remplissez les trois champs.');
    if (nouveau.length < MIN) return setErreur(`Le nouveau mot de passe doit contenir au moins ${MIN} caractères.`);
    if (nouveau !== confirmation) return setErreur('La confirmation ne correspond pas au nouveau mot de passe.');
    if (nouveau === temporaire) return setErreur('Choisissez un mot de passe différent du mot de passe temporaire.');
    setEnCours(true);
    setErreur('');
    try {
      await api.changerMotDePasse(temporaire, nouveau);
      mettreAJourUtilisateur({ ...utilisateur, mdp_temporaire: false });
    } catch (err) {
      setErreur(err.message);
      setEnCours(false);
    }
  }

  return (
    <div className="auth">
      <section className="auth-vitrine" aria-hidden="true">
        <div className="auth-marque">
          <span className="logo-carre"><IconeBouclier /></span>
          <strong>CrimeTracker</strong>
        </div>
      </section>

      <section className="auth-panneau">
        <form className="auth-formulaire" onSubmit={soumettre} noValidate>
          <h1 className="auth-titre-formulaire">Choisissez votre mot de passe</h1>
          <p className="auth-sous-titre">
            Votre mot de passe a été réinitialisé. Entrez le mot de passe temporaire reçu, puis choisissez-en un
            nouveau ({MIN} caractères au moins) : lui seul vous permettra de vous connecter ensuite.
          </p>

          <label htmlFor="mdp-temporaire">Mot de passe temporaire</label>
          <div className="champ">
            <IconeCadenas taille={16} />
            <input id="mdp-temporaire" type="password" autoComplete="current-password" autoFocus
              value={temporaire} onChange={(e) => setTemporaire(e.target.value)} />
          </div>

          <label htmlFor="mdp-nouveau">Nouveau mot de passe</label>
          <div className="champ">
            <IconeCadenas taille={16} />
            <input id="mdp-nouveau" type="password" autoComplete="new-password" minLength={MIN}
              value={nouveau} onChange={(e) => setNouveau(e.target.value)} />
          </div>

          <label htmlFor="mdp-confirmation">Confirmer le nouveau mot de passe</label>
          <div className="champ">
            <IconeCadenas taille={16} />
            <input id="mdp-confirmation" type="password" autoComplete="new-password"
              value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
          </div>

          {erreur && <p className="auth-erreur" role="alert">{erreur}</p>}

          <button type="submit" className="bouton-principal" disabled={enCours}>
            {enCours ? 'Enregistrement…' : 'Enregistrer et continuer'}
            {!enCours && <IconeChevron taille={16} />}
          </button>
          <button type="button" className="bouton-lien" onClick={seDeconnecter}>Se déconnecter</button>
        </form>
      </section>
    </div>
  );
}
