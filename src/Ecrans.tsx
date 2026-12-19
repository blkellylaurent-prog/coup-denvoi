// Écrans dessinés à partir des données ESPN : frise des buts, duel de stats, composition, classement, carte joueur.
// Chacun a sa propre mise en page, pour que la vidéo ne répète pas le même écran d'une scène à l'autre.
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
const rs = (f: number, d = 0, stiff = 140) => spring({frame: f - d, fps: 30, config: {damping: 14, stiffness: stiff, mass: 0.7}});
const pr = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
const nomCourt = (n: string) => { const p = n.split(' '); return p.length > 1 ? p.slice(1).join(' ') : n; };
const plafond = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

// Bandeau de score compact (codes et score) en haut des écrans de match
const EnteteMatch: React.FC<{f: number; o: Outils; s: {codeD: string; codeE: string; couleurD: string; couleurE: string; scoreD?: number; scoreE?: number}}> = ({f, o, s}) => {
  const a = rs(f, 2);
  return (
    <div style={{position: 'absolute', top: 220, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26, opacity: a, transform: `translateY(${(1 - a) * -60}px)`}}>
      {[[s.codeD, s.couleurD], ['score'], [s.codeE, s.couleurE]].map(([c, col], i) => (c === 'score'
        ? <div key={i} style={{fontFamily: o.T, fontSize: 120, color: o.K.blanc, minWidth: 220, textAlign: 'center'}}>{s.scoreD ?? ''}<span style={{color: o.K.lime}}> - </span>{s.scoreE ?? ''}</div>
        : <div key={i} style={{background: o.sombre(col), color: '#fff', fontFamily: o.T, fontSize: 64, padding: '10px 28px', border: '5px solid #fff', minWidth: 170, textAlign: 'center'}}>{c}</div>))}
    </div>
  );
};

