import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow/500.css';
import {K} from './Sport';
import {MARGE_VOIX, Piste} from './timing';

// « Le grand tour de la semaine » : vidéo paysage 1920x1080, un visuel différent par chapitre.
const T = '"Anton", sans-serif', S = '"Barlow Condensed", sans-serif', B = '"Barlow", sans-serif';
const FIN_CH = 20;
const rs = (f: number, d = 0, stiff = 120) => spring({frame: f - d, fps: 30, config: {damping: 15, stiffness: stiff, mass: 0.8}});
const pr = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

type Match = {jour: string; domicile: string; exterieur: string; codeD: string; codeE: string; couleurD: string | null; couleurE: string | null; scoreD: number; scoreE: number; buts: {minute: string; joueur: string; equipe: string; penalty: boolean; csc: boolean}[]; rouges: {minute: string; joueur: string; equipe: string}[]};
type Ligne = {rang: number; equipe: string; code: string; couleur: string | null; joues: number; victoires: number; nuls: number; defaites: number; pour: number; contre: number; diff: number; points: number};
type Affiche = {jour: string; date: string; heureGMT: string; domicile: string; exterieur: string; codeD: string; codeE: string; couleurD: string | null; couleurE: string | null};
type Brut = {resultats: Match[]; classement: Ligne[]; affiches: Affiche[]};
export type Chapitre = {id: string; type: string; comp?: string; titre: string; puces: string[]; voix: string; source: string; donnees: any};
export type HebdoProps = {date: string; debut: string; fin: string; titreYoutube: string; chapitres: Chapitre[]; donneesBrutes: {liga: Brut; premierLeague: Brut};
  nom: string; compte: string; voix: (Piste | null)[] | null; musique: string | null};

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = (iso: string) => { const d = new Date(`${iso}T12:00:00Z`); return `${d.getUTCDate()} ${MOIS[d.getUTCMonth()]}`; };
const NOMS_COMP: Record<string, string> = {'esp.1': 'LIGA', 'eng.1': 'PREMIER LEAGUE'};
const LIBELLES: Record<string, string> = {resultats: 'LES RÉSULTATS', classement: 'LE CLASSEMENT', histoire: 'L’HISTOIRE', agenda: 'LA SEMAINE À VENIR', chiffres: 'LES CHIFFRES', buteurs: 'LES BUTEURS', intro: 'LE GRAND TOUR', fin: 'À LA SEMAINE PROCHAINE'};

export const dureesHebdo = (chapitres: Chapitre[], voix?: (Piste | null)[] | null) => {
  const durees = chapitres.map((_, i) => (voix?.[i] ? MARGE_VOIX + Math.ceil(voix[i]!.duree * 30) + FIN_CH : 150));
  const debuts: number[] = []; let t = 0;
  for (const d of durees) { debuts.push(t); t += d; }
  return {durees, debuts, total: t};
};

