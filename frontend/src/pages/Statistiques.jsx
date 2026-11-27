import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { useEvenement, useTempsReel } from '../composants/TempsReelContext.js';
import { STATUTS, LIBELLES_STATUT } from '../registre.js';
import '../styles/registre.css';
import '../styles/pages.css';

// Statistiques globales (#20), calculées à partir des routes existantes et tenues à jour en temps réel
export default function Statistiques() {
  const { agentsConnectes } = useTempsReel();
  const [parStatut, setParStatut] = useState(null);
  const [alertes, setAlertes] = useState([]);
  const [evolution, setEvolution] = useState([]);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(async () => {
    try {
      // limit=1 : seul le total nous intéresse
      const totaux = await Promise.all(STATUTS.map((s) => api.listerCriminels({ status: s, limit: 1 })));
      const aujourdHui = new Date();
      aujourdHui.setHours(0, 0, 0, 0);
      const { total: urgentesDuJour } = await api.listerAlertes({
        severity: 'urgent', since: aujourdHui.toISOString(), limit: 1,
      });
      setParStatut(Object.fromEntries(STATUTS.map((s, i) => [s, totaux[i].total])));
      setAlertes({ urgentesDuJour });
      const [dossiers, listeAlertes] = await Promise.all([
        api.listerCriminels({ limit: 100 }),
        api.listerAlertes({ limit: 100 }),
      ]);
      const semaines = Array.from({ length: 6 }, (_, index) => {
        const debut = new Date();
        debut.setHours(0, 0, 0, 0);
        debut.setDate(debut.getDate() - (5 - index) * 7 - debut.getDay() + 1);
        const fin = new Date(debut);
        fin.setDate(fin.getDate() + 7);
        const dans = (date) => { const d = new Date(date); return d >= debut && d < fin; };
        return {
          label: debut.toLocaleDateString('fr-CA', { day: '2-digit', month: '2-digit' }),
          ajoutes: dossiers.data.filter((d) => dans(d.added_at)).length,
          captures: dossiers.data.filter((d) => d.status === 'capture' && dans(d.updated_at)).length,
          alertes: listeAlertes.data.filter((a) => dans(a.created_at)).length,
        };
      });
      setEvolution(semaines);
      setErreur('');
    } catch (err) {
      setErreur(err.message);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  useEvenement('criminal:added', charger);
  useEvenement('criminal:updated', charger);
  useEvenement('criminal:removed', charger);
  useEvenement('alert:broadcast', charger);

  const total = parStatut ? STATUTS.reduce((somme, s) => somme + parStatut[s], 0) : 0;
  const maxSemaine = Math.max(1, ...evolution.flatMap((s) => [s.ajoutes, s.captures, s.alertes]));
  const hauteurBarre = (valeur) => `${Math.max(4, Math.round((valeur / maxSemaine) * 110))}px`;
  const tauxCapture = total ? Math.round((parStatut.capture / total) * 100) : 0;
  const duJour = alertes.urgentesDuJour ?? 0;

  const tuiles = [
    { valeur: total, libelle: 'Dossiers au registre' },
    { valeur: `${tauxCapture} %`, libelle: 'Taux de capture' },
    { valeur: duJour, libelle: "Alertes urgentes aujourd'hui", ton: 'danger' },
    { valeur: agentsConnectes, libelle: 'Agents connectés', ton: 'succes' },
  ];

  return (
    <>
      <header className="entete-registre">
        <div>
          <h1>Statistiques</h1>
          <p>Mises à jour en direct à chaque changement dans le registre</p>
        </div>
      </header>

      <div className="page pages-colonne">
        {erreur && <p className="registre-message erreur" role="alert">{erreur}</p>}

        <div className="pages-tuiles">
          {tuiles.map((t) => (
            <div key={t.libelle} className={`carte pages-tuile${t.ton ? ` ${t.ton}` : ''}`}>
              <strong>{parStatut ? t.valeur : '…'}</strong>
              <span>{t.libelle}</span>
            </div>
          ))}
        </div>

        <section className="carte pages-carte">
          <h2 className="pages-titre">Évolution hebdomadaire</h2>
          {/* Barres à l'échelle de la plus grande valeur : elles restent dans leur cadre de 115 px */}
          <div className="evolution" role="img" aria-label="Évolution des dossiers et alertes par semaine">
            {evolution.map((semaine) => (
              <div className="evolution-semaine" key={semaine.label}>
                <div className="evolution-barres">
                  {/* La valeur au-dessus de chaque barre : on lit les nombres sans dépendre des couleurs ni d'un axe */}
                  {[['ajoutes', 'dossiers ajoutés'], ['captures', 'dossiers capturés'], ['alertes', 'alertes']].map(([cle, libelle]) => (
                    <span key={cle} className="evolution-colonne">
                      <small className="evolution-valeur">{semaine[cle]}</small>
                      <span className={`evolution-barre ${cle}`} style={{ height: hauteurBarre(semaine[cle]) }} title={`${semaine[cle]} ${libelle}`} />
                    </span>
                  ))}
                </div>
                <small>{semaine.label}</small>
              </div>
            ))}
          </div>
          <ul className="evolution-legende">
            <li><span className="evolution-pastille ajoutes" aria-hidden="true" />Dossiers ajoutés</li>
            <li><span className="evolution-pastille captures" aria-hidden="true" />Dossiers capturés</li>
            <li><span className="evolution-pastille alertes" aria-hidden="true" />Alertes</li>
          </ul>
          <p className="registre-note">Chaque date est le début de la semaine.</p>
        </section>

        <section className="carte pages-carte">
          <h2 className="pages-titre">Dossiers par statut</h2>
          {parStatut && (
            <ul className="pages-barres">
              {STATUTS.map((s) => {
                const part = total ? Math.round((parStatut[s] / total) * 100) : 0;
                return (
                  <li key={s}>
                    <span className="pages-barre-libelle">{LIBELLES_STATUT[s]}</span>
                    <span className="pages-barre-piste" aria-hidden="true">
                      <span className={`pages-barre statut-${s}`} style={{ width: `${part}%` }} />
                    </span>
                    <span className="pages-barre-valeur">{parStatut[s]} ({part} %)</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

      </div>
    </>
  );
}
