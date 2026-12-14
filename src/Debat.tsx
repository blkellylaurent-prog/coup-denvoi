// « Le débat » : deux personnages 2D originaux (dessinés ici en SVG) qui débattent d'un match, format vertical.
// La bouche suit le volume réel de chaque réplique (niveaux calculés par scripts/debat-rendu.mjs), les yeux clignent,
// les bras accompagnent la parole, la caméra se rapproche de celui qui parle.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow/500.css';
import {K} from './Sport';

const T = '"Anton", sans-serif', S = '"Barlow Condensed", sans-serif', B = '"Barlow", sans-serif';

export type Replique = {qui: 'A' | 'B'; texte: string; audio: string | null; debut: number; duree: number; niveaux: number[]};
export type DebatProps = {
  titre: string; compte: string; musique: string | null; question: string;
  sujet: {haut: string; dom: string; ext: string; codeD?: string; codeE?: string; couleurD?: string | null; couleurE?: string | null; bas: string};
  personnages: {A: {nom: string; role: string}; B: {nom: string; role: string}};
  repliques: Replique[];
};
export const INTRO_DEBAT = 50, FIN_DEBAT = 110;
export const dureeDebat = (r: Replique[]) => (r.length ? Math.max(...r.map((x) => x.debut + x.duree)) : INTRO_DEBAT) + FIN_DEBAT;

const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

// ---------- Les personnages ----------
type Look = {peau: string; peauOmbre: string; cheveux: string; maillot: string; maillot2: string; style: 'courts' | 'longs'; lunettes: boolean; barbe: boolean};
const LOOKS: Record<'A' | 'B', Look> = {
  A: {peau: '#8a5a3b', peauOmbre: '#6f4630', cheveux: '#1b1410', maillot: '#C6FF00', maillot2: '#0E3B22', style: 'courts', lunettes: false, barbe: true},
  B: {peau: '#f0c8a8', peauOmbre: '#d9a888', cheveux: '#7a3b1e', maillot: '#1f6feb', maillot2: '#ffffff', style: 'longs', lunettes: true, barbe: false},
};