// ---------- Éléments communs ----------
const Fond: React.FC<{f: number; teinte?: string}> = ({f, teinte = K.gazon}) => (
  <AbsoluteFill style={{background: teinte}}>
    <AbsoluteFill style={{background: `repeating-linear-gradient(90deg, ${K.gazon2} 0 220px, ${teinte} 220px 440px)`, opacity: 0.5, transform: `translateX(${(f * 0.6) % 440}px)`}} />
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, transparent 35%, rgba(0,0,0,.7) 100%)'}} />
  </AbsoluteFill>
);
const Entete: React.FC<{f: number; comp?: string; type: string}> = ({f, comp, type}) => (
  <div style={{position: 'absolute', top: 50, left: 0, transform: `translateX(${(1 - rs(f, 0)) * -700}px)`, display: 'flex', alignItems: 'center'}}>
    <div style={{background: K.lime, color: K.noir, fontFamily: T, fontSize: 52, padding: '8px 40px 8px 60px', clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)', letterSpacing: 2}}>{comp ? NOMS_COMP[comp] : 'COUP D’ENVOI'}</div>
    <div style={{color: K.blanc, fontFamily: S, fontWeight: 800, fontSize: 46, marginLeft: 26, letterSpacing: 4}}>{LIBELLES[type]}</div>
  </div>
);
const Pied: React.FC<{source: string; compte: string}> = ({source, compte}) => (
  <div style={{position: 'absolute', bottom: 28, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: S, fontWeight: 600, fontSize: 28, color: K.gris, letterSpacing: 2}}>
    <span>SOURCE : {source.toUpperCase()}</span><span style={{color: K.lime}}>{compte}</span>
  </div>
);
const SousTitres: React.FC<{piste: Piste | null; f: number}> = ({piste, f}) => {
  const t = (f - MARGE_VOIX) / 30;
  const seg = piste?.segments?.find((s) => t >= s.debut - 0.05 && t <= s.fin + 0.25);
  if (!seg) return null;
  return (
    <div style={{position: 'absolute', left: 140, right: 140, bottom: 78, textAlign: 'center'}}>
      <span style={{display: 'inline-block', background: 'rgba(0,0,0,.66)', color: K.blanc, fontFamily: B, fontWeight: 500, fontSize: 38, lineHeight: 1.25, padding: '10px 24px', borderRadius: 10}}>{seg.texte}</span>
    </div>
  );
};
const Pastille: React.FC<{code: string; couleur: string | null; taille?: number}> = ({code, couleur, taille = 84}) => (
  <div style={{width: taille, height: taille, borderRadius: taille / 2, background: couleur ?? '#2a6f4a', border: '4px solid #fff', color: '#fff', fontFamily: S, fontWeight: 800, fontSize: taille * 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center', letterSpacing: 1, textShadow: '0 2px 6px rgba(0,0,0,.6)', flexShrink: 0}}>{code}</div>
);

// ---------- Chapitres ----------
const Intro: React.FC<{f: number; p: HebdoProps}> = ({f, p}) => (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
    <div style={{fontFamily: S, fontWeight: 800, fontSize: 50, color: K.lime, letterSpacing: 12, opacity: pr(f, 0, 12)}}>SEMAINE DU {dateFr(p.debut).toUpperCase()} AU {dateFr(p.fin).toUpperCase()}</div>
    {['LE GRAND', 'TOUR'].map((l, i) => (<div key={i} style={{fontFamily: T, fontSize: 250, lineHeight: 0.95, color: i ? K.lime : K.blanc, transform: `translateX(${(1 - rs(f, 6 + i * 8)) * (i ? 1200 : -1200)}px)`}}>{l}</div>))}
    <div style={{display: 'flex', gap: 30, marginTop: 40, opacity: pr(f, 34, 50)}}>
      {['LIGA', 'PREMIER LEAGUE'].map((c) => (<div key={c} style={{background: K.blanc, color: K.noir, fontFamily: T, fontSize: 56, padding: '6px 36px'}}>{c}</div>))}
    </div>
  </AbsoluteFill>
);

const Resultats: React.FC<{f: number; ch: Chapitre; brut: Brut; duree: number}> = ({f, ch, brut, duree}) => {
  const matchs = brut.resultats.slice(0, 8);
  const n = Math.max(1, matchs.length);
  const t = Math.max(0, f - MARGE_VOIX), utile = Math.max(1, duree - MARGE_VOIX - FIN_CH);
  const actif = Math.min(n - 1, Math.floor((t / utile) * n));
  const m = matchs[actif];
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 60, top: 170, width: 1000}}>
        {matchs.map((x, i) => {
          const a = rs(f, 8 + i * 5), on = i === actif;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', height: 78, marginBottom: 8, padding: '0 20px', borderRadius: 14, background: on ? 'rgba(198,255,0,.16)' : 'rgba(0,0,0,.35)', border: on ? `3px solid ${K.lime}` : '3px solid transparent', opacity: a, transform: `translateX(${(1 - a) * -300}px)`}}>
              <div style={{width: 120, fontFamily: S, fontWeight: 600, fontSize: 28, color: K.gris, textTransform: 'uppercase'}}>{x.jour.slice(0, 3)}.</div>
              <div style={{flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 14, fontFamily: S, fontWeight: 800, fontSize: 36, color: K.blanc}}>{x.domicile}<Pastille code={x.codeD} couleur={x.couleurD} taille={62} /></div>
              <div style={{margin: '0 20px', background: K.blanc, color: K.noir, fontFamily: T, fontSize: 46, padding: '0 22px', borderRadius: 8, minWidth: 150, textAlign: 'center'}}>{x.scoreD} - {x.scoreE}</div>
              <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: 14, fontFamily: S, fontWeight: 800, fontSize: 36, color: K.blanc}}><Pastille code={x.codeE} couleur={x.couleurE} taille={62} />{x.exterieur}</div>
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', right: 60, top: 170, width: 700, height: 690, background: 'rgba(0,0,0,.5)', borderRadius: 20, padding: 34, opacity: pr(f, 14, 28)}}>
        {m ? (<>
          <div style={{fontFamily: T, fontSize: 56, color: K.lime, lineHeight: 1.05}}>{m.domicile} {m.scoreD} - {m.scoreE} {m.exterieur}</div>
          <div style={{fontFamily: S, fontWeight: 600, fontSize: 30, color: K.gris, margin: '8px 0 26px', letterSpacing: 3}}>LES BUTS</div>
          {m.buts.length ? m.buts.map((b, i) => (<div key={`${actif}-${i}`} style={{display: 'flex', gap: 18, alignItems: 'baseline', fontFamily: B, fontWeight: 500, fontSize: 36, color: K.blanc, marginBottom: 12, opacity: pr(f - ((actif * utile) / n), 6 + i * 4, 14 + i * 4)}}>
            <span style={{fontFamily: T, fontSize: 36, color: K.or, width: 110}}>{b.minute}</span><span>{b.joueur}{b.penalty ? ' (pen.)' : ''}{b.csc ? ' (c.s.c.)' : ''}</span></div>))
            : <div style={{fontFamily: B, fontSize: 36, color: K.gris}}>Aucun but : score nul et vierge.</div>}
          {m.rouges.map((r, i) => (<div key={i} style={{fontFamily: B, fontSize: 32, color: K.rouge, marginTop: 14}}>🟥 {r.joueur} ({r.minute})</div>))}
        </>) : null}
      </div>
    </AbsoluteFill>
  );
};

const Classement: React.FC<{f: number; brut: Brut}> = ({f, brut}) => {
  const haut = brut.classement.slice(0, 8), bas = brut.classement.slice(-3);
  const max = Math.max(...brut.classement.map((x) => x.points), 1);
  const ligne = (x: Ligne, i: number, zone: 'haut' | 'bas') => {
    const a = rs(f, 6 + i * 4);
    return (
      <div key={x.equipe} style={{display: 'flex', alignItems: 'center', height: 60, marginBottom: 4, padding: '0 20px', borderRadius: 12, background: x.rang === 1 ? 'rgba(198,255,0,.18)' : 'rgba(0,0,0,.4)', opacity: a, transform: `translateX(${(1 - a) * -250}px)`}}>
        <div style={{width: 70, fontFamily: T, fontSize: 38, color: x.rang === 1 ? K.lime : zone === 'bas' ? K.rouge : K.blanc}}>{x.rang}</div>
        <Pastille code={x.code} couleur={x.couleur} taille={46} />
        <div style={{width: 400, marginLeft: 18, fontFamily: S, fontWeight: 800, fontSize: 34, color: K.blanc}}>{x.equipe}</div>
        <div style={{width: 80, fontFamily: B, fontWeight: 500, fontSize: 30, color: K.gris, textAlign: 'center'}}>{x.joues} j.</div>
        <div style={{width: 120, fontFamily: B, fontWeight: 500, fontSize: 30, color: x.diff >= 0 ? K.lime : K.rouge, textAlign: 'center'}}>{x.diff > 0 ? '+' : ''}{x.diff}</div>
        <div style={{flex: 1, height: 26, background: 'rgba(255,255,255,.1)', borderRadius: 13, marginRight: 24}}>
          <div style={{height: '100%', width: `${(x.points / max) * 100 * pr(f, 10 + i * 4, 50 + i * 4)}%`, borderRadius: 13, background: zone === 'bas' ? K.rouge : K.lime}} />
        </div>
        <div style={{width: 90, fontFamily: T, fontSize: 40, color: K.blanc, textAlign: 'right'}}>{Math.round(x.points * pr(f, 10 + i * 4, 50 + i * 4))}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 120, top: 140, right: 120}}>
        {haut.map((x, i) => ligne(x, i, 'haut'))}
        <div style={{textAlign: 'center', fontFamily: S, fontWeight: 600, fontSize: 24, color: K.gris, letterSpacing: 8, margin: '2px 0'}}>· · · ZONE ROUGE · · ·</div>
        {bas.map((x, i) => ligne(x, i + 8, 'bas'))}
      </div>
    </AbsoluteFill>
  );
};