// 1. FRISE : la ligne du temps du match, de haut (0') en bas (90'), les buts et cartons rouges apparaissent à leur minute
export const Frise: React.FC<P & {s: Extract<SceneSport, {type: 'frise'}>}> = ({f, s, nom, compte, piste, duree, o}) => {
  const haut = 470, bas = 1480;
  const y = (m: number | null) => haut + (Math.min(95, Math.max(0, m ?? 45)) / 95) * (bas - haut);
  const ev = s.evenements.slice(0, 8);
  // positions : à leur minute, mais jamais à moins de 130 px du précédent du même côté (sinon les noms se chevauchent)
  const pos: number[] = [];
  const dernier: Record<string, number> = {};
  for (const e of ev) { const p = Math.max(y(e.minute), (dernier[e.cote] ?? -1e9) + (e.passeur ? 165 : 125)); pos.push(p); dernier[e.cote] = p; }
  const pas = Math.max(8, Math.min(40, (duree - 40) / Math.max(1, ev.length)));
  const ligne = pr(f, 4, 30);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: `linear-gradient(180deg, #0A2418 0%, ${o.K.noir} 100%)`}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <EnteteMatch f={f} o={o} s={s} />
    <div style={{position: 'absolute', left: 535, top: haut, width: 10, height: (bas - haut) * ligne, background: 'rgba(255,255,255,.35)', borderRadius: 5}} />
    {[0, 45, 90].map((m) => <div key={m} style={{position: 'absolute', left: 470, width: 140, top: y(m) - 22, textAlign: 'center', fontFamily: o.S, fontWeight: 800, fontSize: 34, color: o.K.gris, opacity: ligne}}><span style={{background: '#0A2418', padding: '0 10px'}}>{`${m}'`}</span></div>)}
    {ev.map((e, i) => {
      const a = rs(f, 16 + i * pas, 170);
      const gauche = e.cote === 'D';
      const coul = o.sombre(gauche ? s.couleurD : s.couleurE);
      // à l'apparition d'un but, un ballon part du centre et file vers le côté de l'équipe qui marque
      const t0 = 16 + i * pas;
      const vol = interpolate(f, [t0 - 10, t0], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
      const ballon = e.type !== 'rouge' && f >= t0 - 10 && f < t0 + 4 ? <div style={{position: 'absolute', left: 540 - 35 + (gauche ? -1 : 1) * vol * 300, top: pos[i] - 35 - Math.sin(vol * Math.PI) * 120}}><Ballon taille={70} angle={vol * 720} /></div> : null;
      const eclair = e.type !== 'rouge' ? <div style={{position: 'absolute', left: gauche ? 30 : 530, top: pos[i] - 90, width: 520, height: 180, background: `radial-gradient(ellipse, ${o.K.lime}66, transparent 70%)`, opacity: interpolate(f, [t0, t0 + 4, t0 + 16], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} /> : null;
      const icone = e.type === 'rouge' ? <div style={{width: 34, height: 46, background: o.K.rouge, borderRadius: 4}} /> : <div style={{width: 44, height: 44, borderRadius: 22, background: '#fff', border: `6px solid ${coul}`}} />;
      return (<React.Fragment key={i}>{eclair}{ballon}<div style={{position: 'absolute', top: pos[i] - 50, left: gauche ? 60 : 560, width: 460, display: 'flex', flexDirection: gauche ? 'row-reverse' : 'row', alignItems: 'center', gap: 18, opacity: a, transform: `translateX(${(1 - a) * (gauche ? -200 : 200)}px)`}}>
        {icone}
        <div style={{textAlign: gauche ? 'right' : 'left'}}>
          <div style={{fontFamily: o.T, fontSize: 54, color: e.type === 'rouge' ? o.K.rouge : o.K.lime, lineHeight: 1}}>{e.minute != null ? `${Math.floor(e.minute)}'` : ''}{e.type === 'penalty' ? ' PEN.' : e.type === 'csc' ? ' CSC' : ''}</div>
          <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 46, color: '#fff', lineHeight: 1.05}}>{plafond(nomCourt(e.joueur).toUpperCase(), 16)}</div>
          {e.passeur ? <div style={{fontFamily: o.B, fontWeight: 500, fontSize: 32, color: o.K.gris}}>passe de {plafond(nomCourt(e.passeur), 18)}</div> : null}
        </div>
      </div></React.Fragment>);
    })}
    {piste ? <o.SousTitres piste={piste} f={f} /> : null}
    <o.Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// 2. DUEL : barres face à face aux couleurs des deux équipes
export const Duel: React.FC<P & {s: Extract<SceneSport, {type: 'duel'}>}> = ({f, s, nom, compte, piste, o}) => {
  const cD = o.sombre(s.couleurD), cE = o.sombre(s.couleurE);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: `linear-gradient(90deg, ${cD} 0%, ${o.K.noir} 45%, ${o.K.noir} 55%, ${cE} 100%)`, opacity: 0.55}} />
    <AbsoluteFill style={{background: 'rgba(0,0,0,.35)'}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <EnteteMatch f={f} o={o} s={s} />
    <AbsoluteFill style={{justifyContent: 'center', padding: '260px 70px 260px', gap: 70}}>
      {s.lignes.slice(0, 4).map((l, i) => {
        const a = pr(f, 14 + i * 12, 44 + i * 12);
        const tot = Math.max(1, l.d + l.e);
        const pd = l.d / tot;
        return (<div key={i} style={{opacity: pr(f, 10 + i * 12, 20 + i * 12)}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14}}>
            <span style={{fontFamily: o.T, fontSize: 96, color: l.d >= l.e ? o.K.lime : '#fff', lineHeight: 0.9}}>{Math.round(l.d * a)}</span>
            <span style={{fontFamily: o.S, fontWeight: 800, fontSize: 46, color: '#fff', letterSpacing: 4}}>{l.texte.toUpperCase()}</span>
            <span style={{fontFamily: o.T, fontSize: 96, color: l.e > l.d ? o.K.lime : '#fff', lineHeight: 0.9}}>{Math.round(l.e * a)}</span>
          </div>
          <div style={{display: 'flex', height: 38, background: 'rgba(255,255,255,.12)', borderRadius: 19, overflow: 'hidden'}}>
            <div style={{width: `${pd * 100 * a}%`, background: cD, borderRight: '4px solid #fff'}} />
            <div style={{flex: 1}} />
            <div style={{width: `${(1 - pd) * 100 * a}%`, background: cE, borderLeft: '4px solid #fff'}} />
          </div>
        </div>);
      })}
    </AbsoluteFill>
    {piste ? <o.SousTitres piste={piste} f={f} /> : null}
    <o.Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// 3. COMPO : le terrain vu de haut, gardien en bas, attaque en haut
