// Variantes des écrans de données ESPN (score, film du match, stats, classement, homme du match).
// Chaque écran a plusieurs dessins : la vidéo en tire un différent à chaque fois, pour ne jamais répéter la même mise en page.
import React from 'react';
import {AbsoluteFill, interpolate, spring, Easing} from 'remotion';
import {SceneSport} from './timing';
import {PhotoFond, Credit, Ballon} from './Vivant';

type Outils = {
  K: Record<string, string>; T: string; S: string; B: string;
  Pelouse: React.FC<{f: number; teinte?: string}>;
  Bandeau: React.FC<{f: number; nom: string; label: string}>;
  Pied: React.FC<{source?: string; compte: string; sombre?: boolean}>;
  SousTitres: React.FC<{piste: any; f: number; sombre?: boolean}>;
  sombre: (hex: string) => string;
};
type P = {f: number; nom: string; compte: string; piste: any; duree: number; o: Outils};
type Sc<T extends SceneSport['type']> = Extract<SceneSport, {type: T}> & {photo?: any; stade?: string};
const rs = (f: number, d = 0, stiff = 140) => spring({frame: f - d, fps: 30, config: {damping: 14, stiffness: stiff, mass: 0.7}});
const pr = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
const nomCourt = (n: string) => { const p = n.split(' '); return p.length > 1 ? p.slice(1).join(' ') : n; };
// Nom court d'un club (pas comme un joueur : « Hull City » → « Hull », jamais « City »)
const CLUBS_COURTS: Record<string, string> = {'Manchester City': 'Man City', 'Manchester United': 'Man United', 'Paris Saint-Germain': 'PSG', 'Internazionale': 'Inter', 'Brighton & Hove Albion': 'Brighton', 'Bayern Munich': 'Bayern', 'Bayer Leverkusen': 'Leverkusen', 'Borussia Dortmund': 'Dortmund', "Borussia M'gladbach": 'Gladbach', 'Atlético Madrid': 'Atlético', 'Real Madrid': 'Real Madrid', 'Real Sociedad': 'Real Sociedad', 'Real Betis': 'Betis', 'AC Milan': 'Milan', 'AS Roma': 'Roma', 'Wolverhampton Wanderers': 'Wolves', 'Nottingham Forest': 'Forest', 'West Ham United': 'West Ham', 'Aston Villa': 'Aston Villa', 'Crystal Palace': 'Palace', 'Paris FC': 'Paris FC', 'RB Leipzig': 'Leipzig', 'Athletic Club': 'Bilbao'};
const clubCourt = (n: string) => CLUBS_COURTS[n] ?? n.replace(/^(AFC|FC|AC|AS|SC|SS|SSC|RC|OGC|1\. FC|VfB|VfL|TSG|SV)\s+/, '').replace(/\s+(FC|AFC|City|United|Hotspur|Albion|Wanderers|Town|Rovers|County|CF|SC)$/, '');
const plafond = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
const MONO = '"Courier New","DejaVu Sans Mono",monospace';
const SERIF = 'Georgia,"DejaVu Serif",serif';
const fini = (s: {scoreD?: number; scoreE?: number}) => s.scoreD != null && s.scoreE != null;
const Bas: React.FC<{o: Outils; piste: any; f: number; source?: string; compte: string; sombre?: boolean}> = ({o, piste, f, source, compte, sombre}) => (<>
  {piste ? <o.SousTitres piste={piste} f={f} sombre={sombre} /> : null}
  <o.Pied source={source} compte={compte} sombre={sombre} />
</>);

// ============ SCORE (affiche) ============

// S1. Tableau d'affichage du stade : panneau noir, chiffres jaunes en points lumineux
const ScoreTableau: React.FC<P & {s: Sc<'affiche'>}> = ({f, s, nom, compte, piste, o}) => {
  const a = rs(f, 0), cl = Math.floor(f / 8) % 2;
  const led = (t: string, taille: number, c = o.K.or) => <span style={{fontFamily: MONO, fontWeight: 700, fontSize: taille, color: c, textShadow: `0 0 18px ${c}, 0 0 4px ${c}`, letterSpacing: 6}}>{t}</span>;
  return (<AbsoluteFill>
    {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.75} /> : <AbsoluteFill style={{background: '#06080A'}} />}
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 420, left: 60, right: 60, background: '#0B0B0B', border: '14px solid #2A2A2A', borderRadius: 18, padding: '50px 30px', boxShadow: '0 30px 80px rgba(0,0,0,.8)', transform: `scale(${0.85 + 0.15 * a})`, opacity: a,
      backgroundImage: 'radial-gradient(rgba(255,255,255,.05) 2px, transparent 3px)', backgroundSize: '14px 14px'}}>
      <div style={{textAlign: 'center', marginBottom: 30}}>{led(plafond(s.competition.toUpperCase(), 22), 44, o.K.blanc)}</div>
      <div style={{display: 'flex', justifyContent: 'space-around', alignItems: 'center'}}>
        <div style={{textAlign: 'center'}}>{led(s.codeD, 110)}</div>
        <div style={{textAlign: 'center'}}>{fini(s) ? led(`${Math.round(s.scoreD! * pr(f, 10, 30))}-${Math.round(s.scoreE! * pr(f, 10, 30))}`, 190, o.K.rouge) : led('VS', 150, o.K.rouge)}</div>
        <div style={{textAlign: 'center'}}>{led(s.codeE, 110)}</div>
      </div>
      <div style={{textAlign: 'center', marginTop: 34, opacity: fini(s) ? 1 : 0.5 + 0.5 * cl}}>{led(s.quand.toUpperCase(), 54, o.K.lime)}</div>
    </div>
    <div style={{position: 'absolute', top: 1090, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: o.S, fontWeight: 800, fontSize: 50, color: '#fff', opacity: pr(f, 20, 34)}}>
      <span>{plafond(s.domicile.toUpperCase(), 16)}</span><span>{plafond(s.exterieur.toUpperCase(), 16)}</span>
    </div>
    {s.stade ? <div style={{position: 'absolute', top: 1180, left: 0, right: 0, textAlign: 'center', fontFamily: o.S, fontWeight: 600, fontSize: 40, color: o.K.gris, letterSpacing: 4, opacity: pr(f, 28, 40)}}>{s.stade.toUpperCase()}</div> : null}
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// S2. Écran coupé en diagonale aux couleurs des deux clubs, score géant au centre
const ScoreDiagonale: React.FC<P & {s: Sc<'affiche'>}> = ({f, s, nom, compte, piste, o}) => {
  const cD = o.sombre(s.couleurD), cE = o.sombre(s.couleurE);
  const a = pr(f, 0, 16), b = rs(f, 12, 180);
  return (<AbsoluteFill style={{background: o.K.noir}}>
    <div style={{position: 'absolute', inset: 0, background: cD, clipPath: `polygon(0 0, ${100 * a}% 0, ${100 * a - 40}% 100%, 0 100%)`}} />
    <div style={{position: 'absolute', inset: 0, background: cE, clipPath: `polygon(${140 - 40 * a}% 0, 100% 0, 100% 100%, ${100 - 40 * a}% 100%)`}} />
    <AbsoluteFill style={{background: 'repeating-linear-gradient(-70deg, rgba(255,255,255,.06) 0 30px, transparent 30px 60px)', transform: `translateX(${(f * 1.5) % 64}px)`}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 300, left: 70, fontFamily: o.T, fontSize: 120, color: '#fff', lineHeight: 0.9, transform: `translateX(${(1 - a) * -500}px)`}}>{plafond(clubCourt(s.domicile).toUpperCase(), 11)}</div>
    <div style={{position: 'absolute', top: 1220, right: 70, fontFamily: o.T, fontSize: 120, color: '#fff', lineHeight: 0.9, textAlign: 'right', transform: `translateX(${(1 - a) * 500}px)`}}>{plafond(clubCourt(s.exterieur).toUpperCase(), 11)}</div>
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      <div style={{background: '#fff', color: o.K.noir, fontFamily: o.T, fontSize: fini(s) ? 300 : 220, padding: '0 60px', transform: `rotate(-8deg) scale(${b})`, boxShadow: '20px 20px 0 rgba(0,0,0,.45)'}}>{fini(s) ? `${s.scoreD}-${s.scoreE}` : 'VS'}</div>
      <div style={{marginTop: 50, background: o.K.lime, color: o.K.noir, fontFamily: o.S, fontWeight: 800, fontSize: 46, padding: '8px 30px', transform: 'rotate(-8deg)', opacity: pr(f, 22, 34)}}>{plafond(`${s.competition} · ${s.quand}`.toUpperCase(), 34)}</div>
    </AbsoluteFill>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} sombre={false} />
  </AbsoluteFill>);
};

