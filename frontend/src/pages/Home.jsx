import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as api from '../api.js';
import { useAuth } from '../composants/AuthContext.js';
import useDashboardData from '../hooks/useDashboardData.js';
import { estAuMoins } from '../agents.js';
import {
  IconeRecherche, IconeCloche, IconeSirene, IconeAjoutPersonne, IconeCoche, IconeMegaphone,
} from '../composants/Icones.jsx';
import '../styles/home.css';

const ICONES_ACTIVITE = {
  alerte: IconeSirene,
  ajout: IconeAjoutPersonne,
  classee: IconeCoche,
};

export default function Home() {
  const { utilisateur } = useAuth();
  const { erreur, chargement, stats, activites, dernierCommunique, alerteUrgente, notifications } = useDashboardData();
  const navigate = useNavigate();
  const [recherche, setRecherche] = useState('');
  const [resultats, setResultats] = useState([]);
  const [rechercheErreur, setRechercheErreur] = useState('');

  useEffect(() => {
    const terme = recherche.trim();
    if (!terme) {
      setResultats([]);
      setRechercheErreur('');
      return undefined;
    }
    let actif = true;
    const minuterie = window.setTimeout(() => {
      api.listerCriminels({ q: terme, limit: 5 })
        .then((resultat) => actif && setResultats(resultat.data))
        .catch((err) => actif && setRechercheErreur(err.message));
    }, 250);
    return () => {
      actif = false;
      window.clearTimeout(minuterie);
    };
  }, [recherche]);

  // La recherche ouvre le registre filtré sur ce nom
  function rechercher(e) {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q').trim();
    navigate(q ? `/personnes-recherchees?q=${encodeURIComponent(q)}` : '/personnes-recherchees');
  }

  return (
    <>
      <header className="entete">
        <div>
          <h1>Tableau de bord</h1>
          <p className="entete-sous-titre">
          Matricule {utilisateur?.badge_number ?? '—'} · CrimeTracker
          </p>
        </div>
        <div className="entete-actions">
          <form className="recherche recherche-accueil" role="search" onSubmit={rechercher}>
            <IconeRecherche taille={15} />
            <input name="q" type="search" placeholder="Rechercher une fiche…" aria-label="Rechercher une fiche" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
            {recherche && (
              <ul className="recherche-resultats" role="listbox">
                {resultats.map((dossier) => (
                  <li key={dossier.id}>
                    <button type="button" onClick={() => navigate(`/personnes-recherchees/${dossier.id}`)}>
                      <strong>{dossier.first_name} {dossier.last_name}</strong>
                      <small>{dossier.status}</small>
                    </button>
                  </li>
                ))}
                {!rechercheErreur && resultats.length === 0 && <li className="recherche-aucun">Aucun dossier trouvé.</li>}
                {rechercheErreur && <li className="recherche-aucun erreur-texte">{rechercheErreur}</li>}
              </ul>
            )}
          </form>
          <Link to="/alertes" className="cloche" aria-label={`${notifications} alertes urgentes aujourd'hui`}>
            <IconeCloche taille={17} />
            {notifications > 0 && <span className="cloche-pastille">{notifications}</span>}
          </Link>
        </div>
      </header>

      <div className="page">
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        {alerteUrgente && (
          <Link to="/alertes" className="accueil-alerte" role="alert">
            <IconeSirene taille={18} />
            {/* Un long message est coupé à 3 lignes : il se lit en entier sur la page Alertes */}
            <span className="accueil-alerte-texte" title={alerteUrgente.message}><strong>Urgent</strong> {alerteUrgente.message}</span>
            <small>{alerteUrgente.heure}</small>
          </Link>
        )}

        <section className="cartes-stats">
          {stats.map((s) => (
            <article key={s.libelle} className="carte carte-stat" aria-busy={s.valeur === null}>
              {/* « … » comme dans Statistiques : jamais un faux « 0 » pendant le chargement */}
              <strong className={s.ton ? `ton-${s.ton}` : undefined}>{s.valeur ?? '…'}</strong>
              <span>{s.libelle}</span>
            </article>
          ))}
        </section>

        <div className="grille">
          <section>
            <div className="section-titre">
              <h2>Activité récente</h2>
              <Link to="/personnes-recherchees">Tout voir</Link>
            </div>
            <ul className="carte activites">
              {/* Pendant le chargement, pas de faux « Aucune activité » (essai du 27 novembre) */}
              {activites.length === 0 && (
                <li className="activite vide">{chargement ? 'Chargement de l\'activité…' : 'Aucune activité pour l\'instant.'}</li>
              )}
              {activites.map((a) => {
                const Icone = ICONES_ACTIVITE[a.type] ?? IconeSirene;
                return (
                  <li key={a.id} className="activite">
                    <span className={`activite-icone activite-${a.type}`}><Icone taille={16} /></span>
                    <div>
                      <strong>{a.titre}</strong>
                      <small>{a.auteur} · {a.quand}</small>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <aside>
            <div className="section-titre"><h2>Actions rapides</h2></div>
            <div className="actions">
              <Link to="/personnes-recherchees/nouvelle" className="action action-principale">
                <IconeAjoutPersonne taille={17} /> Nouvelle fiche
              </Link>
              {/* Tous les agents diffusent des alertes (C43, #202); le communiqué reste aux superviseurs et à la direction */}
              <Link to="/alertes" className="action">
                <IconeSirene taille={17} /> Diffuser une alerte
              </Link>
              {estAuMoins(utilisateur, 'superviseur') && (
                <Link to="/communiques" className="action">
                  <IconeMegaphone taille={17} /> Diffuser un communiqué
                </Link>
              )}
            </div>

            <div className="section-titre"><h2>Dernier communiqué</h2></div>
            {dernierCommunique ? (
              <article className={`carte communique${dernierCommunique.prioritaire ? ' prioritaire' : ''}`}>
                {dernierCommunique.prioritaire && <span className="etiquette">Prioritaire</span>}
                <strong>{dernierCommunique.titre}</strong>
                <small>{dernierCommunique.auteur} · {dernierCommunique.heure}</small>
              </article>
            ) : (
              <article className="carte communique"><small>Aucun communiqué diffusé.</small></article>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