const Histoire: React.FC<{f: number; ch: Chapitre; brut: Brut}> = ({f, ch, brut}) => {
  const top = brut.classement.slice(0, 3);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 80, top: 180, width: 900}}>
        <div style={{fontFamily: T, fontSize: 118, lineHeight: 1.02, color: K.blanc, transform: `translateX(${(1 - rs(f, 4)) * -900}px)`}}>{ch.titre.toUpperCase()}</div>
        <div style={{marginTop: 30, display: 'inline-block', background: K.lime, color: K.noir, fontFamily: S, fontWeight: 800, fontSize: 34, padding: '6px 22px', letterSpacing: 3, opacity: pr(f, 20, 34)}}>D’APRÈS : {ch.source.toUpperCase()}</div>
      </div>
      <div style={{position: 'absolute', right: 80, top: 180, width: 800}}>
        {ch.puces.map((t, i) => { const a = rs(f, 24 + i * 40, 90); return (
          <div key={i} style={{background: 'rgba(0,0,0,.55)', borderLeft: `10px solid ${K.lime}`, borderRadius: 12, padding: '28px 32px', marginBottom: 26, fontFamily: B, fontWeight: 500, fontSize: 46, color: K.blanc, opacity: a, transform: `translateX(${(1 - a) * 400}px)`}}>{t}</div>); })}
      </div>
      <div style={{position: 'absolute', left: 80, right: 80, bottom: 170, display: 'flex', gap: 20, opacity: pr(f, 40, 60)}}>
        {top.map((x) => (<div key={x.equipe} style={{flex: 1, background: 'rgba(0,0,0,.5)', borderRadius: 14, padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 16}}>
          <div style={{fontFamily: T, fontSize: 44, color: K.lime}}>{x.rang}</div><Pastille code={x.code} couleur={x.couleur} taille={50} />
          <div style={{fontFamily: S, fontWeight: 800, fontSize: 32, color: K.blanc, flex: 1}}>{x.equipe}</div><div style={{fontFamily: T, fontSize: 40, color: K.blanc}}>{x.points} pts</div></div>))}
      </div>
    </AbsoluteFill>
  );
};