const Perso: React.FC<{f: number; qui: 'A' | 'B'; niveau: number; parle: boolean; regard: number}> = ({f, qui, niveau, parle, regard}) => {
  const L = LOOKS[qui];
  const phase = qui === 'A' ? 0 : 37;
  const souffle = Math.sin((f + phase) / 22) * 4;
  const tete = Math.sin((f + phase) / 31) * 3 + (parle ? Math.sin(f / 7) * 3 * niveau : 0);
  const cligne = ((f + phase * 3) % 115) < 4 ? 0.1 : 1;
  const sourcils = parle ? niveau * 10 : 0;
  const bouche = parle ? 3 + niveau * 30 : 0;
  const geste = parle ? Math.sin(f / 9 + phase) * 18 * (0.4 + niveau) : Math.sin((f + phase) / 40) * 3;
  const geste2 = parle ? Math.cos(f / 11 + phase) * 12 * (0.3 + niveau) : 0;
  const pupX = regard * 6;
  return (
    <svg viewBox="0 0 400 620" width="100%" height="100%" style={{overflow: 'visible'}}>
      <g transform={`translate(0 ${souffle})`}>
        {/* cheveux longs derrière la tête */}
        {L.style === 'longs' ? <path d="M95 170 Q90 330 140 370 L260 370 Q310 330 305 170 Z" fill={L.cheveux} /> : null}
        {/* bras gauche (côté spectateur) */}
        <g transform={`rotate(${-geste} 110 360)`}>
          <path d="M110 350 Q60 420 70 500" stroke={L.maillot} strokeWidth={46} strokeLinecap="round" fill="none" />
          <circle cx={70} cy={505} r={24} fill={L.peau} />
        </g>
        {/* buste */}
        <path d="M95 360 Q100 300 200 295 Q300 300 305 360 L320 620 L80 620 Z" fill={L.maillot} />
        <path d="M170 300 L200 345 L230 300 Z" fill={L.maillot2} />
        <rect x={80} y={430} width={240} height={14} fill={L.maillot2} opacity={0.5} />
        <text x={250} y={400} fontFamily={T} fontSize={34} fill={L.maillot2} opacity={0.8}>CE</text>
        {/* bras droit */}
        <g transform={`rotate(${geste2} 290 360)`}>
          <path d="M290 350 Q345 420 330 500" stroke={L.maillot} strokeWidth={46} strokeLinecap="round" fill="none" />
          <circle cx={330} cy={505} r={24} fill={L.peau} />
        </g>
        {/* cou */}
        <rect x={175} y={250} width={50} height={60} rx={14} fill={L.peauOmbre} />
        {/* tête */}
        <g transform={`rotate(${tete} 200 260)`}>
          <circle cx={103} cy={185} r={20} fill={L.peauOmbre} />
          <circle cx={297} cy={185} r={20} fill={L.peauOmbre} />
          <ellipse cx={200} cy={175} rx={98} ry={112} fill={L.peau} />
          {L.barbe ? <path d="M110 200 Q115 290 200 292 Q285 290 290 200 Q270 255 200 258 Q130 255 110 200 Z" fill={L.cheveux} opacity={0.85} /> : null}
          {/* cheveux */}
          {L.style === 'courts'
            ? <path d="M104 160 Q100 62 200 58 Q300 62 296 160 Q285 110 200 104 Q115 110 104 160 Z" fill={L.cheveux} />
            : <path d="M100 175 Q92 55 200 52 Q312 55 300 175 Q280 95 215 92 Q170 120 110 128 Z" fill={L.cheveux} />}
          {/* sourcils */}
          <path d={`M140 ${122 - sourcils} Q162 ${112 - sourcils} 182 ${120 - sourcils}`} stroke={L.cheveux} strokeWidth={9} strokeLinecap="round" fill="none" />
          <path d={`M218 ${120 - sourcils} Q238 ${112 - sourcils} 260 ${122 - sourcils}`} stroke={L.cheveux} strokeWidth={9} strokeLinecap="round" fill="none" />
          {/* yeux */}
          {[160, 240].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={152} rx={19} ry={21 * cligne} fill="#fff" />
              {cligne > 0.5 ? <circle cx={x + pupX} cy={154} r={9} fill="#1a1a1a" /> : null}
            </g>))}
          {L.lunettes ? (<g stroke="#1a1a1a" strokeWidth={5} fill="none"><circle cx={160} cy={152} r={30} /><circle cx={240} cy={152} r={30} /><path d="M190 150 L210 150" /></g>) : null}
          {/* nez */}
          <path d="M200 165 Q192 195 204 200" stroke={L.peauOmbre} strokeWidth={6} strokeLinecap="round" fill="none" />
          {/* bouche */}
          {parle
            ? (<g><ellipse cx={200} cy={232} rx={28 + niveau * 6} ry={bouche / 2 + 2} fill="#3a1212" />
                {bouche > 12 ? <ellipse cx={200} cy={232 + bouche / 4} rx={14} ry={bouche / 6} fill="#d0605e" /> : null}
                <rect x={176} y={232 - bouche / 2 - 2} width={48} height={Math.min(9, bouche / 3)} rx={3} fill="#fff" /></g>)
            : <path d="M172 228 Q200 248 228 228" stroke="#3a1212" strokeWidth={7} strokeLinecap="round" fill="none" />}
        </g>
      </g>
    </svg>
  );
};

