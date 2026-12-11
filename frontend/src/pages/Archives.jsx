import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as api from '../api.js';
import { useAuth } from '../composants/AuthContext.js';
import { estAuMoins } from '../agents.js';
import { nomComplet, formaterDate, LIBELLES_STATUT } from '../registre.js';
import ElementDiffusion from '../composants/ElementDiffusion.jsx';
import '../styles/registre.css';
import '../styles/pages.css';

const ONGLETS = [
  ['dossiers', 'Dossiers'],
  ['alertes', 'Alertes'],
  ['communiques', 'Communiqués'],
  ['groupes', 'Groupes'],
];

export default function Archives() {
  const { utilisateur } = useAuth();
  const [params, setParams] = useSearchParams();
  const onglet = ONGLETS.some(([id]) => id === params.get('onglet')) ? params.get('onglet') : 'dossiers';
  const [contenu, setContenu] = useState({ dossiers: [], alertes: [], communiques: [], groupes: [] });
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      const [dossiers, alertes, communiques, groupes] = await Promise.all([
        api.listerCriminels({ archived: 'true', limit: 100 }),
        api.listerAlertes({ archived: 'true', severity: 'urgent', limit: 100 }),
        api.listerAlertes({ archived: 'true', severity: 'info', limit: 100 }),
        api.listerGroupes({ archived: 'true' }),
      ]);
      setContenu({ dossiers: dossiers.data, alertes: alertes.data, communiques: communiques.data, groupes });
      setErreur('');
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  if (!estAuMoins(utilisateur, 'superviseur')) {
    return <div className="page pages-introuvable"><p className="pages-sur-titre">ACCÈS REFUSÉ</p><h1>Archives</h1><p>Les archives sont réservées aux superviseurs et à la direction.</p></div>;
  }

  async function restaurer(type, element) {
    try {
      if (type === 'dossiers') await api.reactiverCriminel(element.id);
      if (type === 'alertes' || type === 'communiques') await api.remettreAlerte(element.id);
      if (type === 'groupes') await api.reactiverGroupe(element.id);
      setContenu((actuel) => ({ ...actuel, [type]: actuel[type].filter((item) => item.id !== element.id) }));
    } catch (err) {
      setErreur(err.message);
    }
  }

  const liste = contenu[onglet];
  return (
    <>
      <header className="entete-registre">
        <div><h1>Archives</h1><p>Dossiers, diffusions et groupes archivés</p></div>
      </header>
      <div className="page pages-colonne">
        <div className="diffusion-vues archives-onglets" role="tablist" aria-label="Type d’archives">
          {ONGLETS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={onglet === id} onClick={() => setParams({ onglet: id })}>
              {label} <span>({contenu[id].length})</span>
            </button>
          ))}
        </div>
        {erreur && <p className="registre-message erreur" role="alert">{erreur}</p>}
        {chargement && <p className="carte pages-vide">Chargement…</p>}
        {!chargement && (onglet === 'alertes' || onglet === 'communiques') && (
          <ul className="pages-fil">
            {liste.map((a) => <ElementDiffusion key={a.id} diffusion={a} utilisateur={utilisateur} onChange={() => {}} onRetiree={() => {}} onRemise={() => restaurer(onglet, a)} />)}
            {liste.length === 0 && <li className="carte pages-vide">Aucune archive dans cette catégorie.</li>}
          </ul>
        )}
        {!chargement && onglet === 'dossiers' && (
          <div className="carte registre-tableau-cadre registre-cartes-mobile"><table className="registre-tableau"><thead><tr><th>Nom</th><th>Statut</th><th>Archivé</th><th>Action</th></tr></thead><tbody>
            {liste.map((d) => <tr key={d.id}><td><strong>{nomComplet(d)}</strong>{d.crimes && <small>{d.crimes}</small>}</td><td>{LIBELLES_STATUT[d.status] ?? d.status}</td><td>{formaterDate(d.archived_at)}{d.archived_by && <small>par {d.archived_by}</small>}</td><td><button type="button" className="registre-lien" onClick={() => restaurer(onglet, d)}>Réactiver</button></td></tr>)}
            {liste.length === 0 && <tr className="registre-vide"><td colSpan="4">Aucun dossier archivé.</td></tr>}
          </tbody></table></div>
        )}
        {!chargement && onglet === 'groupes' && (
          <ul className="archives-groupes">
            {liste.map((g) => <li className="carte" key={g.id}><strong>{g.name}</strong><small>Archivé le {formaterDate(g.archived_at)}{g.archived_by ? ` par ${g.archived_by}` : ''}</small><button type="button" className="registre-lien" onClick={() => restaurer(onglet, g)}>Réactiver</button></li>)}
            {liste.length === 0 && <li className="carte pages-vide">Aucun groupe archivé.</li>}
          </ul>
        )}
      </div>
    </>
  );
}