const Carte: React.FC<{f: number; d: number; etiquette: string; valeur: number; unite: string; detail: string}> = ({f, d, etiquette, valeur, unite, detail}) => {
  const a = rs(f, d);
  return (
    <div style={{flex: 1, background: 'rgba(0,0,0,.55)', borderRadius: 18, padding: '16px 20px', textAlign: 'center', opacity: a, transform: `scale(${0.7 + 0.3 * a})`}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 30, color: K.lime, letterSpacing: 4}}>{etiquette}</div>
      <div style={{fontFamily: T, fontSize: 104, lineHeight: 1.05, color: K.blanc}}>{Math.round(valeur * pr(f, d + 6, d + 46))}</div>
      <div style={{fontFamily: S, fontWeight: 600, fontSize: 30, color: K.gris}}>{unite}</div>
      <div style={{fontFamily: B, fontWeight: 500, fontSize: 32, color: K.blanc, marginTop: 8}}>{detail}</div>
    </div>
  );
};
const Chiffres: React.FC<{f: number; ch: Chapitre}> = ({f, ch}) => {
  const lignes: [string, any][] = [['LIGA', ch.donnees.liga], ['PREMIER LEAGUE', ch.donnees.premierLeague]];
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 80, right: 80, top: 150}}>
        {lignes.map(([nom, c], r) => (
          <div key={nom} style={{marginBottom: 26}}>
            <div style={{fontFamily: T, fontSize: 48, color: K.blanc, marginBottom: 10, opacity: pr(f, r * 40, r * 40 + 12)}}>{nom} · {c.butsSemaine} BUTS EN {c.matchs} MATCHS</div>
            <div style={{display: 'flex', gap: 24}}>
              <Carte f={f} d={r * 40 + 4} etiquette="PLUS GROS ÉCART" valeur={c.plusGrosScore?.ecart ?? 0} unite="buts d’écart" detail={c.plusGrosScore?.match ?? '—'} />
              <Carte f={f} d={r * 40 + 12} etiquette="MEILLEURE ATTAQUE" valeur={c.meilleureAttaque.buts} unite="buts marqués" detail={c.meilleureAttaque.equipe} />
              <Carte f={f} d={r * 40 + 20} etiquette="MEILLEURE DÉFENSE" valeur={c.meilleureDefense.buts} unite="buts encaissés" detail={c.meilleureDefense.equipe} />
            </div>
          </div>))}
      </div>
    </AbsoluteFill>
  );
};