// S3. La une du journal sportif du lendemain
const ScoreJournal: React.FC<P & {s: Sc<'affiche'>}> = ({f, s, nom, compte, piste, o}) => {
  const a = rs(f, 0, 120), enc = '#14110D';
  return (<AbsoluteFill style={{background: '#2B2620'}}>
    <div style={{position: 'absolute', top: 210, left: 50, right: 50, height: 1240, background: '#F2ECDF', transform: `rotate(${(1 - a) * -12}deg) scale(${0.7 + 0.3 * a})`, opacity: a, boxShadow: '0 30px 60px rgba(0,0,0,.6)', padding: '40px 50px'}}>
      <div style={{borderBottom: `6px solid ${enc}`, paddingBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end'}}>
        <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 70, color: enc}}>Le Coup d'Envoi</span>
        <span style={{fontFamily: o.S, fontWeight: 600, fontSize: 30, color: enc}}>{s.quand.toUpperCase()}</span>
      </div>
      <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 38, color: o.K.rouge, letterSpacing: 4, marginTop: 24}}>{s.competition.toUpperCase()}</div>
      <div style={{fontFamily: o.T, fontSize: 132, color: enc, lineHeight: 0.95, marginTop: 10}}>{plafond(s.domicile.toUpperCase(), 18)}</div>
      <div style={{fontFamily: o.T, fontSize: 260, color: enc, lineHeight: 1, margin: '6px 0'}}>{fini(s) ? `${s.scoreD} - ${s.scoreE}` : 'CONTRE'}</div>
      <div style={{fontFamily: o.T, fontSize: 132, color: enc, lineHeight: 0.95}}>{plafond(s.exterieur.toUpperCase(), 18)}</div>
      <div style={{height: 300, marginTop: 30, background: '#CFC6B4', position: 'relative', overflow: 'hidden', filter: 'grayscale(1) contrast(1.1)'}}>
        {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.1} nb /> : <AbsoluteFill style={{background: 'repeating-linear-gradient(45deg, #BDB4A2 0 12px, #CFC6B4 12px 24px)'}} />}
      </div>
      {s.stade ? <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 30, color: '#55504A', marginTop: 12}}>{s.stade}</div> : null}
    </div>
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// S4. Le billet du match, déchiré au poinçon
const ScoreBillet: React.FC<P & {s: Sc<'affiche'>}> = ({f, s, nom, compte, piste, o}) => {
  const a = rs(f, 0), cD = o.sombre(s.couleurD), cE = o.sombre(s.couleurE);
  return (<AbsoluteFill>
    {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.7} /> : <o.Pelouse f={f} />}
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 360, left: 80, right: 80, transform: `translateY(${(1 - a) * 900}px) rotate(${-4 + 4 * a}deg)`}}>
      <div style={{background: '#FFF8E7', borderRadius: 24, overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.6)'}}>
        <div style={{display: 'flex', height: 30}}><div style={{flex: 1, background: cD}} /><div style={{flex: 1, background: cE}} /></div>
        <div style={{padding: '40px 50px 30px'}}>
          <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 36, color: '#8A7F6A', letterSpacing: 6}}>BILLET · {plafond(s.competition.toUpperCase(), 24)}</div>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 30}}>
            <span style={{fontFamily: o.T, fontSize: 150, color: cD}}>{s.codeD}</span>
            <span style={{fontFamily: o.T, fontSize: 170, color: o.K.noir}}>{fini(s) ? `${s.scoreD}:${s.scoreE}` : 'VS'}</span>
            <span style={{fontFamily: o.T, fontSize: 150, color: cE}}>{s.codeE}</span>
          </div>
          <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 44, color: o.K.noir, textAlign: 'center'}}>{plafond(`${s.domicile} · ${s.exterieur}`.toUpperCase(), 34)}</div>
        </div>
        <div style={{borderTop: '6px dashed #C9BDA3', margin: '0 30px'}} />
        <div style={{padding: '26px 50px 40px', display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontWeight: 700, fontSize: 36, color: o.K.noir}}>
          <span>{plafond(s.quand.toUpperCase(), 24)}</span><span>{s.stade ? plafond(s.stade.toUpperCase(), 18) : 'TRIBUNE'}</span>
        </div>
      </div>
      {fini(s) ? <div style={{position: 'absolute', top: 60, right: -20, border: `8px solid ${o.K.rouge}`, color: o.K.rouge, fontFamily: o.T, fontSize: 80, padding: '0 24px', transform: `rotate(14deg) scale(${rs(f, 22, 220)})`, opacity: 0.9}}>TERMINÉ</div> : null}
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// S5. Empilé : le club à domicile en haut, le score énorme au centre, l'extérieur en bas
const ScorePile: React.FC<P & {s: Sc<'affiche'>}> = ({f, s, nom, compte, piste, o}) => {
  const cD = o.sombre(s.couleurD), cE = o.sombre(s.couleurE);
  const a = pr(f, 0, 14), b = pr(f, 6, 20), c = rs(f, 14, 160);
  return (<AbsoluteFill style={{background: o.K.noir}}>
    <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 760 * a, background: cD}} />
    <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 900 * b, background: cE}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', fontFamily: o.T, fontSize: Math.min(150, 1500 / Math.max(6, s.domicile.length)), color: '#fff', opacity: a}}>{s.domicile.toUpperCase()}</div>
    <div style={{position: 'absolute', top: 640, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 40, transform: `scale(${c})`}}>
      {fini(s) ? [s.scoreD, s.scoreE].map((n, i) => <div key={i} style={{width: 280, height: 330, background: '#fff', color: o.K.noir, fontFamily: o.T, fontSize: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 16px 0 rgba(0,0,0,.35)'}}>{n}</div>)
        : <div style={{background: '#fff', color: o.K.noir, fontFamily: o.T, fontSize: 220, padding: '0 50px'}}>VS</div>}
    </div>
    <div style={{position: 'absolute', top: 1050, left: 0, right: 0, textAlign: 'center', fontFamily: o.T, fontSize: Math.min(150, 1500 / Math.max(6, s.exterieur.length)), color: '#fff', opacity: b}}>{s.exterieur.toUpperCase()}</div>
    <div style={{position: 'absolute', top: 1250, left: 0, right: 0, textAlign: 'center', fontFamily: o.S, fontWeight: 800, fontSize: 44, color: '#fff', letterSpacing: 5, opacity: pr(f, 24, 36)}}>{plafond(`${s.competition} · ${s.quand}`.toUpperCase(), 36)}</div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// S6. Habillage télé : photo plein écran, incrustation de score en haut comme pendant le direct
const ScoreTele: React.FC<P & {s: Sc<'affiche'>}> = ({f, s, nom, compte, piste, o}) => {
  const a = pr(f, 4, 16), cD = o.sombre(s.couleurD), cE = o.sombre(s.couleurE);
  return (<AbsoluteFill>
    {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.35} /> : <o.Pelouse f={f} />}
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 230, left: 60, display: 'flex', height: 100, boxShadow: '0 10px 30px rgba(0,0,0,.5)', transform: `translateX(${(1 - a) * -1100}px)`}}>
      <div style={{background: o.K.lime, color: o.K.noir, fontFamily: o.T, fontSize: 50, padding: '0 22px', display: 'flex', alignItems: 'center'}}>{fini(s) ? 'FIN' : 'À VENIR'}</div>
      <div style={{background: cD, color: '#fff', fontFamily: o.T, fontSize: 64, width: 190, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{s.codeD}</div>
      <div style={{background: '#fff', color: o.K.noir, fontFamily: o.T, fontSize: 70, width: 200, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{fini(s) ? `${s.scoreD}-${s.scoreE}` : 'VS'}</div>
      <div style={{background: cE, color: '#fff', fontFamily: o.T, fontSize: 64, width: 190, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{s.codeE}</div>
    </div>
    <div style={{position: 'absolute', top: 920, left: 0, right: 0, padding: '0 60px', transform: `translateX(${(1 - pr(f, 14, 28)) * 1200}px)`}}>
      <div style={{display: 'inline-block', background: o.K.noir, color: o.K.lime, fontFamily: o.S, fontWeight: 800, fontSize: 40, padding: '6px 20px', letterSpacing: 4}}>{plafond(s.competition.toUpperCase(), 28)}</div>
      <div style={{background: 'rgba(255,255,255,.94)', color: o.K.noir, fontFamily: o.T, fontSize: 92, padding: '10px 26px', lineHeight: 1.05}}>{plafond(`${clubCourt(s.domicile)} ${fini(s) ? `${s.scoreD}-${s.scoreE}` : 'contre'} ${clubCourt(s.exterieur)}`.toUpperCase(), 30)}</div>
      <div style={{display: 'inline-block', background: o.K.noir, color: '#fff', fontFamily: o.S, fontWeight: 600, fontSize: 40, padding: '6px 20px'}}>{plafond(`${s.quand}${s.stade ? ' · ' + s.stade : ''}`.toUpperCase(), 40)}</div>
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// ============ FILM DU MATCH (frise) ============
const marque = (e: {type: string}) => e.type === 'penalty' ? ' (PEN.)' : e.type === 'csc' ? ' (CSC)' : '';

// F1. Le score qui évolue : 0-0, puis chaque but fait monter le compteur
const FriseCompteur: React.FC<P & {s: Sc<'frise'>}> = ({f, s, nom, compte, piste, duree, o}) => {
  const ev = s.evenements.slice(0, 7);
  const pas = Math.max(10, Math.min(45, (duree - 30) / Math.max(1, ev.length)));
  let d = 0, e2 = 0;
  const etapes = ev.map((e) => { if (e.type !== 'rouge') { if ((e.cote === 'D') !== (e.type === 'csc')) d++; else e2++; } return {ev: e, d, x: e2}; });
  const k = Math.min(ev.length, Math.floor(Math.max(0, f - 14) / pas) + (f >= 14 ? 1 : 0));
  const cur = k ? etapes[k - 1] : {d: 0, x: 0};
  const bump = k ? rs(f, 14 + (k - 1) * pas, 260) : 1;
  return (<AbsoluteFill style={{background: `radial-gradient(circle at 50% 30%, #173B2A, ${o.K.noir} 70%)`}}>
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 230, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 40}}>
      <span style={{fontFamily: o.T, fontSize: 90, color: '#fff'}}>{s.codeD}</span>
      <span style={{fontFamily: o.T, fontSize: 260, color: o.K.lime, transform: `scale(${0.8 + 0.2 * bump})`, minWidth: 420, textAlign: 'center'}}>{cur.d}-{cur.x}</span>
      <span style={{fontFamily: o.T, fontSize: 90, color: '#fff'}}>{s.codeE}</span>
    </div>
    <div style={{position: 'absolute', top: 590, left: 80, right: 80}}>
      {etapes.map((x, i) => { const a = rs(f, 14 + i * pas, 170); const rouge = x.ev.type === 'rouge'; return (
        <div key={i} style={{display: 'flex', alignItems: 'center', gap: 26, padding: '16px 0', borderBottom: '2px solid rgba(255,255,255,.12)', opacity: a, transform: `translateY(${(1 - a) * 60}px)`}}>
          <span style={{fontFamily: o.T, fontSize: 56, color: rouge ? o.K.rouge : o.K.lime, width: 120}}>{x.ev.minute != null ? `${Math.floor(x.ev.minute)}'` : ''}</span>
          <span style={{flex: 1, fontFamily: o.S, fontWeight: 800, fontSize: 50, color: '#fff'}}>{plafond(nomCourt(x.ev.joueur).toUpperCase(), 15)}{marque(x.ev)}</span>
          <span style={{fontFamily: o.T, fontSize: 56, color: rouge ? o.K.rouge : '#fff'}}>{rouge ? 'ROUGE' : `${x.d}-${x.x}`}</span>
        </div>); })}
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// F2. Le chrono : un cadran de 90 minutes, chaque but se place sur le cercle à sa minute
const FriseChrono: React.FC<P & {s: Sc<'frise'>}> = ({f, s, nom, compte, piste, duree, o}) => {
  const ev = s.evenements.slice(0, 7);
  const cx = 540, cy = 860, R = 330;
  const tour = pr(f, 4, Math.max(40, duree - 30));
  const ang = (m: number | null) => ((Math.min(95, m ?? 45) / 90) * 360 - 90) * Math.PI / 180;
  return (<AbsoluteFill style={{background: o.K.noir}}>
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <svg width="1080" height="1920" style={{position: 'absolute'}}>
      <circle cx={cx} cy={cy} r={R} stroke="rgba(255,255,255,.15)" strokeWidth="40" fill="none" />
      <circle cx={cx} cy={cy} r={R} stroke={o.K.lime} strokeWidth="40" fill="none" strokeDasharray={`${2 * Math.PI * R * tour} 9999`} transform={`rotate(-90 ${cx} ${cy})`} />
      {[0, 15, 30, 45, 60, 75].map((m) => { const a = ang(m); return <text key={m} x={cx + Math.cos(a) * (R - 80)} y={cy + Math.sin(a) * (R - 80) + 12} fill={o.K.gris} fontFamily="Barlow Condensed" fontWeight="800" fontSize="34" textAnchor="middle">{m}'</text>; })}
    </svg>
    <div style={{position: 'absolute', top: cy - 110, left: 0, right: 0, textAlign: 'center'}}>
      <div style={{fontFamily: o.T, fontSize: 160, color: '#fff', lineHeight: 1}}>{s.scoreD ?? ''}-{s.scoreE ?? ''}</div>
      <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 44, color: o.K.lime, letterSpacing: 4}}>{s.codeD} · {s.codeE}</div>
    </div>
    {ev.map((e, i) => { const a = ang(e.minute); const vu = tour * 90 >= Math.min(90, e.minute ?? 45); const b = vu ? 1 : 0; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; // deux buts à moins de 12 minutes : une étiquette sur deux s'écarte du cercle, l'autre passe de l'autre côté du point
      let cran = 0; for (let k = i; k > 0 && Math.abs((ev[k].minute ?? 45) - (ev[k - 1].minute ?? 45)) < 12; k--) cran++;
      const dehors = (Math.cos(a) >= 0) !== (cran > 0 && cran % 2 === 0);
      return (<React.Fragment key={i}>
        <div style={{position: 'absolute', left: x - 32, top: y - 32, width: 64, height: 64, borderRadius: 32, background: e.type === 'rouge' ? o.K.rouge : '#fff', border: `6px solid ${o.sombre(e.cote === 'D' ? s.couleurD : s.couleurE)}`, transform: `scale(${b})`}} />
        <div style={{position: 'absolute', top: y - 30 + (Math.sin(a) > 0.6 ? 50 : Math.sin(a) < -0.6 ? -70 : 0) + (cran % 2 ? 55 * (Math.sin(a) < 0 ? -1 : 1) : 0), left: dehors ? x + 50 : undefined, right: dehors ? undefined : 1080 - x + 50, fontFamily: o.S, fontWeight: 800, fontSize: 38, color: '#fff', whiteSpace: 'nowrap', opacity: b, textAlign: dehors ? 'left' : 'right'}}>
          <span style={{color: e.type === 'rouge' ? o.K.rouge : o.K.lime}}>{e.minute != null ? `${Math.floor(e.minute)}' ` : ''}</span>{plafond(nomCourt(e.joueur).toUpperCase(), 12)}
        </div>
      </React.Fragment>); })}
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// F3. Les cartes de but : une carte par but, qui s'empilent comme un paquet
const FriseCartes: React.FC<P & {s: Sc<'frise'>}> = ({f, s, nom, compte, piste, duree, o}) => {
  const ev = s.evenements.slice(0, 6);
  const pas = Math.max(10, Math.min(45, (duree - 30) / Math.max(1, ev.length)));
  return (<AbsoluteFill style={{background: '#101418'}}>
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.03) 0 2px, transparent 2px 8px)'}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 220, left: 70, fontFamily: o.T, fontSize: 100, color: '#fff'}}>{s.codeD} <span style={{color: o.K.lime}}>{s.scoreD ?? ''}-{s.scoreE ?? ''}</span> {s.codeE}</div>
    {ev.map((e, i) => { const a = rs(f, 14 + i * pas, 150); const coul = o.sombre(e.cote === 'D' ? s.couleurD : s.couleurE); const rouge = e.type === 'rouge';
      return (<div key={i} style={{position: 'absolute', top: 400 + i * 170, left: e.cote === 'D' ? 70 : 230, width: 780, height: 150, background: rouge ? o.K.rouge : '#fff', borderLeft: `26px solid ${coul}`, borderRadius: 12, boxShadow: '0 14px 30px rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', padding: '0 30px', gap: 30,
        transform: `translateX(${(1 - a) * (e.cote === 'D' ? -1100 : 1100)}px) rotate(${(i % 2 ? 1.5 : -1.5)}deg)`}}>
        <span style={{fontFamily: o.T, fontSize: 90, color: rouge ? '#fff' : o.K.noir, width: 150}}>{e.minute != null ? `${Math.floor(e.minute)}'` : ''}</span>
        <div>
          <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 52, color: rouge ? '#fff' : o.K.noir, lineHeight: 1}}>{plafond(nomCourt(e.joueur).toUpperCase(), 15)}{marque(e)}</div>
          <div style={{fontFamily: o.B, fontWeight: 500, fontSize: 32, color: rouge ? '#fff' : '#555'}}>{rouge ? 'carton rouge' : e.passeur ? `passe de ${plafond(nomCourt(e.passeur), 18)}` : 'but'}</div>
        </div>
      </div>); })}
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// F4. La ligne du temps à l'horizontale, comme une barre de progression, un drapeau par but
const FriseBarre: React.FC<P & {s: Sc<'frise'>}> = ({f, s, nom, compte, piste, duree, o}) => {
  const ev = s.evenements.slice(0, 8);
  const x0 = 90, x1 = 990, y = 760;
  const t = pr(f, 6, Math.max(40, duree - 30));
  const x = (m: number | null) => x0 + (Math.min(95, m ?? 45) / 95) * (x1 - x0);
  return (<AbsoluteFill>
    <o.Pelouse f={f} />
    <AbsoluteFill style={{background: 'rgba(0,0,0,.45)'}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 240, left: 0, right: 0, textAlign: 'center', fontFamily: o.T, fontSize: 130, color: '#fff'}}>{s.codeD} <span style={{color: o.K.lime}}>{s.scoreD ?? ''}-{s.scoreE ?? ''}</span> {s.codeE}</div>
    <div style={{position: 'absolute', left: x0, top: y, width: x1 - x0, height: 26, background: 'rgba(255,255,255,.2)', borderRadius: 13}} />
    <div style={{position: 'absolute', left: x0, top: y, width: (x1 - x0) * t, height: 26, background: o.K.lime, borderRadius: 13}} />
    <div style={{position: 'absolute', left: x0 + (x1 - x0) * t - 40, top: y - 28}}><Ballon taille={80} angle={t * 1440} /></div>
    {[0, 45, 90].map((m) => <div key={m} style={{position: 'absolute', left: x(m) - 40, width: 80, top: y + 40, textAlign: 'center', fontFamily: o.S, fontWeight: 800, fontSize: 32, color: o.K.gris}}>{m}'</div>)}
    {ev.map((e, i) => { const vu = t * 95 >= (e.minute ?? 45); const a = vu ? 1 : 0; const haut = e.cote === 'D'; const rang = ev.slice(0, i).filter((z) => z.cote === e.cote).length;
      const top = haut ? y - 120 - rang * 0 : y + 90; const rouge = e.type === 'rouge';
      return (<React.Fragment key={i}>
        <div style={{position: 'absolute', left: x(e.minute) - 4, top: haut ? y - 60 : y + 26, width: 8, height: 60, background: rouge ? o.K.rouge : '#fff', opacity: a}} />
        <div style={{position: 'absolute', left: 70, right: 70, top: haut ? 470 + rang * 76 - 0 : 900 + rang * 76, display: 'flex', gap: 20, alignItems: 'center', opacity: a, transform: `translateY(${(1 - a) * 30}px)`, justifyContent: haut ? 'flex-start' : 'flex-end'}}>
          <span style={{background: rouge ? o.K.rouge : o.sombre(haut ? s.couleurD : s.couleurE), color: '#fff', fontFamily: o.T, fontSize: 44, padding: '2px 14px'}}>{e.minute != null ? `${Math.floor(e.minute)}'` : ''}</span>
          <span style={{fontFamily: o.S, fontWeight: 800, fontSize: 46, color: '#fff'}}>{plafond(nomCourt(e.joueur).toUpperCase(), 16)}{marque(e)}</span>
        </div>
      </React.Fragment>); void top; })}
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// ============ STATS (duel) ============

// D1. Les anneaux : la possession en grand anneau, les autres stats en petits anneaux
const DuelAnneaux: React.FC<P & {s: Sc<'duel'>}> = ({f, s, nom, compte, piste, o}) => {
  const cD = o.sombre(s.couleurD), cE = o.sombre(s.couleurE);
  const lignes = s.lignes.slice(0, 4);
  const Anneau: React.FC<{d: number; e: number; r: number; x: number; y: number; texte: string; delai: number; grand?: boolean}> = ({d, e, r, x, y, texte, delai, grand}) => {
    const a = pr(f, delai, delai + 30), tot = Math.max(1, d + e), c = 2 * Math.PI * r;
    return (<div style={{position: 'absolute', left: x - r - 30, top: y - r - 30, width: 2 * r + 60, textAlign: 'center'}}>
      <svg width={2 * r + 60} height={2 * r + 60}>
        <circle cx={r + 30} cy={r + 30} r={r} stroke={cE} strokeWidth={grand ? 50 : 30} fill="none" opacity={0.9} />
        <circle cx={r + 30} cy={r + 30} r={r} stroke={cD} strokeWidth={grand ? 50 : 30} fill="none" strokeDasharray={`${c * (d / tot) * a} ${c}`} transform={`rotate(-90 ${r + 30} ${r + 30})`} />
        <circle cx={r + 30} cy={r + 30} r={r} stroke="#fff" strokeWidth={grand ? 54 : 34} fill="none" strokeDasharray={`6 ${c}`} strokeDashoffset={-c * (d / tot) * a} transform={`rotate(-90 ${r + 30} ${r + 30})`} />
      </svg>
      <div style={{position: 'absolute', top: r - (grand ? 60 : 30), left: 0, right: 0, fontFamily: o.T, fontSize: grand ? 110 : 56, color: '#fff', lineHeight: 1}}>{Math.round(d * a)}<span style={{color: o.K.gris}}>/</span>{Math.round(e * a)}</div>
      <div style={{fontFamily: o.S, fontWeight: 800, fontSize: grand ? 46 : 34, color: o.K.lime, letterSpacing: 3, marginTop: -10}}>{texte.toUpperCase()}</div>
    </div>);
  };
  return (<AbsoluteFill style={{background: `linear-gradient(180deg, #0E1A14, ${o.K.noir})`}}>
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 220, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 30, fontFamily: o.T, fontSize: 80}}>
      <span style={{background: cD, color: '#fff', padding: '0 24px'}}>{s.codeD}</span><span style={{color: '#fff'}}>{s.scoreD ?? ''}-{s.scoreE ?? ''}</span><span style={{background: cE, color: '#fff', padding: '0 24px'}}>{s.codeE}</span>
    </div>
    {lignes[0] ? <Anneau {...lignes[0]} r={220} x={540} y={640} delai={8} grand /> : null}
    {lignes.slice(1).map((l, i) => <Anneau key={i} {...l} r={95} x={[200, 540, 880][i]} y={1180} delai={22 + i * 8} />)}
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// D2. Les colonnes : deux colonnes qui montent face à face pour chaque stat
const DuelColonnes: React.FC<P & {s: Sc<'duel'>}> = ({f, s, nom, compte, piste, o}) => {
  const cD = o.sombre(s.couleurD), cE = o.sombre(s.couleurE);
  const lignes = s.lignes.slice(0, 4), base = 1330, haut = 640;
  return (<AbsoluteFill style={{background: o.K.noir}}>
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.05) 0 2px, transparent 2px 100px)'}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 230, left: 70, right: 70, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
      <span style={{fontFamily: o.T, fontSize: 90, color: '#fff', borderBottom: `14px solid ${cD}`}}>{s.codeD}</span>
      <span style={{fontFamily: o.T, fontSize: 120, color: o.K.lime}}>{s.scoreD ?? ''}-{s.scoreE ?? ''}</span>
      <span style={{fontFamily: o.T, fontSize: 90, color: '#fff', borderBottom: `14px solid ${cE}`}}>{s.codeE}</span>
    </div>
    {lignes.map((l, i) => { const a = pr(f, 10 + i * 10, 40 + i * 10); const m = Math.max(1, l.d, l.e); const w = 940 / lignes.length; const x = 70 + i * w;
      return (<div key={i} style={{position: 'absolute', left: x, width: w, top: haut - 40, height: base - haut + 160}}>
        {[l.d, l.e].map((v, k) => { const h = (base - haut) * (v / m) * a; return (<div key={k} style={{position: 'absolute', bottom: 160, left: w / 2 - 80 + k * 84, width: 74, height: h, background: k ? cE : cD, border: '3px solid rgba(255,255,255,.7)'}}>
          <div style={{position: 'absolute', top: -64, left: -20, right: -20, textAlign: 'center', fontFamily: o.T, fontSize: 54, color: (k ? l.e > l.d : l.d >= l.e) ? o.K.lime : '#fff'}}>{Math.round(v * a)}</div>
        </div>); })}
        <div style={{position: 'absolute', bottom: 60, left: 0, right: 0, textAlign: 'center', fontFamily: o.S, fontWeight: 800, fontSize: 32, color: '#fff', letterSpacing: 2, lineHeight: 1}}>{l.texte.toUpperCase()}</div>
      </div>); })}
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// D3. Le face-à-face : écran coupé en deux, chaque moitié prend la place de sa possession
const DuelMoities: React.FC<P & {s: Sc<'duel'>}> = ({f, s, nom, compte, piste, o}) => {
  const cD = o.sombre(s.couleurD), cE = o.sombre(s.couleurE);
  const l0 = s.lignes[0], part = l0 ? l0.d / Math.max(1, l0.d + l0.e) : 0.5;
  const p = 0.5 + (part - 0.5) * pr(f, 6, 30);
  return (<AbsoluteFill>
    <div style={{position: 'absolute', top: 0, bottom: 0, left: 0, width: `${p * 100}%`, background: cD}} />
    <div style={{position: 'absolute', top: 0, bottom: 0, right: 0, width: `${(1 - p) * 100}%`, background: cE}} />
    <div style={{position: 'absolute', top: 0, bottom: 0, left: `calc(${p * 100}% - 6px)`, width: 12, background: '#fff'}} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.2), rgba(0,0,0,.55))'}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 240, left: 60, fontFamily: o.T, fontSize: 110, color: '#fff'}}>{s.codeD}</div>
    <div style={{position: 'absolute', top: 240, right: 60, fontFamily: o.T, fontSize: 110, color: '#fff'}}>{s.codeE}</div>
    {s.lignes.slice(0, 4).map((l, i) => { const a = rs(f, 14 + i * 9, 170); return (
      <div key={i} style={{position: 'absolute', top: 470 + i * 240, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: a, transform: `scale(${0.8 + 0.2 * a})`}}>
        <span style={{fontFamily: o.T, fontSize: 150, color: l.d >= l.e ? o.K.lime : '#fff', width: 260}}>{l.d}</span>
        <span style={{background: o.K.noir, color: '#fff', fontFamily: o.S, fontWeight: 800, fontSize: 40, padding: '8px 22px', letterSpacing: 3}}>{l.texte.toUpperCase()}</span>
        <span style={{fontFamily: o.T, fontSize: 150, color: l.e > l.d ? o.K.lime : '#fff', width: 260, textAlign: 'right'}}>{l.e}</span>
      </div>); })}
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// D4. La fiche technique : tableau sobre, le meilleur chiffre de chaque ligne encadré
const DuelFiche: React.FC<P & {s: Sc<'duel'>}> = ({f, s, nom, compte, piste, o}) => {
  const enc = '#121212';
  return (<AbsoluteFill style={{background: '#EDEBE6'}}>
    <AbsoluteFill style={{background: 'repeating-linear-gradient(90deg, rgba(0,0,0,.035) 0 2px, transparent 2px 60px)'}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 230, left: 70, right: 70, borderTop: `10px solid ${enc}`, paddingTop: 20}}>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: o.T, fontSize: 96, color: enc}}>
        <span>{s.codeD}</span><span style={{color: o.K.rouge}}>{s.scoreD ?? ''}-{s.scoreE ?? ''}</span><span>{s.codeE}</span>
      </div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 36, color: '#555', textAlign: 'center'}}>fiche technique</div>
    </div>
    <div style={{position: 'absolute', top: 520, left: 70, right: 70}}>
      {s.lignes.slice(0, 5).map((l, i) => { const a = pr(f, 10 + i * 8, 24 + i * 8); const boite = (v: number, mieux: boolean) => <span style={{fontFamily: o.T, fontSize: 100, color: enc, width: 220, textAlign: 'center', border: mieux ? `6px solid ${enc}` : '6px solid transparent', lineHeight: 1.1}}>{v}</span>;
        return (<div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 0', borderBottom: `3px solid ${enc}`, opacity: a, transform: `translateX(${(1 - a) * 80}px)`}}>
          {boite(l.d, l.d > l.e)}
          <span style={{fontFamily: o.S, fontWeight: 800, fontSize: 44, color: enc, letterSpacing: 3}}>{l.texte.toUpperCase()}</span>
          {boite(l.e, l.e > l.d)}
        </div>); })}
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} sombre />
  </AbsoluteFill>);
};

// ============ CLASSEMENT ============

// C1. Le podium : les trois premiers sur les marches, l'équipe du jour mise en avant si elle y est
const ClassementPodium: React.FC<P & {s: Sc<'classement'>}> = ({f, s, nom, compte, piste, o}) => {
  const top = s.rangs.filter((r) => r.rang <= 3).sort((a, b) => a.rang - b.rang);
  const moi = s.rangs.find((r) => r.equipe === s.equipe);
  const ordre = [top[1], top[0], top[2]].filter(Boolean);
  const H: Record<number, number> = {1: 520, 2: 380, 3: 280};
  return (<AbsoluteFill style={{background: `radial-gradient(circle at 50% 20%, #24402F, ${o.K.noir} 70%)`}}>
    {s.photo ? <AbsoluteFill style={{opacity: 0.3}}><PhotoFond photo={s.photo} f={f} sombre={0.6} /></AbsoluteFill> : null}
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center', fontFamily: o.T, fontSize: 90, color: o.K.lime}}>{s.competition.toUpperCase()}</div>
    {ordre.map((r, i) => { const h = H[r.rang] ?? 240; const a = rs(f, 8 + (3 - r.rang) * 8, 150); const lui = r.equipe === s.equipe; return (
      <div key={r.equipe} style={{position: 'absolute', left: 70 + i * 320, width: 300, bottom: 560, height: h * a, background: lui ? o.K.lime : r.rang === 1 ? o.K.or : 'rgba(255,255,255,.85)', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 20, overflow: 'visible'}}>
        <div style={{position: 'absolute', top: -150, left: -10, right: -10, textAlign: 'center', fontFamily: o.S, fontWeight: 800, fontSize: 42, color: '#fff', lineHeight: 1.05, opacity: a}}>{plafond(r.equipe.toUpperCase(), 14)}<div style={{fontFamily: o.T, fontSize: 56, color: o.K.lime}}>{r.points} PTS</div></div>
        <span style={{fontFamily: o.T, fontSize: 150, color: o.K.noir, lineHeight: 1}}>{r.rang}</span>
      </div>); })}
    {moi && moi.rang > 3 ? <div style={{position: 'absolute', bottom: 430, left: 70, right: 70, background: o.K.lime, color: o.K.noir, display: 'flex', alignItems: 'center', padding: '14px 30px', opacity: pr(f, 34, 46)}}>
      <span style={{fontFamily: o.T, fontSize: 80, width: 130}}>{moi.rang}e</span><span style={{flex: 1, fontFamily: o.S, fontWeight: 800, fontSize: 54}}>{plafond(moi.equipe.toUpperCase(), 18)}</span><span style={{fontFamily: o.T, fontSize: 70}}>{moi.points} PTS</span>
    </div> : null}
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// C2. L'écart : le rang de l'équipe en chiffre géant, et la distance en points avec le premier et le suivant
const ClassementEcart: React.FC<P & {s: Sc<'classement'>}> = ({f, s, nom, compte, piste, o}) => {
  const rangs = [...s.rangs].sort((a, b) => a.rang - b.rang);
  const i = Math.max(0, rangs.findIndex((r) => r.equipe === s.equipe));
  const moi = rangs[i], tete = rangs[0], suiv = rangs[i + 1], prec = rangs[i - 1];
  const a = rs(f, 0, 120);
  const ligne = (r: typeof moi | undefined, t: string, d: number) => r ? <div style={{display: 'flex', alignItems: 'center', gap: 24, padding: '18px 0', borderTop: '3px solid rgba(255,255,255,.15)', opacity: pr(f, d, d + 12)}}>
    <span style={{fontFamily: o.T, fontSize: 64, color: o.K.lime, width: 120}}>{r.points - moi.points > 0 ? '+' : ''}{r.points - moi.points}</span>
    <span style={{flex: 1, fontFamily: o.S, fontWeight: 800, fontSize: 46, color: '#fff'}}>{t} : {plafond(r.equipe.toUpperCase(), 16)}</span>
    <span style={{fontFamily: o.T, fontSize: 56, color: o.K.gris}}>{r.rang}e</span>
  </div> : null;
  return (<AbsoluteFill style={{background: o.K.noir}}>
    {s.photo ? <AbsoluteFill style={{opacity: 0.4}}><PhotoFond photo={s.photo} f={f} sombre={0.6} /></AbsoluteFill> : null}
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 220, left: 70, fontFamily: o.S, fontWeight: 800, fontSize: 48, color: o.K.lime, letterSpacing: 5}}>{s.competition.toUpperCase()}</div>
    <div style={{position: 'absolute', top: 260, left: 50, fontFamily: o.T, fontSize: 520, color: '#fff', lineHeight: 1, transform: `scale(${a})`, transformOrigin: 'left center'}}>{moi?.rang}<span style={{fontSize: 200, color: o.K.lime}}>{moi?.rang === 1 ? 'er' : 'e'}</span></div>
    <div style={{position: 'absolute', top: 850, left: 70, right: 70}}>
      <div style={{fontFamily: o.T, fontSize: 100, color: '#fff', lineHeight: 1}}>{plafond(moi?.equipe.toUpperCase() ?? '', 16)}</div>
      <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 50, color: o.K.gris, marginBottom: 20}}>{moi?.points} POINTS{moi?.joues ? ` · ${moi.joues} MATCHS` : ''}</div>
      {i > 0 ? ligne(tete, 'Le leader', 20) : ligne(suiv, 'Le 2e', 20)}
      {i > 1 ? ligne(prec, 'Juste devant', 28) : null}
      {i > 0 ? ligne(suiv, 'Juste derrière', 36) : null}
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// C3. Les barres de points : chaque équipe a une barre proportionnelle à ses points
const ClassementBarres: React.FC<P & {s: Sc<'classement'>}> = ({f, s, nom, compte, piste, o}) => {
  const rangs = s.rangs.slice(0, 8), max = Math.max(1, ...rangs.map((r) => r.points));
  return (<AbsoluteFill style={{background: `linear-gradient(180deg, ${o.K.gazon} 0%, ${o.K.noir} 80%)`}}>
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 230, left: 70, fontFamily: o.T, fontSize: 90, color: '#fff'}}>{s.competition.toUpperCase()}</div>
    <div style={{position: 'absolute', top: 390, left: 70, right: 70}}>
      {rangs.map((r, i) => { const a = pr(f, 8 + i * 5, 34 + i * 5); const lui = r.equipe === s.equipe; return (
        <div key={r.equipe} style={{display: 'flex', alignItems: 'center', gap: 18, marginBottom: 22}}>
          <span style={{fontFamily: o.T, fontSize: 54, color: lui ? o.K.lime : o.K.gris, width: 70}}>{r.rang}</span>
          <div style={{flex: 1, position: 'relative', height: 96}}>
            <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(r.points / max) * 100 * a}%`, background: lui ? o.K.lime : 'rgba(255,255,255,.18)', borderRadius: 8}} />
            <span style={{position: 'absolute', left: 20, top: 16, fontFamily: o.S, fontWeight: 800, fontSize: 50, color: lui ? o.K.noir : '#fff', whiteSpace: 'nowrap'}}>{plafond(r.equipe.toUpperCase(), 17)}</span>
          </div>
          <span style={{fontFamily: o.T, fontSize: 60, color: '#fff', width: 100, textAlign: 'right'}}>{Math.round(r.points * a)}</span>
        </div>); })}
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// C4. L'ascenseur : la colonne du classement défile et s'arrête sur l'équipe du jour, en grand
const ClassementAscenseur: React.FC<P & {s: Sc<'classement'>}> = ({f, s, nom, compte, piste, o}) => {
  const rangs = [...s.rangs].sort((a, b) => a.rang - b.rang);
  const i = Math.max(0, rangs.findIndex((r) => r.equipe === s.equipe));
  const H = 170, haut = (2 - Math.min(i, 2)) * H, cible = 900 - haut - i * H, y0 = 900 + 3 * H; // 1re ou 2e : le cadre remonte, pas de vide au-dessus
  const y = y0 + (cible - y0) * pr(f, 4, 40);
  return (<AbsoluteFill style={{background: '#0B1020'}}>
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 220, left: 70, fontFamily: o.S, fontWeight: 800, fontSize: 50, color: o.K.lime, letterSpacing: 5}}>{s.competition.toUpperCase()}</div>
    <div style={{position: 'absolute', top: 820 - haut, left: 40, right: 40, height: 250, border: `8px solid ${o.K.lime}`, borderRadius: 20, boxShadow: `0 0 60px ${o.K.lime}55`, opacity: pr(f, 36, 46)}} />
    <div style={{position: 'absolute', top: 330, left: 0, right: 0, height: 1180, overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 15%, #000 85%, transparent)'}}>
      {rangs.map((r, k) => { const lui = k === i; const yy = y + k * H - 330; return (
        <div key={r.equipe} style={{position: 'absolute', top: yy, left: 80, right: 80, height: H, display: 'flex', alignItems: 'center', gap: 30, opacity: lui ? 1 : 0.55}}>
          <span style={{fontFamily: o.T, fontSize: lui ? 150 : 90, color: lui ? o.K.lime : '#fff', width: 200}}>{r.rang}</span>
          <span style={{flex: 1, fontFamily: o.S, fontWeight: 800, fontSize: lui ? 70 : 52, color: '#fff'}}>{plafond(r.equipe.toUpperCase(), lui ? 14 : 18)}</span>
          <span style={{fontFamily: o.T, fontSize: lui ? 90 : 60, color: lui ? o.K.lime : '#fff'}}>{r.points}</span>
        </div>); })}
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// ============ HOMME DU MATCH (joueur) ============

// J1. La carte à collectionner : cadre doré, photo, note de ses chiffres du jour
const JoueurCarte: React.FC<P & {s: Sc<'joueur'>}> = ({f, s, nom, compte, piste, o}) => {
  const coul = o.sombre(s.couleur), a = rs(f, 0, 110);
  const tourne = interpolate(f, [0, 22], [90, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (<AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, ${coul}, ${o.K.noir} 75%)`}}>
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 240, left: 150, width: 780, height: 1120, borderRadius: 40, padding: 18, background: `linear-gradient(135deg, #F7D774, #B8860B 40%, #FFE9A8 60%, #A97A10)`, transform: `perspective(1600px) rotateY(${tourne}deg) scale(${0.9 + 0.1 * a})`, boxShadow: '0 40px 80px rgba(0,0,0,.7)'}}>
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 28, overflow: 'hidden', background: coul}}>
        {s.photo ? <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 700}}><PhotoFond photo={s.photo} f={f} sombre={0.1} /></div> : <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 700, background: `repeating-linear-gradient(-45deg, rgba(255,255,255,.08) 0 40px, transparent 40px 80px)`}} />}
        <div style={{position: 'absolute', top: 30, left: 30, background: o.K.noir, color: o.K.or, fontFamily: o.T, fontSize: 70, padding: '0 22px'}}>MVP</div>
        <div style={{position: 'absolute', top: 640, left: 0, right: 0, bottom: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0), #111 12%)', padding: '70px 40px 0'}}>
          <div style={{fontFamily: o.T, fontSize: Math.min(110, 1300 / Math.max(6, s.nom.length)), color: '#fff', lineHeight: 1}}>{s.nom.toUpperCase()}</div>
          <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 40, color: o.K.or, letterSpacing: 4}}>{s.club.toUpperCase()}</div>
          <div style={{display: 'flex', gap: 30, marginTop: 24}}>
            {(s.elements ?? []).slice(0, 3).map((e, i) => <div key={i} style={{flex: 1, borderTop: `6px solid ${o.K.or}`, paddingTop: 8, opacity: pr(f, 24 + i * 6, 36 + i * 6)}}>
              <div style={{fontFamily: o.T, fontSize: 90, color: '#fff', lineHeight: 1}}>{e.valeur}</div><div style={{fontFamily: o.S, fontWeight: 800, fontSize: 30, color: o.K.gris}}>{e.texte.toUpperCase()}</div></div>)}
          </div>
        </div>
      </div>
    </div>
    <Credit photo={s.photo} f={f} />
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// J2. Le nom à la verticale : nom de famille géant le long de l'écran, photo à droite
const JoueurVertical: React.FC<P & {s: Sc<'joueur'>}> = ({f, s, nom, compte, piste, o}) => {
  const coul = o.sombre(s.couleur);
  const parts = s.nom.split(' '); const famille = parts.length > 1 ? parts.slice(1).join(' ') : s.nom; const prenom = parts.length > 1 ? parts[0] : '';
  const a = pr(f, 0, 24);
  return (<AbsoluteFill style={{background: o.K.noir}}>
    <div style={{position: 'absolute', top: 0, bottom: 0, right: 0, width: 640, overflow: 'hidden'}}>
      {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.2} teinte={coul} /> : <AbsoluteFill style={{background: coul}} />}
    </div>
    <div style={{position: 'absolute', top: 0, bottom: 0, left: 0, width: 440, background: coul}} />
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', left: 60, top: 1500, transformOrigin: 'left top', transform: `rotate(-90deg) translateX(${(1 - a) * -600}px)`, whiteSpace: 'nowrap', fontFamily: o.T, fontSize: Math.min(330, 3600 / Math.max(5, famille.length)), color: '#fff', lineHeight: 1}}>{famille.toUpperCase()}</div>
    <div style={{position: 'absolute', top: 260, left: 470, fontFamily: o.S, fontWeight: 800, fontSize: 56, color: o.K.lime, letterSpacing: 6, opacity: pr(f, 10, 22)}}>{prenom.toUpperCase()}</div>
    <div style={{position: 'absolute', top: 340, left: 470, background: '#fff', color: o.K.noir, fontFamily: o.S, fontWeight: 800, fontSize: 40, padding: '4px 20px', opacity: pr(f, 14, 26)}}>{plafond(s.club.toUpperCase(), 20)}</div>
    <div style={{position: 'absolute', top: 980, left: 470, right: 60}}>
      {(s.elements ?? []).slice(0, 3).map((e, i) => { const c = rs(f, 20 + i * 8, 170); return <div key={i} style={{background: 'rgba(0,0,0,.6)', borderLeft: `10px solid ${o.K.lime}`, padding: '8px 22px', marginBottom: 18, transform: `translateX(${(1 - c) * 600}px)`}}>
        <span style={{fontFamily: o.T, fontSize: 90, color: o.K.lime}}>{e.valeur} </span><span style={{fontFamily: o.S, fontWeight: 800, fontSize: 40, color: '#fff'}}>{e.texte.toUpperCase()}</span></div>; })}
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// J3. Le projecteur : fond noir, un faisceau de lumière tombe sur le nom du joueur
const JoueurProjecteur: React.FC<P & {s: Sc<'joueur'>}> = ({f, s, nom, compte, piste, o}) => {
  const a = pr(f, 0, 20), x = 540 + Math.sin(f / 30) * 40;
  return (<AbsoluteFill style={{background: '#050505'}}>
    {s.photo ? <AbsoluteFill style={{opacity: 0.55 * a, WebkitMaskImage: `radial-gradient(ellipse 420px 700px at ${x}px 700px, #000 40%, transparent 75%)`}}><PhotoFond photo={s.photo} f={f} sombre={0.15} /></AbsoluteFill> : null}
    <div style={{position: 'absolute', top: -200, left: x - 500, width: 1000, height: 1700, background: `radial-gradient(ellipse at 50% 0%, rgba(255,255,230,.35), transparent 65%)`, clipPath: 'polygon(45% 0, 55% 0, 100% 100%, 0 100%)', opacity: a}} />
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 1040, left: 0, right: 0, textAlign: 'center'}}>
      <div style={{fontFamily: o.T, fontSize: Math.min(170, 1900 / Math.max(6, s.nom.length)), color: '#fff', lineHeight: 1, textShadow: '0 0 40px rgba(255,255,220,.5)', opacity: a, letterSpacing: 4 * (1 - a) + 2}}>{s.nom.toUpperCase()}</div>
      <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 46, color: o.K.lime, letterSpacing: 6, marginTop: 10, opacity: pr(f, 14, 26)}}>{s.club.toUpperCase()}</div>
      <div style={{display: 'flex', justifyContent: 'center', gap: 60, marginTop: 30}}>
        {(s.elements ?? []).slice(0, 3).map((e, i) => <div key={i} style={{opacity: pr(f, 22 + i * 6, 34 + i * 6)}}><div style={{fontFamily: o.T, fontSize: 110, color: o.K.or, lineHeight: 1}}>{e.valeur}</div><div style={{fontFamily: o.S, fontWeight: 800, fontSize: 32, color: '#fff'}}>{e.texte.toUpperCase()}</div></div>)}
      </div>
    </div>
    <Bas o={o} piste={piste} f={f} source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// Les variantes par type d'écran (la position 0 reste l'écran d'origine, dans Sport.tsx / Ecrans.tsx)
export const VARIANTES: Record<string, React.FC<any>[]> = {
  affiche: [ScoreTableau, ScoreDiagonale, ScoreJournal, ScoreBillet, ScorePile, ScoreTele],
  frise: [FriseCompteur, FriseChrono, FriseCartes, FriseBarre],
  duel: [DuelAnneaux, DuelColonnes, DuelMoities, DuelFiche],
  classement: [ClassementPodium, ClassementEcart, ClassementBarres, ClassementAscenseur],
  joueur: [JoueurCarte, JoueurVertical, JoueurProjecteur],
};