export const Compo: React.FC<P & {s: Extract<SceneSport, {type: 'compo'}>}> = ({f, s, nom, compte, piste, o}) => {
  const coul = o.sombre(s.couleur);
  const lignes = s.lignesCompo;
  const xT = 90, xL = 990, yH = 430, yB = 1530;
  const yLigne = (i: number) => yB - 60 - (i / Math.max(1, lignes.length - 1)) * (yB - yH - 140);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: '#0F4A2A'}} />
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.05) 0 110px, transparent 110px 220px)'}} />
    <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.5 * pr(f, 0, 14)}}>
      <rect x={xT} y={yH} width={xL - xT} height={yB - yH} stroke="#fff" strokeWidth="5" fill="none" />
      <line x1={xT} y1={(yH + yB) / 2} x2={xL} y2={(yH + yB) / 2} stroke="#fff" strokeWidth="5" />
      <circle cx="540" cy={(yH + yB) / 2} r="110" stroke="#fff" strokeWidth="5" fill="none" />
      <rect x="330" y={yB - 170} width="420" height="170" stroke="#fff" strokeWidth="5" fill="none" />
      <rect x="330" y={yH} width="420" height="170" stroke="#fff" strokeWidth="5" fill="none" />
    </svg>
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center', opacity: pr(f, 4, 14)}}>
      <span style={{fontFamily: o.S, fontWeight: 800, fontSize: 52, color: '#fff', letterSpacing: 4}}>{s.equipe.toUpperCase()}</span>
      <span style={{fontFamily: o.T, fontSize: 92, color: o.K.lime, marginLeft: 24}}>{s.systeme}</span>
    </div>
    {lignes.map((l, i) => l.map((j, k) => {
      const x = xT + ((k + 1) / (l.length + 1)) * (xL - xT);
      const a = rs(f, 10 + i * 7 + k * 2, 180);
      return (<div key={`${i}-${k}`} style={{position: 'absolute', left: x - 110, top: yLigne(i) - 44, width: 220, textAlign: 'center', opacity: a, transform: `scale(${0.6 + 0.4 * a})`}}>
        <div style={{width: 64, height: 64, borderRadius: 32, background: i === 0 ? o.K.or : coul, border: '5px solid #fff', margin: '0 auto', boxShadow: '0 6px 14px rgba(0,0,0,.4)'}} />
        <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 32, color: '#fff', marginTop: 6, textShadow: '0 2px 6px rgba(0,0,0,.8)', whiteSpace: 'nowrap'}}>{plafond(nomCourt(j).toUpperCase(), 13)}</div>
      </div>);
    }))}
    {piste ? <o.SousTitres piste={piste} f={f} sombre /> : null}
    <o.Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// 4. CLASSEMENT : mini-tableau, l'équipe du jour en surbrillance
export const Classement: React.FC<P & {s: Extract<SceneSport, {type: 'classement'}>}> = ({f, s, nom, compte, piste, o}) => {
  const rangs = s.rangs.slice(0, 8);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: o.K.noir}} />
    {s.photo ? <AbsoluteFill style={{opacity: 0.45}}><PhotoFond photo={s.photo} f={f} sombre={0.5} /></AbsoluteFill> : <AbsoluteFill style={{background: `repeating-linear-gradient(90deg, ${o.K.gazon} 0 4px, transparent 4px 120px)`, opacity: 0.25}} />}
    <Credit photo={s.photo} f={f} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 250, left: 70, fontFamily: o.T, fontSize: 96, color: o.K.lime, opacity: pr(f, 2, 12)}}>{s.competition.toUpperCase()}</div>
    <div style={{position: 'absolute', top: 400, left: 70, right: 70}}>
      <div style={{display: 'flex', fontFamily: o.S, fontWeight: 800, fontSize: 34, color: o.K.gris, letterSpacing: 3, padding: '0 26px 14px', opacity: pr(f, 4, 14)}}>
        <span style={{width: 90}}>#</span><span style={{flex: 1}}>ÉQUIPE</span><span style={{width: 110, textAlign: 'right'}}>MJ</span><span style={{width: 130, textAlign: 'right'}}>PTS</span>
      </div>
      {rangs.map((l, i) => {
        const moi = l.equipe === s.equipe;
        const a = rs(f, 8 + i * 5, 170);
        const saut = i > 0 && l.rang - rangs[i - 1].rang > 1;
        return (<React.Fragment key={l.equipe}>
          {saut ? <div style={{textAlign: 'center', color: o.K.gris, fontFamily: o.T, fontSize: 50, lineHeight: 1, margin: '4px 0'}}>···</div> : null}
          <div style={{display: 'flex', alignItems: 'center', padding: '16px 26px', marginBottom: 10, background: moi ? o.K.lime : 'rgba(255,255,255,.07)', color: moi ? o.K.noir : '#fff', transform: `translateX(${(1 - a) * 700}px) scale(${moi ? 1 + 0.04 * pr(f, 40, 55) : 1})`, opacity: a, borderLeft: moi ? 'none' : `8px solid ${i < 4 ? o.K.lime : 'transparent'}`}}>
            <span style={{width: 90, fontFamily: o.T, fontSize: 62}}>{l.rang}</span>
            <span style={{flex: 1, fontFamily: o.S, fontWeight: 800, fontSize: 54, whiteSpace: 'nowrap', overflow: 'hidden'}}>{plafond(l.equipe.toUpperCase(), 18)}</span>
            <span style={{width: 110, textAlign: 'right', fontFamily: o.S, fontWeight: 600, fontSize: 46, opacity: 0.8}}>{l.joues ?? ''}</span>
            <span style={{width: 130, textAlign: 'right', fontFamily: o.T, fontSize: 62}}>{l.points}</span>
          </div>
        </React.Fragment>);
      })}
    </div>
    {piste ? <o.SousTitres piste={piste} f={f} /> : null}
    <o.Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// 5. JOUEUR : la carte du joueur, nom en très grand et ses chiffres du jour