const Buteurs: React.FC<{f: number; ch: Chapitre}> = ({f, ch}) => {
  const l = (ch.donnees.buteurs ?? []) as {joueur: string; equipe: string; competition: string; buts: number}[];
  const max = Math.max(...l.map((x) => x.buts), 1);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 120, right: 120, top: 190}}>
        {l.map((x, i) => (
          <div key={x.joueur} style={{display: 'flex', alignItems: 'center', height: 112, marginBottom: 14, opacity: rs(f, 6 + i * 9)}}>
            <div style={{width: 70, fontFamily: T, fontSize: 56, color: K.lime}}>{i + 1}</div>
            <div style={{width: 560}}><div style={{fontFamily: S, fontWeight: 800, fontSize: 48, color: K.blanc}}>{x.joueur}</div><div style={{fontFamily: B, fontWeight: 500, fontSize: 28, color: K.gris}}>{x.equipe} · {x.competition}</div></div>
            <div style={{flex: 1, height: 44, background: 'rgba(255,255,255,.1)', borderRadius: 22}}><div style={{height: '100%', width: `${(x.buts / max) * 100 * pr(f, 10 + i * 9, 50 + i * 9)}%`, background: K.lime, borderRadius: 22}} /></div>
            <div style={{width: 160, textAlign: 'right', fontFamily: T, fontSize: 64, color: K.blanc}}>{x.buts} <span style={{fontSize: 30, color: K.gris}}>but{x.buts > 1 ? 's' : ''}</span></div>
          </div>))}
      </div>
    </AbsoluteFill>
  );
};

const Agenda: React.FC<{f: number; brut: Brut}> = ({f, brut}) => {
  const jours = [...new Set(brut.affiches.map((a) => `${a.jour}|${a.date}`))].slice(0, 5);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 90, right: 90, top: 170, display: 'flex', gap: 24, flexWrap: 'wrap'}}>
        {jours.map((j, k) => {
          const [nom, date] = j.split('|'); const a = rs(f, 6 + k * 10);
          return (
            <div key={j} style={{width: 'calc(33.3% - 16px)', background: 'rgba(0,0,0,.5)', borderRadius: 16, padding: '20px 24px', opacity: a, transform: `translateY(${(1 - a) * 60}px)`}}>
              <div style={{fontFamily: T, fontSize: 56, color: K.lime, textTransform: 'uppercase'}}>{nom} {Number(date.slice(8))}</div>
              {brut.affiches.filter((x) => x.date === date).slice(0, 4).map((x, i) => (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 10, marginTop: 16, fontFamily: S, fontWeight: 800, fontSize: 36, color: K.blanc}}>
                  <span style={{fontFamily: B, fontWeight: 500, color: K.or, width: 120}}>{x.heureGMT}</span>
                  <span style={{flex: 1}}>{x.domicile} – {x.exterieur}</span>
                </div>))}
            </div>);
        })}
      </div>
      <div style={{position: 'absolute', left: 90, bottom: 150, fontFamily: B, fontWeight: 500, fontSize: 28, color: K.gris}}>Heures GMT</div>
    </AbsoluteFill>
  );
};