const Pastille: React.FC<{code: string; couleur?: string | null; taille: number}> = ({code, couleur, taille}) => (
  <div style={{width: taille, height: taille, borderRadius: taille / 2, background: couleur ?? '#2a6f4a', border: `4px solid ${couleur && /^#f[0-9a-f]f[0-9a-f]f/i.test(couleur) ? K.lime : '#fff'}`, color: couleur && /^#f[0-9a-f]f[0-9a-f]f/i.test(couleur) ? '#0b1f14' : '#fff', fontFamily: S, fontWeight: 800, fontSize: taille * 0.38, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{code}</div>
);

// ---------- La vidéo ----------
export const DebatVideo: React.FC<DebatProps> = (p) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const actuelle = p.repliques.find((r) => f >= r.debut && f < r.debut + r.duree);
  const derniere = [...p.repliques].reverse().find((r) => f >= r.debut);
  const parleur = actuelle?.qui ?? null;
  const niv = (q: 'A' | 'B') => {
    if (!actuelle || actuelle.qui !== q) return 0;
    const i = f - actuelle.debut;
    const n = actuelle.niveaux;
    return Math.min(1, ((n[i] ?? 0) + (n[i - 1] ?? 0) + (n[i + 1] ?? 0)) / 3);
  };
  // caméra : glisse vers celui qui parle
  const cible = parleur === 'A' ? 1 : parleur === 'B' ? -1 : 0;
  const cam = interpolate(Math.sin(f / 200), [-1, 1], [0.98, 1.02]);
  const decal = spring({frame: f - (actuelle?.debut ?? 0), fps, config: {damping: 30}}) * cible * 40;
  const entree = spring({frame: f - 4, fps, config: {damping: 16}});
  const sortieFin = f > durationInFrames - FIN_DEBAT;
  const lf = f - (durationInFrames - FIN_DEBAT);
  const s = p.sujet, estScore = s.bas.includes('-');
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 38%, #1d5c3a 0%, ${K.gazon} 45%, ${K.noir} 100%)`, overflow: 'hidden'}}>
      {p.musique ? <Audio src={staticFile(p.musique)} volume={0.07} /> : null}
      {p.repliques.map((r, i) => r.audio ? <Sequence key={i} from={r.debut} durationInFrames={r.duree + 10}><Audio src={staticFile(r.audio)} /></Sequence> : null)}
      {/* projecteurs */}
      {[0, 1].map((k) => (<div key={k} style={{position: 'absolute', top: -200, left: k ? 560 : -80, width: 600, height: 1500, background: 'linear-gradient(180deg, rgba(198,255,0,.10), transparent 70%)', transform: `rotate(${(k ? -14 : 14) + Math.sin(f / 50 + k) * 3}deg)`, transformOrigin: '50% 0'}} />))}
      {/* bandeau titre */}
      <div style={{position: 'absolute', top: 90, left: 0, right: 0, textAlign: 'center', transform: `translateY(${(1 - entree) * -200}px)`}}>
        <div style={{display: 'inline-block', background: K.lime, color: K.noir, fontFamily: T, fontSize: 92, padding: '0 40px', transform: 'skewX(-8deg)'}}>LE DÉBAT</div>
      </div>
      {/* le sujet : score ou affiche */}
      <div style={{position: 'absolute', top: 250, left: 60, right: 60, height: 250, borderRadius: 28, background: 'rgba(0,0,0,.55)', display: 'flex', alignItems: 'center', justifyContent: 'space-around', opacity: ease(f, 10, 28), transform: `scale(${0.9 + 0.1 * ease(f, 10, 28)})`}}>
        <div style={{position: 'absolute', top: -26, background: K.blanc, color: K.noir, fontFamily: S, fontWeight: 800, fontSize: 36, padding: '2px 22px', borderRadius: 8}}>{s.haut.toUpperCase()}</div>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 280}}><Pastille code={s.codeD ?? s.dom.slice(0, 3).toUpperCase()} couleur={s.couleurD} taille={120} /><div style={{fontFamily: T, fontSize: 40, color: K.blanc, marginTop: 10, textAlign: 'center'}}>{s.dom.toUpperCase()}</div></div>
        <div style={{fontFamily: T, fontSize: estScore ? 130 : 84, color: estScore ? K.blanc : K.or}}>{s.bas}</div>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 280}}><Pastille code={s.codeE ?? s.ext.slice(0, 3).toUpperCase()} couleur={s.couleurE} taille={120} /><div style={{fontFamily: T, fontSize: 40, color: K.blanc, marginTop: 10, textAlign: 'center'}}>{s.ext.toUpperCase()}</div></div>
      </div>
      {/* plateau : les deux personnages et le bureau */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, height: 820, transform: `translateX(${decal}px) scale(${cam})`}}>
        {(['A', 'B'] as const).map((q) => {
          const actif = parleur === q, gauche = q === 'A';
          const arrivee = spring({frame: f - (gauche ? 6 : 14), fps, config: {damping: 14}});
          return (
            <div key={q} style={{position: 'absolute', bottom: 120, [gauche ? 'left' : 'right']: 20, width: 500, height: 760,
              transform: `translateX(${(1 - arrivee) * (gauche ? -600 : 600)}px) scale(${actif ? 1.06 : 0.97})`, transformOrigin: '50% 100%',
              filter: parleur && !actif ? 'brightness(.72)' : 'none'}}>
              <Perso f={f} qui={q} niveau={niv(q)} parle={actif} regard={gauche ? 1 : -1} />
            </div>);
        })}
        {/* bureau */}
        <div style={{position: 'absolute', left: -40, right: -40, bottom: 0, height: 210, background: 'linear-gradient(180deg, #1b2a22, #0b120e)', borderTop: `8px solid ${K.lime}`, display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
          {(['A', 'B'] as const).map((q) => (
            <div key={q} style={{position: 'absolute', top: 26, [q === 'A' ? 'left' : 'right']: 110, textAlign: 'center'}}>
              <div style={{fontFamily: T, fontSize: 52, color: parleur === q ? K.lime : K.blanc}}>{p.personnages[q].nom.toUpperCase()}</div>
              <div style={{fontFamily: S, fontWeight: 600, fontSize: 30, color: K.gris}}>{p.personnages[q].role}</div>
            </div>))}
          <div style={{fontFamily: T, fontSize: 40, color: K.lime, opacity: 0.8, marginTop: 40}}>CE</div>
        </div>
      </div>
      {/* sous-titres de la réplique en cours */}
      {derniere && !sortieFin ? (
        <div key={derniere.debut} style={{position: 'absolute', left: 60, right: 60, top: 1420, minHeight: 300, borderRadius: 26, padding: '28px 36px', background: 'rgba(0,0,0,.72)',
          borderLeft: derniere.qui === 'A' ? `12px solid ${LOOKS.A.maillot}` : 'none', borderRight: derniere.qui === 'B' ? `12px solid ${LOOKS.B.maillot}` : 'none',
          opacity: ease(f, derniere.debut, derniere.debut + 8), transform: `translateY(${(1 - ease(f, derniere.debut, derniere.debut + 8)) * 40}px)`}}>
          <div style={{fontFamily: S, fontWeight: 800, fontSize: 36, color: derniere.qui === 'A' ? K.lime : '#7fb2ff', textAlign: derniere.qui === 'A' ? 'left' : 'right'}}>{p.personnages[derniere.qui].nom.toUpperCase()}</div>
          <div style={{fontFamily: B, fontWeight: 500, fontSize: 50, lineHeight: 1.22, color: K.blanc, marginTop: 6}}>{derniere.texte}</div>
        </div>) : null}
      {/* fin : question aux commentaires */}
      {sortieFin ? (
        <AbsoluteFill style={{background: `rgba(10,13,11,${0.85 * ease(lf, 0, 12)})`, justifyContent: 'center', alignItems: 'center', padding: 80}}>
          <div style={{fontFamily: T, fontSize: 70, color: K.lime, opacity: ease(lf, 4, 16)}}>ET TOI ?</div>
          <div style={{fontFamily: T, fontSize: 100, lineHeight: 1.05, color: K.blanc, textAlign: 'center', marginTop: 20, transform: `scale(${0.8 + 0.2 * ease(lf, 8, 22)})`, opacity: ease(lf, 8, 22)}}>{p.question.toUpperCase()}</div>
          <div style={{fontFamily: S, fontWeight: 800, fontSize: 52, color: K.noir, background: K.lime, padding: '8px 30px', borderRadius: 10, marginTop: 50, opacity: ease(lf, 20, 32)}}>💬 DIS-LE EN COMMENTAIRE</div>
        </AbsoluteFill>) : null}
      <div style={{position: 'absolute', bottom: 60, left: 0, right: 0, textAlign: 'center', fontFamily: S, fontWeight: 800, fontSize: 40, color: K.lime}}>{p.compte}</div>
    </AbsoluteFill>
  );
};