export const Joueur: React.FC<P & {s: Extract<SceneSport, {type: 'joueur'}>}> = ({f, s, nom, compte, piste, o}) => {
  const coul = o.sombre(s.couleur);
  const parts = s.nom.split(' ');
  const prenom = parts.length > 1 ? parts[0] : '';
  const famille = parts.length > 1 ? parts.slice(1).join(' ') : s.nom;
  const taille = Math.min(230, Math.floor(1800 / Math.max(5, famille.length)));
  const a = rs(f, 0), b = rs(f, 10);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: coul}} />
    {s.photo ? <AbsoluteFill style={{opacity: 0.9}}><PhotoFond photo={s.photo} f={f} sombre={0.25} teinte={coul} /></AbsoluteFill> : <AbsoluteFill style={{background: `repeating-linear-gradient(-60deg, rgba(255,255,255,.07) 0 60px, transparent 60px 120px)`, transform: `translateX(${(f * 1.2) % 138}px)`}} />}
    <Credit photo={s.photo} f={f} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.1) 0%, rgba(0,0,0,.65) 100%)'}} />
    <o.Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 330, left: 70, right: 70}}>
      <div style={{fontFamily: o.S, fontWeight: 800, fontSize: 64, color: o.K.lime, letterSpacing: 6, opacity: pr(f, 2, 12)}}>{prenom.toUpperCase()}</div>
      <div style={{fontFamily: o.T, fontSize: taille, lineHeight: 0.92, color: '#fff', transform: `translateX(${(1 - a) * -400}px)`, opacity: a}}>{famille.toUpperCase()}</div>
      <div style={{display: 'inline-block', marginTop: 24, background: '#fff', color: o.K.noir, fontFamily: o.S, fontWeight: 800, fontSize: 48, padding: '6px 26px', opacity: b, letterSpacing: 3}}>{s.club.toUpperCase()}</div>
    </div>
    {s.elements?.length ? <div style={{position: 'absolute', top: 1000, left: 70, right: 70, display: 'flex', gap: 40}}>
      {s.elements.slice(0, 2).map((e, i) => { const c = rs(f, 22 + i * 10, 180); return (
        <div key={i} style={{flex: 1, background: 'rgba(0,0,0,.45)', borderTop: `12px solid ${o.K.lime}`, padding: '20px 26px', transform: `translateY(${(1 - c) * 200}px)`, opacity: c}}>
          <div style={{fontFamily: o.T, fontSize: 200, lineHeight: 0.9, color: o.K.lime}}>{Math.round(pr(f, 26 + i * 10, 50 + i * 10) * e.valeur)}</div>
          <div style={{fontFamily: o.T, fontSize: 60, color: '#fff', lineHeight: 1}}>{e.texte.toUpperCase()}</div>
        </div>); })}
    </div> : null}
    {piste ? <o.SousTitres piste={piste} f={f} sombre /> : null}
    <o.Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};
