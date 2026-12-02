import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { useEvenement, useTempsReel } from '../composants/TempsReelContext.js';
import { IconeBouclier, IconeCalendrier, IconeSirene, IconeUtilisateur } from '../composants/Icones.jsx';
import { STATUTS, LIBELLES_STATUT } from '../registre.js';
import '../styles/registre.css';
import '../styles/pages.css';

// Périodes proposées (GET /api/stats?periode=…)
const PERIODES = [['7', '7 jours'], ['30', '30 jours'], ['tout', 'Depuis le début']];
const SERIES = [
  ['ajoutes', 'Dossiers ajoutés'],
  ['captures', 'Captures'],
  ['alertes', 'Alertes'],
  ['signalements', 'Signalements'],
];
const HAUTEUR_MAX = 110; // px : la plus grande barre de la période

// « lun. 23 » pour un jour, « 23/11 » pour le début d'une semaine (fr-CA écrirait « 11-23 »)
function libelleDate(debut, pas) {
  const d = new Date(`${debut}T12:00:00`);
  if (pas === 'jour') return d.toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric' });
  const [, mois, jour] = debut.split('-');
  return `${jour}/${mois}`;
}

// Anneau de progression du taux de capture (SVG, sans bibliothèque)
function Anneau({ part }) {
  const rayon = 16;
  const tour = 2 * Math.PI * rayon;
  return (
    <svg className="stats-anneau" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r={rayon} className="stats-anneau-fond" />
      <circle
        cx="20" cy="20" r={rayon} className="stats-anneau-part"
        strokeDasharray={`${(part / 100) * tour} ${tour}`} transform="rotate(-90 20 20)"
      />
    </svg>
  );
}

// Une liste de barres horizontales (lieux, crimes) : la plus grande valeur remplit la piste
function Classement({ lignes, cle, vide }) {
  if (!lignes) return <p className="registre-note">Chargement…</p>;
  if (lignes.length === 0) return <p className="registre-note">{vide}</p>;
  const max = Math.max(...lignes.map((l) => l.nombre));
  return (
    <ul className="pages-barres stats-classement">
      {lignes.map((l) => (
        <li key={l[cle]}>
          <span className="pages-barre-libelle" title={l[cle]}>{l[cle]}</span>
          <span className="pages-barre-piste" aria-hidden="true">
            <span className="pages-barre stats-barre" style={{ width: `${Math.round((l.nombre / max) * 100)}%` }} />
          </span>
          <span className="pages-barre-valeur">{l.nombre}</span>
        </li>
      ))}
    </ul>
  );
}