const Fin: React.FC<{f: number; p: HebdoProps}> = ({f, p}) => (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
    <div style={{fontFamily: T, fontSize: 190, color: K.blanc, transform: `scale(${0.7 + 0.3 * rs(f, 4)})`, textAlign: 'center', lineHeight: 1}}>À LA SEMAINE<br /><span style={{color: K.lime}}>PROCHAINE</span></div>
    <div style={{marginTop: 40, background: K.lime, color: K.noir, fontFamily: T, fontSize: 60, padding: '8px 44px', opacity: pr(f, 22, 36)}}>ABONNE-TOI · {p.compte.toUpperCase()}</div>
  </AbsoluteFill>
);

// ---------- Vidéo ----------
const Chap: React.FC<{p: HebdoProps; ch: Chapitre; i: number; duree: number}> = ({p, ch, i, duree}) => {
  const f = useCurrentFrame();
  const brut = ch.comp === 'esp.1' ? p.donneesBrutes.liga : p.donneesBrutes.premierLeague;
  const piste = p.voix?.[i] ?? null;
  const fondu = Math.min(pr(f, 0, 10), interpolate(f, [duree - 10, duree], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const teinte = ch.type === 'histoire' ? '#0a2a3a' : ch.type === 'chiffres' || ch.type === 'buteurs' ? '#1a1f12' : K.gazon;
  return (
    <AbsoluteFill style={{opacity: fondu}}>
      <Fond f={f} teinte={teinte} />
      {ch.type === 'intro' ? <Intro f={f} p={p} />
        : ch.type === 'resultats' ? <Resultats f={f} ch={ch} brut={brut} duree={duree} />
        : ch.type === 'classement' ? <Classement f={f} brut={brut} />
        : ch.type === 'histoire' ? <Histoire f={f} ch={ch} brut={brut} />
        : ch.type === 'chiffres' ? <Chiffres f={f} ch={ch} />
        : ch.type === 'buteurs' ? <Buteurs f={f} ch={ch} />
        : ch.type === 'agenda' ? <Agenda f={f} brut={brut} />
        : <Fin f={f} p={p} />}
      {ch.type !== 'intro' && ch.type !== 'fin' ? <Entete f={f} comp={ch.comp} type={ch.type} /> : null}
      {ch.type !== 'intro' && ch.type !== 'fin' ? <Pied source={ch.source} compte={p.compte} /> : null}
      <SousTitres piste={piste} f={f} />
    </AbsoluteFill>
  );
};

export const HebdoVideo: React.FC<HebdoProps> = (p) => {
  const t = dureesHebdo(p.chapitres, p.voix);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: K.noir}}>
      {p.musique ? <Audio src={staticFile(p.musique)} volume={0.08} loop /> : null}
      {p.chapitres.map((ch, i) => (
        <Sequence key={ch.id} from={t.debuts[i]} durationInFrames={t.durees[i]} name={`${i + 1}. ${ch.id}`}>
          <Chap p={p} ch={ch} i={i} duree={t.durees[i]} />
          {p.voix?.[i] ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(p.voix[i]!.src)} /></Sequence> : null}
        </Sequence>
      ))}
      <div style={{position: 'absolute', top: 0, left: 0, height: 8, width: `${(frame / Math.max(1, t.total - 1)) * 100}%`, background: K.lime}} />
    </AbsoluteFill>
  );
};