// Statistiques du registre (#20, M35) : chaque chiffre répond à une question (capture-t-on vite ?
// où sont-ils vus ? qui fait quoi ?). Les dossiers archivés ne comptent pas. Tenues à jour en direct.
export default function Statistiques() {
  const { agentsConnectes } = useTempsReel();
  const [parStatut, setParStatut] = useState(null);
  const [alertes, setAlertes] = useState([]);
  const [periode, setPeriode] = useState('30');
  const [stats, setStats] = useState(null);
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
      setStats(await api.statistiques(periode));
      setErreur('');
    } catch (err) {
      setErreur(err.message);
    }
  }, [periode]);

  useEffect(() => { charger(); }, [charger]);

  useEvenement('criminal:added', charger);
  useEvenement('criminal:updated', charger);
  useEvenement('criminal:removed', charger);
  useEvenement('alert:broadcast', charger);

  const total = parStatut ? STATUTS.reduce((somme, s) => somme + parStatut[s], 0) : 0;
  const tauxCapture = total ? Math.round((parStatut.capture / total) * 100) : 0;
  const duJour = alertes.urgentesDuJour ?? 0;
  const delai = stats?.delaiCapture;

  const points = stats?.evolution.points ?? [];
  const pas = stats?.evolution.pas ?? 'semaine';
  const maxPoint = Math.max(0, ...points.flatMap((p) => SERIES.map(([cle]) => p[cle])));
  const hauteurBarre = (valeur) => `${valeur ? Math.max(4, Math.round((valeur / Math.max(1, maxPoint)) * HAUTEUR_MAX)) : 2}px`;

  const tuiles = [
    { valeur: total, libelle: 'Dossiers au registre', Icone: IconeBouclier },
    { valeur: `${tauxCapture} %`, libelle: 'Taux de capture', anneau: tauxCapture },
    { valeur: duJour, libelle: "Alertes urgentes aujourd'hui", ton: 'danger', Icone: IconeSirene },
    { valeur: agentsConnectes, libelle: 'Agents connectés', ton: 'succes', Icone: IconeUtilisateur },
    {
      valeur: delai ? (delai.jours === null ? '—' : `${String(delai.jours).replace('.', ',')} j`) : '…',
      libelle: delai?.nombre ? `Délai moyen de capture (${delai.nombre} capture${delai.nombre > 1 ? 's' : ''})` : 'Délai moyen de capture',
      Icone: IconeCalendrier,
      pret: Boolean(stats),
    },
  ];

  return (
    <>
      <header className="entete-registre">
        <div>
          <h1>Statistiques</h1>
          <p>Mises à jour en direct à chaque changement dans le registre</p>
        </div>
        <div className="diffusion-vues" role="group" aria-label="Période">
          {PERIODES.map(([valeur, libelle]) => (
            <button key={valeur} type="button" aria-pressed={periode === valeur} onClick={() => setPeriode(valeur)}>
              {libelle}
            </button>
          ))}
        </div>
      </header>

      <div className="page pages-colonne">
        {erreur && <p className="registre-message erreur" role="alert">{erreur}</p>}

        <div className="pages-tuiles">
          {tuiles.map((t) => (
            <div key={t.libelle} className={`carte pages-tuile stats-tuile${t.ton ? ` ${t.ton}` : ''}`}>
              {t.anneau !== undefined ? <Anneau part={parStatut ? t.anneau : 0} /> : <t.Icone taille={20} />}
              <strong>{(t.pret ?? parStatut) ? t.valeur : '…'}</strong>
              <span>{t.libelle}</span>
            </div>
          ))}
        </div>

        <section className="carte pages-carte">
          <h2 className="pages-titre">Évolution {pas === 'jour' ? 'par jour' : 'par semaine'}</h2>
          {stats && maxPoint === 0 ? (
            <p className="registre-note">Aucune activité sur cette période : aucun dossier ajouté, aucune capture, aucune alerte, aucun signalement.</p>
          ) : (
            <div className="stats-graphique">
              <div className="evolution" role="img" aria-label={`Évolution ${pas === 'jour' ? 'par jour' : 'par semaine'} des dossiers, captures, alertes et signalements`}>
                {points.map((p) => (
                  <div className="evolution-semaine" key={p.debut}>
                    <div className="evolution-barres">
                      {/* La valeur au-dessus de chaque barre : on lit les nombres sans dépendre des couleurs */}
                      {SERIES.map(([cle, libelle]) => (
                        <span key={cle} className="evolution-colonne">
                          <small className="evolution-valeur">{p[cle]}</small>
                          <span className={`evolution-barre ${cle}`} style={{ height: hauteurBarre(p[cle]) }} title={`${p[cle]} — ${libelle}`} />
                        </span>
                      ))}
                    </div>
                    <small>{libelleDate(p.debut, pas)}</small>
                  </div>
                ))}
              </div>
            </div>
          )}
          <ul className="evolution-legende">
            {SERIES.map(([cle, libelle]) => (
              <li key={cle}><span className={`evolution-pastille ${cle}`} aria-hidden="true" />{libelle}</li>
            ))}
          </ul>
          {pas === 'semaine' && <p className="registre-note">Chaque date est le début de la semaine.</p>}
        </section>

        <div className="stats-colonnes">
          <section className="carte pages-carte">
            <h2 className="pages-titre">Lieux les plus signalés</h2>
            <Classement lignes={stats?.lieux} cle="lieu" vide="Aucun signalement sur cette période." />
          </section>

          <section className="carte pages-carte">
            <h2 className="pages-titre">Crimes reprochés au registre</h2>
            <Classement lignes={stats?.crimes} cle="crime" vide="Aucun dossier au registre pour l'instant." />
          </section>
        </div>

        <section className="carte pages-carte">
          <h2 className="pages-titre">Agents les plus actifs</h2>
          {!stats && <p className="registre-note">Chargement…</p>}
          {stats?.agents.length === 0 && <p className="registre-note">Aucune activité d'agent sur cette période.</p>}
          {stats?.agents.length > 0 && (
            <div className="registre-tableau-cadre">
              <table className="registre-tableau stats-agents">
                <thead>
                  <tr>
                    <th scope="col">Agent</th>
                    <th scope="col">Fiches ajoutées</th>
                    <th scope="col">Captures</th>
                    <th scope="col">Signalements</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.agents.map((a) => (
                    <tr key={a.agent}>
                      <td>{a.agent}</td>
                      <td>{a.ajoutes}</td>
                      <td>{a.captures}</td>
                      <td>{a.signalements}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="carte pages-carte">
          <h2 className="pages-titre">Dossiers par statut</h2>
          {parStatut && total === 0 && <p className="registre-note">Aucun dossier au registre pour l'instant.</p>}
          {parStatut && total > 0 && (
            <ul className="pages-barres">
              {STATUTS.map((s) => {
                const part = Math.round((parStatut[s] / total) * 100);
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
