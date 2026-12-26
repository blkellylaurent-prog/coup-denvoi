// 50 modèles d'écran pour les Shorts (séries 1 et 2). Chacun reçoit le même contenu (étiquette, badge, lignes du titre,
// détail, photo libre) et le met en scène à sa façon. Tout bouge en permanence ; la photo de la personne est mise en avant
// quand il y en a une (Wikimedia, créditée), sinon un décor dessiné la remplace.
// Zone utile : de 240 px à 1250 px de haut, 70 px à gauche, 170 px à droite (le bas et la droite sont couverts par les applis).
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, Easing} from 'remotion';
import '@fontsource/playfair-display/800-italic.css';
import {Photo} from './Vivant';

export type Contenu = {etiquette: string; badge?: string; lignes: string[]; surligne: number; detail?: string; photo?: Photo; date?: string};
export type M = {f: number; c: Contenu; a: string; K: Record<string, string>};

const T = '"Anton", sans-serif', S = '"Barlow Condensed", sans-serif', B = '"Barlow", sans-serif', SERIF = '"Playfair Display", serif';
const rs = (f: number, d = 0, stiff = 140) => spring({frame: f - d, fps: 30, config: {damping: 14, stiffness: stiff, mass: 0.7}});
const pr = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
const sin = (f: number, p: number, d = 0) => Math.sin(((f + d) / p) * Math.PI * 2);
const alea = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const MAJ = (t: string) => t.toUpperCase();
// Taille de police qui tient dans la largeur donnée (Anton : environ 0,5 em par caractère)
const taille = (lignes: string[], largeur: number, max: number, ratio = 0.5) => Math.min(max, Math.floor(largeur / (ratio * Math.max(4, ...lignes.map((l) => l.length)))));

// Photo (ou décor de secours) qui remplit son cadre et bouge lentement
const Ph: React.FC<{c: Contenu; f: number; style?: React.CSSProperties; filtre?: string; zoom?: number; pos?: string; a?: string}> = ({c, f, style, filtre, zoom = 1, pos = '50% 25%', a = '#C6FF00'}) => (
  <div style={{position: 'absolute', overflow: 'hidden', ...style}}>
    {c.photo ? <Img src={staticFile(c.photo.src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${(1.08 + 0.0006 * f) * zoom}) translateX(${sin(f, 400) * 1.5}%)`, filter: filtre ?? 'saturate(1.1)'}} />
      : <div style={{width: '100%', height: '100%', background: `repeating-linear-gradient(${-30 + sin(f, 300) * 4}deg, ${a}33 0 50px, transparent 50px 100px), radial-gradient(circle at 50% 40%, #2a3a31, #0A0D0B)`, backgroundPosition: `${f * 1.5}px 0`}}>
        <svg viewBox="0 0 100 100" style={{position: 'absolute', left: '30%', top: '25%', width: '40%', height: '50%', opacity: 0.35, transform: `rotate(${f * 0.8}deg)`}}><circle cx="50" cy="50" r="44" fill="none" stroke={a} strokeWidth="4" /><polygon points="50,30 68,43 61,64 39,64 32,43" fill={a} /></svg>
      </div>}
  </div>
);
// Lignes du titre, mot par mot ou ligne par ligne
const Lignes: React.FC<{c: Contenu; f: number; a: string; t: number; couleur?: string; police?: string; d?: number; align?: 'left' | 'center' | 'right'; anim?: 'haut' | 'gauche' | 'zoom' | 'droite'; style?: React.CSSProperties; maj?: boolean}> = ({c, f, a, t, couleur = '#fff', police = T, d = 4, align = 'left', anim = 'haut', style, maj = true}) => (
  <div style={{fontFamily: police, fontSize: t, lineHeight: 1.02, color: couleur, textAlign: align, ...style}}>
    {c.lignes.map((l, i) => { const k = rs(f, d + i * 5); const tr = anim === 'gauche' ? `translateX(${(1 - k) * -400}px)` : anim === 'droite' ? `translateX(${(1 - k) * 400}px)` : anim === 'zoom' ? `scale(${0.4 + 0.6 * k})` : `translateY(${(1 - k) * 120}px)`;
      return <div key={i} style={{color: i === c.surligne ? a : couleur, opacity: Math.min(1, k * 1.4), transform: tr}}>{maj ? MAJ(l) : l}</div>; })}
  </div>
);
const Detail: React.FC<{c: Contenu; f: number; couleur?: string; style?: React.CSSProperties; d?: number; police?: string; t?: number}> = ({c, f, couleur = '#C9D6CE', style, d = 20, police = B, t = 42}) => c.detail
  ? <div style={{fontFamily: police, fontWeight: 500, fontSize: t, lineHeight: 1.25, color: couleur, opacity: pr(f, d, d + 12), transform: `translateY(${(1 - pr(f, d, d + 12)) * 30}px)`, ...style}}>{c.detail}</div> : null;
const Badge: React.FC<{c: Contenu; f: number; a: string; style?: React.CSSProperties; fond?: boolean}> = ({c, f, a, style, fond}) => (c.badge || c.etiquette)
  ? <div style={{fontFamily: S, fontWeight: 800, fontSize: 44, letterSpacing: 6, color: fond ? '#0A0D0B' : a, background: fond ? a : 'none', padding: fond ? '6px 22px' : 0, display: 'inline-block', opacity: pr(f, 2, 10), ...style}}>{MAJ(c.badge || c.etiquette)}</div> : null;
const Fond: React.FC<{bg: string}> = ({bg}) => <AbsoluteFill style={{background: bg}} />;
const chiffreDe = (c: Contenu) => { const m = [c.lignes.join(' '), c.detail ?? ''].join(' ').match(/\d+([.,]\d+)?/); return m ? m[0] : null; };

// ======================= SÉRIE 1 =======================
// 1. Tableau du stade : écran géant (la photo) et panneau à LED
const TableauStade: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#05070a" />
  <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 10%, #1c2a44 0%, transparent 60%)'}} />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 520, border: '14px solid #1b1f26', borderRadius: 8, boxShadow: `0 0 60px ${a}44`, transform: `scale(${0.9 + 0.1 * rs(f, 0)})`}}>
    <Ph c={c} f={f} a={a} style={{inset: 0}} /><AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.25) 0 3px, transparent 3px 6px)'}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 820, padding: '30px 34px', background: '#0b0d10', border: '6px solid #1b1f26', backgroundImage: 'radial-gradient(#1a1d22 3px, transparent 4px)', backgroundSize: '14px 14px'}}>
    <Lignes c={c} f={f} a={a} t={taille(c.lignes, 760, 110)} couleur="#FFD23F" anim="gauche" style={{textShadow: `0 0 18px #FFD23Faa`, opacity: 0.85 + 0.15 * Math.abs(sin(f, 9))}} />
  </div></>);
// 2. Carte de joueur : carte de collection qui tourne légèrement
const CarteJoueur: React.FC<M> = ({f, c, a}) => { const k = rs(f, 0, 90);
  return (<><Fond bg={`radial-gradient(circle at 50% 35%, ${a}55, #0A0D0B 70%)`} />
    {Array.from({length: 14}, (_, i) => <div key={i} style={{position: 'absolute', left: alea(i) * 1080, top: ((alea(i + 3) * 1600 - f * (1 + alea(i) * 2)) % 1600 + 1600) % 1600, width: 6, height: 6, borderRadius: 6, background: a, opacity: 0.6}} />)}
    <div style={{position: 'absolute', left: 170, top: 250, width: 640, height: 950, borderRadius: 34, padding: 16, background: `linear-gradient(135deg, #FFE08A, ${a}, #FFB300, #fff6c8)`, transform: `perspective(1400px) rotateY(${(1 - k) * 90 + sin(f, 120) * 8}deg) rotateX(${sin(f, 160) * 3}deg)`, boxShadow: '0 40px 80px rgba(0,0,0,.6)'}}>
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 24, overflow: 'hidden', background: '#111'}}>
        <Ph c={c} f={f} a={a} style={{left: 0, right: 0, top: 0, height: 600}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 560, bottom: 0, background: 'linear-gradient(180deg, transparent, #0A0D0B 18%)', padding: '60px 34px 0'}}>
          <Lignes c={c} f={f} a={a} t={taille(c.lignes, 570, 84)} align="center" d={14} /></div>
        <div style={{position: 'absolute', top: 24, left: 24}}><Badge c={c} f={f} a={a} fond style={{fontSize: 34}} /></div>
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(115deg, transparent ${(f * 2) % 260 - 60}%, rgba(255,255,255,.35) ${(f * 2) % 260 - 50}%, transparent ${(f * 2) % 260 - 40}%)`}} />
      </div></div></>); };
// 3. Billet de match : un billet avec talon détachable
const Billet: React.FC<M> = ({f, c, a}) => { const k = rs(f, 0);
  return (<><Fond bg={`repeating-linear-gradient(45deg, #101410 0 40px, #151b16 40px 80px)`} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 300, height: 900, transform: `rotate(${-6 + 6 * k + sin(f, 140) * 1.2}deg) translateY(${(1 - k) * 900}px)`, display: 'flex', flexDirection: 'column', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.6))'}}>
      <div style={{position: 'relative', flex: 1, background: '#F4EFE2', borderRadius: '24px 24px 0 0', overflow: 'hidden'}}>
        <Ph c={c} f={f} a={a} style={{left: 0, right: 0, top: 0, height: 270}} filtre="grayscale(.3) contrast(1.1)" />
        <div style={{position: 'absolute', left: 0, right: 0, top: 270, height: 14, background: a}} />
        <div style={{position: 'absolute', left: 36, right: 36, top: 310}}><Badge c={c} f={f} a="#B4462A" style={{fontSize: 36}} />
          <Lignes c={c} f={f} a="#B4462A" t={Math.min(taille(c.lignes, 760, 88), Math.floor(200 / Math.max(1, c.lignes.length) * 1.4))} couleur="#111" d={10} /></div></div>
      <div style={{height: 0, borderTop: '6px dashed #888', margin: '0 26px'}} />
      <div style={{height: 150, background: '#F4EFE2', borderRadius: '0 0 24px 24px', display: 'flex', alignItems: 'center', padding: '0 36px', gap: 6, transform: `translateY(${pr(f, 60, 80) * 30}px) rotate(${pr(f, 60, 80) * 3}deg)`}}>
        {Array.from({length: 46}, (_, i) => <div key={i} style={{width: alea(i) > 0.5 ? 8 : 4, height: 90, background: '#111'}} />)}
        <div style={{marginLeft: 'auto', fontFamily: S, fontWeight: 800, fontSize: 34, color: '#111'}}>COUP D'ENVOI</div></div>
    </div></>); };
// 4. Tableau tactique : ardoise, flèches à la craie, la photo aimantée
const Tactique: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 40%, #1f3a2c, #0d1a13 80%)" />
  <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.5}}>
    <rect x="70" y="250" width="840" height="1000" fill="none" stroke="#e8efe9" strokeWidth="5" strokeDasharray="3800" strokeDashoffset={3800 * (1 - pr(f, 0, 40))} />
    <circle cx="490" cy="750" r="120" fill="none" stroke="#e8efe9" strokeWidth="5" strokeDasharray="760" strokeDashoffset={760 * (1 - pr(f, 10, 40))} />
    {[[200, 1150, 420, 900], [700, 1100, 560, 820], [300, 600, 620, 420]].map(([x1, y1, x2, y2], i) => <g key={i} opacity={pr(f, 20 + i * 8, 30 + i * 8)}>
      <path d={`M${x1} ${y1} Q ${(x1 + x2) / 2 + 80} ${(y1 + y2) / 2} ${x2} ${y2}`} fill="none" stroke={a} strokeWidth="8" strokeDasharray="12 14" strokeDashoffset={-f * 2} />
      <text x={x1 - 18} y={y1 + 16} fontFamily={T} fontSize="50" fill="#fff">{i ? 'O' : 'X'}</text></g>)}
  </svg>
  <div style={{position: 'absolute', right: 190, top: 290, width: 330, height: 400, background: '#fff', padding: 12, transform: `rotate(${4 + sin(f, 100) * 1.5}deg) scale(${rs(f, 6)})`, boxShadow: '0 20px 40px rgba(0,0,0,.5)'}}>
    <Ph c={c} f={f} a={a} style={{inset: 12}} /><div style={{position: 'absolute', top: -20, left: '45%', width: 40, height: 40, borderRadius: 40, background: '#e33', boxShadow: '0 4px 8px rgba(0,0,0,.5)'}} /></div>
  <div style={{position: 'absolute', left: 110, right: 190, top: 760}}>
    <Lignes c={c} f={f} a={a} t={taille(c.lignes, 760, 104, 0.48)} couleur="#F1F5F2" police={T} style={{textShadow: '0 0 2px #fff'}} d={18} /></div></>);
// 5. Écran VAR : vérification, cadre de visée sur la photo
const Var: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="linear-gradient(180deg, #160b2e, #070312)" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 600, border: '4px solid #7d5cff', overflow: 'hidden'}}>
    <Ph c={c} f={f} a={a} style={{inset: 0}} zoom={1 + 0.25 * pr(f, 10, 60)} filtre="saturate(.6) contrast(1.2)" />
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(125,92,255,.12) 0 2px, transparent 2px 5px)'}} />
    <div style={{position: 'absolute', left: `${30 - 8 * pr(f, 10, 60)}%`, top: `${25 - 8 * pr(f, 10, 60)}%`, width: `${40 + 16 * pr(f, 10, 60)}%`, height: `${50 + 16 * pr(f, 10, 60)}%`, border: `4px solid ${a}`}} />
    <div style={{position: 'absolute', left: 20, top: 16, fontFamily: S, fontWeight: 800, fontSize: 34, color: '#fff'}}>{`00:${String(Math.floor(f / 30) % 60).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`}</div></div>
  <div style={{position: 'absolute', left: 70, top: 880, display: 'flex', alignItems: 'center', gap: 20}}>
    <div style={{fontFamily: T, fontSize: 90, color: '#0A0D0B', background: '#fff', padding: '0 26px'}}>VAR</div>
    <div style={{fontFamily: S, fontWeight: 800, fontSize: 40, color: '#b9a8ff', letterSpacing: 4, opacity: 0.4 + 0.6 * Math.abs(sin(f, 30))}}>VÉRIFICATION</div></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1010}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 96)} d={14} /></div></>);
// 6. Dernière minute : bandes rouges qui clignotent, photo en noir et blanc
const DerniereMinute: React.FC<M> = ({f, c, a, K}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.2) brightness(.5)" />
  {[260, 1180].map((y, j) => <div key={j} style={{position: 'absolute', left: -100, right: -100, top: y, height: 90, background: K.rouge, transform: 'rotate(-4deg)', overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
    <div style={{whiteSpace: 'nowrap', fontFamily: T, fontSize: 64, color: '#fff', transform: `translateX(${(j ? 1 : -1) * ((f * 6) % 700) - 300}px)`}}>{'DERNIÈRE MINUTE  •  '.repeat(8)}</div></div>)}
  <div style={{position: 'absolute', left: 70, right: 170, top: 460, padding: 40, background: K.rouge, transform: `scale(${0.7 + 0.3 * rs(f, 4, 220)})`, boxShadow: `0 0 ${40 + 30 * Math.abs(sin(f, 20))}px ${K.rouge}`}}>
    <Lignes c={c} f={f} a="#0A0D0B" t={taille(c.lignes, 760, 110)} d={8} anim="zoom" /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 900}}><Detail c={c} f={f} couleur="#fff" /></div></>);
// 7. Écran coupé en diagonale : photo en haut, texte en bas
const Coupe: React.FC<M> = ({f, c, a}) => { const k = pr(f, 0, 24);
  return (<><Fond bg="#0A0D0B" />
    <Ph c={c} f={f} a={a} style={{left: 0, right: 0, top: 0, height: 1100, clipPath: `polygon(0 0, 100% 0, 100% ${55 + 20 * k}%, 0 ${90 * k + 10}%)`}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 1100, clipPath: `polygon(0 ${90 * k + 10}%, 100% ${55 + 20 * k}%, 100% ${57 + 20 * k}%, 0 ${92 * k + 10}%)`, background: a}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 960}}><Badge c={c} f={f} a={a} />
      <Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 104)} d={12} anim="droite" /></div></>); };
// 8. Chiffre en contour : un chiffre géant, vide, qui se remplit
const ChiffreContour: React.FC<M> = ({f, c, a}) => { const n = chiffreDe(c) ?? MAJ((c.lignes[c.surligne] ?? c.lignes[0]).split(' ')[0]); const k = rs(f, 0, 90);
  return (<><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) brightness(.35)" />
    <div style={{position: 'absolute', left: 0, right: 0, top: 230, textAlign: 'center', fontFamily: T, fontSize: Math.min(560, Math.floor(1700 / Math.max(2, n.length))), lineHeight: 1, color: 'transparent', WebkitTextStroke: `8px ${a}`, transform: `scale(${0.5 + 0.5 * k}) translateY(${sin(f, 90) * 10}px)`,
      backgroundImage: `linear-gradient(0deg, ${a} ${pr(f, 20, 70) * 100}%, transparent ${pr(f, 20, 70) * 100}%)`, WebkitBackgroundClip: 'text'}}>{n}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 860}}><Lignes c={{...c, surligne: -1}} f={f} a={a} t={taille(c.lignes, 840, 96)} align="center" d={18} /></div></>); };
// 9. Polaroïd : photos instantanées posées sur une table
const Polaroid: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 40% 30%, #3b2f25, #17110c 80%)" />
  {[[-14, 120, 330], [9, 300, 290]].map(([r, x, y], i) => <div key={i} style={{position: 'absolute', left: x, top: y, width: 560, height: 680, background: '#f8f6f0', padding: '26px 26px 120px', transform: `rotate(${r + sin(f, 160, i * 40) * 1.5}deg) translateY(${(1 - rs(f, i * 8)) * -1200}px)`, boxShadow: '0 20px 50px rgba(0,0,0,.6)'}}>
    <Ph c={c} f={f + i * 50} a={a} style={{left: 26, right: 26, top: 26, height: 534}} filtre={i ? 'sepia(.3) saturate(1.1)' : 'grayscale(.8)'} pos={i ? '50% 20%' : '30% 30%'} />
    {i ? <div style={{position: 'absolute', left: 30, right: 30, bottom: 30, fontFamily: S, fontWeight: 600, fontSize: 44, color: '#222', transform: 'rotate(-2deg)'}}>{(c.badge || c.etiquette)}</div> : null}
    <div style={{position: 'absolute', top: -20, left: 200, width: 160, height: 50, background: 'rgba(255,240,180,.7)', transform: 'rotate(-6deg)'}} /></div>)}
  <div style={{position: 'absolute', left: 70, right: 170, top: 1040}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 96)} d={22} /></div></>);
// 10. Notification : écran de téléphone, les infos arrivent en notifications
const Notification: React.FC<M> = ({f, c, a}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="blur(6px) brightness(.55)" />
  <div style={{position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', fontFamily: B, fontWeight: 500, fontSize: 170, color: '#fff', opacity: 0.9}}>{`${21 + Math.floor(f / 1800)}:${String(30 + Math.floor(f / 30) % 30).padStart(2, '0')}`}</div>
  {[c.badge || c.etiquette, ...c.lignes].slice(0, 4).map((l, i) => { const k = rs(f, 10 + i * 14, 170);
    return <div key={i} style={{position: 'absolute', left: 70, right: 170, top: 520 + i * 190, padding: '24px 28px', borderRadius: 34, background: 'rgba(245,245,245,.86)', display: 'flex', gap: 22, alignItems: 'center', transform: `translateY(${(1 - k) * -160}px) scale(${0.9 + 0.1 * k})`, opacity: k}}>
      <div style={{width: 90, height: 90, borderRadius: 22, background: a, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, fontSize: 40, color: '#0A0D0B'}}>CE</div>
      <div><div style={{fontFamily: B, fontWeight: 500, fontSize: 28, color: '#666'}}>COUP D'ENVOI · maintenant</div>
        <div style={{fontFamily: S, fontWeight: 800, fontSize: 50, color: i === c.surligne + 1 ? '#C0392B' : '#111', lineHeight: 1.05}}>{l}</div></div></div>; })}</>);
// 11. Compte à rebours : un anneau qui se vide, la photo au centre
const CompteRebours: React.FC<M> = ({f, c, a}) => { const k = pr(f, 0, 50); const n = Math.max(1, 3 - Math.floor(f / 15));
  return (<><Fond bg="radial-gradient(circle at 50% 40%, #1d2a22, #050706 75%)" />
    <svg width="1080" height="1000" style={{position: 'absolute', top: 200}}>
      <circle cx="490" cy="420" r="330" fill="none" stroke="#ffffff22" strokeWidth="26" />
      <circle cx="490" cy="420" r="330" fill="none" stroke={a} strokeWidth="26" strokeDasharray="2073" strokeDashoffset={2073 * k} transform="rotate(-90 490 420)" strokeLinecap="round" />
      {Array.from({length: 60}, (_, i) => <line key={i} x1="490" y1="60" x2="490" y2={i % 5 ? 75 : 90} stroke="#fff" strokeWidth="4" opacity=".5" transform={`rotate(${i * 6} 490 420)`} />)}</svg>
    <div style={{position: 'absolute', left: 190, top: 330, width: 600, height: 600, borderRadius: 600, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} />
      {f < 45 ? <AbsoluteFill style={{background: 'rgba(0,0,0,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, fontSize: 300, color: a, transform: `scale(${1.4 - 0.4 * pr(f % 15, 0, 10)})`}}>{n}</AbsoluteFill> : null}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1010}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 92)} align="center" d={40} /></div></>); };
// 12. Podium : trois marches, la ligne principale sur la plus haute
const Podium: React.FC<M> = ({f, c, a}) => { const L = c.lignes.slice(0, 3);
  return (<><Fond bg="linear-gradient(180deg, #0c1220, #04060a)" />
    {Array.from({length: 7}, (_, i) => <div key={i} style={{position: 'absolute', left: 490, top: -100, width: 120, height: 1600, background: `linear-gradient(180deg, ${a}33, transparent)`, transformOrigin: 'top', transform: `rotate(${-45 + i * 15 + sin(f, 200, i * 20) * 6}deg)`}} />)}
    <div style={{position: 'absolute', left: 340, top: 250, width: 300, height: 360, borderRadius: 20, overflow: 'hidden', border: `6px solid ${a}`, transform: `scale(${rs(f, 30)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    {[[1, 340, 300, 640], [0, 70, 270, 760], [2, 640, 270, 840]].map(([r, x, w, y], i) => { const k = rs(f, i * 8, 100);
      return <div key={i} style={{position: 'absolute', left: x, top: y + (1 - k) * 600, width: w, height: 1250 - y, background: r === 1 ? a : '#e9eef0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 14px', textAlign: 'center'}}>
        <div style={{fontFamily: T, fontSize: 110, color: '#0A0D0B'}}>{r === 1 ? 1 : r === 0 ? 2 : 3}</div>
        <div style={{fontFamily: S, fontWeight: 800, fontSize: 40, lineHeight: 1.05, color: '#0A0D0B'}}>{MAJ(L[r] ?? (r === 0 ? c.badge ?? '' : ''))}</div></div>; })}</>); };
// 13. Barres : chaque ligne glisse sur une barre de couleur
const Barres: React.FC<M> = ({f, c, a}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="brightness(.4) saturate(.8)" />
  <div style={{position: 'absolute', left: 0, top: 280}}><Badge c={c} f={f} a={a} fond style={{marginLeft: 70}} /></div>
  {c.lignes.map((l, i) => { const k = rs(f, 6 + i * 7, 110); const cl = i === c.surligne;
    return <div key={i} style={{position: 'absolute', left: 0, top: 420 + i * 170, height: 140, width: `${(70 + i * 8) * k}%`, maxWidth: 910, background: cl ? a : i % 2 ? '#ffffff' : '#1e2723', display: 'flex', alignItems: 'center', paddingLeft: 70, clipPath: 'polygon(0 0, 100% 0, 96% 100%, 0 100%)', overflow: 'hidden'}}>
      <div style={{fontFamily: T, fontSize: Math.min(100, Math.floor(760 / (0.5 * Math.max(4, l.length)))), color: cl || i % 2 ? '#0A0D0B' : '#fff', whiteSpace: 'nowrap'}}>{MAJ(l)}</div></div>; })}
  <div style={{position: 'absolute', left: 70, right: 170, top: 440 + c.lignes.length * 170}}><Detail c={c} f={f} couleur="#fff" /></div></>);
// 14. Maillot : le dos d'un maillot, la ligne principale floquée
const MaillotDos: React.FC<M> = ({f, c, a}) => { const nomL = MAJ(c.lignes[c.surligne] ?? c.lignes[0] ?? ''); const n = chiffreDe(c) ?? '';
  return (<><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="blur(3px) brightness(.4)" />
    <svg viewBox="0 0 400 420" style={{position: 'absolute', left: 140, top: 250, width: 700, height: 735, transform: `rotate(${sin(f, 120) * 2}deg) translateY(${(1 - rs(f, 0, 90)) * 900}px)`, filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.6))'}}>
      <path d="M120 20 L160 10 Q200 40 240 10 L280 20 L380 80 L340 160 L300 140 L300 410 L100 410 L100 140 L60 160 L20 80 Z" fill={a} />
      <path d="M160 10 Q200 40 240 10" stroke="#0A0D0B" strokeWidth="10" fill="none" />
      {Array.from({length: 8}, (_, i) => <rect key={i} x={110 + i * 24} y="140" width="10" height="270" fill="#000" opacity=".06" />)}</svg>
    <div style={{position: 'absolute', left: 140, width: 700, top: 420, textAlign: 'center', fontFamily: T, fontSize: Math.min(90, Math.floor(620 / (0.5 * Math.max(4, nomL.length)))), color: '#0A0D0B', opacity: pr(f, 14, 24)}}>{nomL}</div>
    {n ? <div style={{position: 'absolute', left: 140, width: 700, top: 520, textAlign: 'center', fontFamily: T, fontSize: 300, lineHeight: 1, color: '#0A0D0B', opacity: pr(f, 20, 30)}}>{n}</div> : null}
    <div style={{position: 'absolute', left: 70, right: 170, top: 1020}}><Lignes c={{...c, lignes: c.lignes.filter((_, i) => i !== c.surligne), surligne: -1}} f={f} a={a} t={taille(c.lignes, 840, 84)} align="center" d={24} /></div></>); };
// 15. Transfert : grande flèche qui traverse, tampon MERCATO
const Transfert: React.FC<M> = ({f, c, a}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="brightness(.5)" />
  <div style={{position: 'absolute', left: -1100 + pr(f, 0, 26) * 1100, top: 520, width: 1150, height: 260, background: a, clipPath: 'polygon(0 25%, 78% 25%, 78% 0, 100% 50%, 78% 100%, 78% 75%, 0 75%)'}} />
  <div style={{position: 'absolute', right: 190, top: 270, border: `8px solid ${a}`, color: a, fontFamily: T, fontSize: 90, padding: '6px 30px', transform: `rotate(-12deg) scale(${2 - rs(f, 20, 200)})`, opacity: pr(f, 20, 24)}}>MERCATO</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 830}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 104)} d={16} anim="gauche" /><Detail c={c} f={f} couleur="#fff" style={{marginTop: 20}} d={30} /></div></>);
// 16. Carton : un carton (jaune ou rouge) qui se retourne, le texte écrit dessus
const Carton: React.FC<M> = ({f, c, a, K}) => { const rouge = /rouge|exclu|suspendu|sanction|renvoy|limog|vir[ée]/i.test(c.lignes.join(' ') + (c.detail ?? '')); const k = rs(f, 0, 70);
  return (<><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(.6) brightness(.45)" />
    <div style={{position: 'absolute', left: 190, top: 260, width: 600, height: 860, borderRadius: 30, background: rouge ? K.rouge : '#FFD000', transform: `perspective(1600px) rotateY(${(1 - k) * 180}deg) rotate(${-6 + sin(f, 140) * 2}deg)`, boxShadow: '0 40px 80px rgba(0,0,0,.6)', padding: 50, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
      <Lignes c={{...c, surligne: -1}} f={f} a={a} t={taille(c.lignes, 500, 96)} couleur={rouge ? '#fff' : '#111'} align="center" d={16} /></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1150}}><Detail c={c} f={f} couleur="#fff" t={38} /></div></>); };
// 17. Bandeaux défilants : rubans croisés qui défilent autour de la photo
const Bandeaux: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#0A0D0B" />
  <div style={{position: 'absolute', left: 140, right: 220, top: 380, height: 680, borderRadius: 30, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  {c.lignes.slice(0, 3).map((l, i) => <div key={i} style={{position: 'absolute', left: -200, right: -200, top: 330 + i * 300, height: 120, background: i === c.surligne ? a : i % 2 ? '#fff' : '#111', transform: `rotate(${[-7, 5, -3][i]}deg)`, display: 'flex', alignItems: 'center', overflow: 'hidden', opacity: pr(f, i * 6, i * 6 + 10), boxShadow: '0 10px 30px rgba(0,0,0,.5)'}}>
    <div style={{whiteSpace: 'nowrap', fontFamily: T, fontSize: 80, color: i === c.surligne || i % 2 ? '#0A0D0B' : '#fff', transform: `translateX(${(i % 2 ? -1 : 1) * ((f * 5) % 900) - 900}px)`}}>{`${MAJ(l)}  ★  `.repeat(8)}</div></div>)}</>);
// 18. Calendrier : la page du jour qui se détache
const Calendrier: React.FC<M> = ({f, c, a, K}) => { const d = c.date ? new Date(`${c.date}T12:00:00Z`) : null; const MOIS = ['JANV.', 'FÉVR.', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];
  return (<><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="brightness(.4)" />
    <div style={{position: 'absolute', left: 240, top: 260, width: 500, height: 560, background: '#fff', borderRadius: 26, overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.6)', transform: `scale(${rs(f, 0)})`}}>
      <div style={{height: 140, background: K.rouge, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, fontSize: 80, color: '#fff'}}>{d ? MOIS[d.getUTCMonth()] : MAJ(c.etiquette)}</div>
      <div style={{textAlign: 'center', fontFamily: T, fontSize: 330, lineHeight: 1.2, color: '#111'}}>{d ? d.getUTCDate() : '!'}</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 140, height: 420, background: '#fff', transformOrigin: 'top', transform: `perspective(1200px) rotateX(${pr(f, 14, 34) * 110}deg)`, opacity: 1 - pr(f, 30, 34), textAlign: 'center', fontFamily: T, fontSize: 330, lineHeight: 1.2, color: '#999'}}>{d ? Math.max(1, d.getUTCDate() - 1) : ''}</div></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 880}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 100)} align="center" d={30} /></div></>); };
// 19. Radar : un balayage de radar autour de la photo
const Radar: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 38%, #0b2a1b, #020604 75%)" />
  <svg width="1080" height="1000" style={{position: 'absolute', top: 220}}>
    {[120, 220, 320, 410].map((r) => <circle key={r} cx="490" cy="440" r={r} fill="none" stroke={a} strokeOpacity=".3" strokeWidth="3" />)}
    <line x1="80" y1="440" x2="900" y2="440" stroke={a} strokeOpacity=".3" strokeWidth="3" /><line x1="490" y1="30" x2="490" y2="850" stroke={a} strokeOpacity=".3" strokeWidth="3" />
    <path d="M490 440 L900 440 A410 410 0 0 0 780 150 Z" fill={a} opacity=".25" transform={`rotate(${f * 4} 490 440)`} />
    {Array.from({length: 6}, (_, i) => <circle key={i} cx={490 + Math.cos(i * 1.3) * (150 + i * 40)} cy={440 + Math.sin(i * 1.3) * (150 + i * 40)} r="10" fill={a} opacity={Math.max(0, 1 - (((f * 4 - i * 74) % 360 + 360) % 360) / 200)} />)}</svg>
  <div style={{position: 'absolute', left: 340, top: 510, width: 300, height: 300, borderRadius: 300, overflow: 'hidden', border: `6px solid ${a}`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1100}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 84)} align="center" d={12} /></div></>);
// 20. Mot vertical : le mot clé géant le long du bord, le reste à droite
const MotVertical: React.FC<M> = ({f, c, a}) => { const mot = MAJ(c.lignes[c.surligne] ?? c.lignes[0] ?? '');
  return (<><Ph c={c} f={f} a={a} style={{left: 250, right: 0, top: 0, bottom: 0}} filtre="brightness(.65)" /><Fond bg="linear-gradient(90deg, #0A0D0B 20%, transparent 70%)" />
    <div style={{position: 'absolute', left: 30, top: 1260, transformOrigin: 'left top', transform: `rotate(-90deg) translateX(${-60 + pr(f, 0, 30) * 60 + f * 0.3}px)`, fontFamily: T, fontSize: Math.min(300, Math.floor(2000 / (0.5 * Math.max(4, mot.length)))), lineHeight: 0.9, color: a, whiteSpace: 'nowrap'}}>{mot}</div>
    <div style={{position: 'absolute', left: 330, right: 170, top: 700}}><Lignes c={{...c, lignes: c.lignes.filter((_, i) => i !== c.surligne), surligne: -1}} f={f} a={a} t={taille(c.lignes, 560, 90)} d={12} anim="droite" /><Detail c={c} f={f} couleur="#fff" style={{marginTop: 24}} t={38} /></div></>); };
// 21. Mosaïque : la photo en carreaux qui arrivent un à un
const Mosaique: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#0A0D0B" />
  {Array.from({length: 12}, (_, i) => { const x = i % 3, y = Math.floor(i / 3); const k = rs(f, alea(i) * 18, 160);
    return <div key={i} style={{position: 'absolute', left: 70 + x * 285, top: 250 + y * 190, width: 275, height: 180, overflow: 'hidden', transform: `scale(${k}) rotate(${(1 - k) * 30}deg)`, opacity: k}}>
      {c.photo ? <Img src={staticFile(c.photo.src)} style={{position: 'absolute', left: -x * 285, top: -y * 190, width: 845, height: 750, objectFit: 'cover', objectPosition: '50% 25%', transform: `scale(${1.05 + 0.0005 * f})`}} /> : <div style={{width: '100%', height: '100%', background: i % 3 === 1 ? a : '#1e2a24', opacity: 0.4 + 0.6 * alea(i + 2)}} />}</div>; })}
  <div style={{position: 'absolute', left: 70, right: 170, top: 1040}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 96)} d={20} /></div></>);
// 22. Dossier confidentiel : chemise cartonnée, tampon, texte tapé à la machine
const Dossier: React.FC<M> = ({f, c, a, K}) => { const txt = c.lignes.join(' '); const n = Math.floor(pr(f, 14, 60) * txt.length);
  return (<><Fond bg="radial-gradient(circle at 50% 40%, #2b2620, #0e0c0a 80%)" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 270, height: 950, background: '#D9B97A', borderRadius: '0 20px 20px 20px', transform: `rotate(-2deg) translateY(${(1 - rs(f, 0)) * 900}px)`, boxShadow: '0 30px 60px rgba(0,0,0,.6)'}}>
      <div style={{position: 'absolute', top: -60, left: 0, width: 300, height: 70, background: '#D9B97A', borderRadius: '20px 20px 0 0'}} />
      <div style={{position: 'absolute', left: 50, top: 50, width: 340, height: 420, background: '#fff', padding: 12, transform: 'rotate(3deg)'}}><Ph c={c} f={f} a={a} style={{inset: 12}} filtre="grayscale(1) contrast(1.2)" />
        <div style={{position: 'absolute', top: -26, left: 140, width: 40, height: 90, border: '6px solid #999', borderRadius: 20}} /></div>
      <div style={{position: 'absolute', right: 40, top: 110, color: K.rouge, border: `7px solid ${K.rouge}`, fontFamily: T, fontSize: 62, padding: '0 20px', transform: `rotate(14deg) scale(${2.2 - 1.2 * rs(f, 8, 220)})`, opacity: pr(f, 8, 11) * 0.85}}>CONFIDENTIEL</div>
      <div style={{position: 'absolute', left: 50, right: 50, top: 520, fontFamily: '"Courier New", monospace', fontWeight: 700, fontSize: 56, lineHeight: 1.2, color: '#1a1a1a'}}>{MAJ(txt.slice(0, n))}<span style={{opacity: Math.floor(f / 8) % 2}}>▌</span></div></div></>); };
// 23. Citation géante : guillemets énormes, la photo en médaillon
const Citation: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#0A0D0B" /><Ph c={c} f={f} a={a} style={{inset: 0, opacity: 0.25}} filtre="grayscale(1) blur(4px)" />
  <div style={{position: 'absolute', left: 50, top: 180, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 520, lineHeight: 1, color: a, opacity: 0.9, transform: `scale(${rs(f, 0, 110)}) rotate(${sin(f, 200) * 3}deg)`}}>“</div>
  <div style={{position: 'absolute', left: 110, right: 190, top: 560}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 780, 96, 0.45)} police={SERIF} maj={false} d={10} style={{fontStyle: 'italic', fontWeight: 800}} /></div>
  <div style={{position: 'absolute', left: 110, top: 1080, display: 'flex', alignItems: 'center', gap: 26, opacity: pr(f, 30, 40)}}>
    <div style={{width: 130, height: 130, borderRadius: 130, overflow: 'hidden', border: `4px solid ${a}`, position: 'relative'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{fontFamily: S, fontWeight: 800, fontSize: 42, color: '#fff', letterSpacing: 3}}>{MAJ(c.badge || c.etiquette)}</div></div></>);
// 24. Jauge de rumeur : de « piste » à « officiel » selon le texte
const Jauge: React.FC<M> = ({f, c, a, K}) => { const t = (c.lignes.join(' ') + ' ' + (c.detail ?? '')).toLowerCase();
  const niveau = /officiel|confirm|annonc|sign[ée]/.test(t) ? 0.92 : /aurait|serait|pourrait|selon|piste|int[ée]r[eê]t|envisag/.test(t) ? 0.45 : 0.65;
  const v = niveau * pr(f, 6, 40) + sin(f, 26) * 0.015; const ang = -90 + 180 * v;
  return (<><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="brightness(.35)" />
    <svg width="1080" height="640" style={{position: 'absolute', top: 260}}>
      <defs><linearGradient id="jg" x1="0" x2="1"><stop offset="0" stopColor="#4DA3FF" /><stop offset=".5" stopColor="#FFD000" /><stop offset="1" stopColor={K.rouge} /></linearGradient></defs>
      <path d="M140 520 A350 350 0 0 1 840 520" fill="none" stroke="url(#jg)" strokeWidth="60" />
      <line x1="490" y1="520" x2="490" y2="210" stroke="#fff" strokeWidth="14" strokeLinecap="round" transform={`rotate(${ang} 490 520)`} /><circle cx="490" cy="520" r="30" fill="#fff" />
      <text x="140" y="600" fontFamily={S} fontWeight="800" fontSize="40" fill="#fff" textAnchor="middle">PISTE</text><text x="840" y="600" fontFamily={S} fontWeight="800" fontSize="40" fill="#fff" textAnchor="middle">OFFICIEL</text></svg>
    <div style={{position: 'absolute', left: 70, right: 170, top: 920}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 96)} align="center" d={20} /></div></>); };
// 25. Feuille de match : feuille officielle, lignes écrites à la main
const Feuille: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#1a1f1c" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 260, height: 970, background: '#FBFAF4', transform: `rotate(1.5deg) translateY(${(1 - rs(f, 0)) * 1000}px)`, padding: '40px 46px', backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 79px, #c9d6e6 79px 82px)', backgroundPosition: '0 250px', boxShadow: '0 30px 60px rgba(0,0,0,.5)'}}>
    <div style={{display: 'flex', gap: 30, alignItems: 'center', borderBottom: '5px solid #111', paddingBottom: 20}}>
      <div style={{width: 160, height: 190, position: 'relative', border: '3px solid #111'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
      <div><div style={{fontFamily: S, fontWeight: 800, fontSize: 40, color: '#555', letterSpacing: 4}}>FEUILLE DE MATCH</div><div style={{fontFamily: T, fontSize: 66, color: '#111'}}>{MAJ(c.badge || c.etiquette)}</div></div></div>
    {c.lignes.map((l, i) => <div key={i} style={{marginTop: i ? 0 : 40, height: 82, display: 'flex', alignItems: 'center', gap: 24, fontFamily: S, fontWeight: 800, fontSize: 60, color: i === c.surligne ? '#1f4fd1' : '#111', clipPath: `inset(0 ${(1 - pr(f, 14 + i * 10, 30 + i * 10)) * 100}% 0 0)`}}>
      <span style={{fontFamily: T, fontSize: 44, color: '#999', width: 50}}>{i + 1}</span>{MAJ(l)}</div>)}
    <svg width="300" height="120" style={{position: 'absolute', right: 40, bottom: 40}}><path d="M10 80 C 60 10, 90 110, 140 50 S 230 30, 290 70" fill="none" stroke="#1f4fd1" strokeWidth="6" strokeDasharray="500" strokeDashoffset={500 * (1 - pr(f, 50, 80))} /></svg></div></>);

// ======================= SÉRIE 2 =======================
// 26. Couverture magazine
const Magazine: React.FC<M> = ({f, c, a}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} />
  <Fond bg="linear-gradient(180deg, rgba(0,0,0,.2) 0%, transparent 30%, rgba(0,0,0,.75) 75%)" />
  <div style={{position: 'absolute', left: 60, right: 150, top: 200, fontFamily: T, fontSize: 168, lineHeight: 1, color: a, letterSpacing: -2, transform: `translateY(${(1 - rs(f, 0)) * -300}px)`, textShadow: '0 6px 20px rgba(0,0,0,.4)'}}>COUP D'ENVOI</div>
  <div style={{position: 'absolute', left: 64, top: 380, fontFamily: S, fontWeight: 800, fontSize: 36, color: '#fff', letterSpacing: 6}}>{`N° ${c.date ? c.date.slice(8, 10) + c.date.slice(5, 7) : '1'} · ${MAJ(c.etiquette)}`}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 880}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 110)} d={12} /></div>
  <div style={{position: 'absolute', right: 190, top: 480, width: 200, height: 200, borderRadius: 200, background: '#FFD000', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: T, fontSize: 40, lineHeight: 1, color: '#111', transform: `rotate(${12 + sin(f, 60) * 4}deg) scale(${rs(f, 20, 200)})`, padding: 20}}>{MAJ(c.badge || 'EXCLU')}</div></>);
// 27. Néon de nuit : mur de briques, texte en tubes néon qui grésille
const Neon: React.FC<M> = ({f, c}) => { const n = '#FF4FD8', b = '#4DE3FF'; const vac = alea(Math.floor(f / 3)) > 0.93 ? 0.35 : 1;
  return (<><Fond bg="#0d0710" /><AbsoluteFill style={{backgroundImage: 'linear-gradient(#ffffff08 2px, transparent 2px), linear-gradient(90deg, #ffffff08 2px, transparent 2px)', backgroundSize: '120px 60px'}} />
    <div style={{position: 'absolute', left: 190, top: 270, width: 600, height: 600, borderRadius: 40, border: `8px solid ${b}`, boxShadow: `0 0 30px ${b}, inset 0 0 30px ${b}`, overflow: 'hidden', opacity: pr(f, 0, 10)}}><Ph c={c} f={f} a={b} style={{inset: 0}} filtre="saturate(1.3) contrast(1.1)" /></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 930, opacity: vac}}><Lignes c={c} f={f} a={b} t={taille(c.lignes, 840, 100)} couleur="#fff" align="center" d={8} style={{textShadow: `0 0 10px ${n}, 0 0 30px ${n}, 0 0 60px ${n}`}} /></div></>); };
// 28. Verre dépoli : photo floue, carte de verre au centre
const Verre: React.FC<M> = ({f, c, a}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="blur(18px) saturate(1.4) brightness(.8)" />
  {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 200 + sin(f, 180, i * 60) * 200, top: 300 + i * 300 + sin(f, 140, i * 30) * 80, width: 380, height: 380, borderRadius: 400, background: [a, '#4DE3FF', '#FF4FD8'][i], filter: 'blur(90px)', opacity: 0.45}} />)}
  <div style={{position: 'absolute', left: 90, right: 190, top: 300, padding: 40, borderRadius: 40, background: 'rgba(255,255,255,.14)', border: '2px solid rgba(255,255,255,.4)', boxShadow: '0 30px 60px rgba(0,0,0,.3)', transform: `translateY(${(1 - rs(f, 0)) * 200}px)`, opacity: rs(f, 0)}}>
    <div style={{height: 440, borderRadius: 26, overflow: 'hidden', position: 'relative'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{marginTop: 30}}><Badge c={c} f={f} a="#fff" style={{fontSize: 34}} /><Lignes c={c} f={f} a={a} t={taille(c.lignes, 720, 84)} d={12} /></div></div></>);
// 29. Duotone : photo en deux couleurs, titre géant
const Duotone: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#2B0B5E" />
  <Ph c={c} f={f} a={a} style={{inset: 0, mixBlendMode: 'screen', opacity: 0.9}} filtre="grayscale(1) contrast(1.3)" />
  <AbsoluteFill style={{background: a, mixBlendMode: 'multiply'}} />
  <div style={{position: 'absolute', left: 70, right: 170, top: 760, mixBlendMode: 'normal'}}><Lignes c={{...c, surligne: -1}} f={f} a={a} t={taille(c.lignes, 840, 130)} couleur="#fff" d={6} anim="zoom" style={{textShadow: '0 6px 0 #2B0B5E, 0 0 30px #2B0B5E'}} /></div>
  <div style={{position: 'absolute', left: 70, top: 280}}><Badge c={c} f={f} a="#2B0B5E" fond /></div></>);
// 30. Éditorial blanc : fond blanc, typo serif, filets fins
const EditoBlanc: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#F7F4EE" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 4, background: '#111', transform: `scaleX(${pr(f, 0, 20)})`, transformOrigin: 'left'}} />
  <div style={{position: 'absolute', left: 70, top: 270, fontFamily: S, fontWeight: 800, fontSize: 34, color: '#B4462A', letterSpacing: 8}}>{MAJ(c.badge || c.etiquette)}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 340}}><Lignes c={c} f={f} a="#B4462A" t={taille(c.lignes, 840, 100, 0.45)} couleur="#111" police={SERIF} maj={false} style={{fontStyle: 'italic', fontWeight: 800}} d={6} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 720, height: 500, clipPath: `inset(0 ${(1 - pr(f, 14, 34)) * 100}% 0 0)`}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.1)" /></div></>);
// 31. Dégradé coucher de soleil : soleil, silhouette, texte
const Coucher: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg={`linear-gradient(180deg, #2a0f4a ${0 + sin(f, 300) * 5}%, #c2185b 45%, #ff8a3d 75%, #ffd36b 100%)`} />
  <div style={{position: 'absolute', left: 240, top: 420 - pr(f, 0, 60) * 60, width: 500, height: 500, borderRadius: 500, background: 'linear-gradient(180deg, #ffe08a, #ff7a3d)', boxShadow: '0 0 120px #ffb46b'}} />
  <div style={{position: 'absolute', left: 290, top: 320, width: 400, height: 560, borderRadius: '200px 200px 0 0', overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="contrast(1.2) saturate(1.2)" /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 930}}><Lignes c={c} f={f} a="#2a0f4a" t={taille(c.lignes, 840, 104)} couleur="#fff" align="center" d={14} style={{textShadow: '0 6px 20px rgba(0,0,0,.35)'}} /></div></>);
// 32. Bande dessinée : cases, trame, bulle
const BD: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#FFF6D6" /><AbsoluteFill style={{backgroundImage: 'radial-gradient(#e6c95a 4px, transparent 5px)', backgroundSize: '22px 22px', opacity: 0.6}} />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 560, border: '10px solid #111', overflow: 'hidden', transform: `rotate(-1.5deg) scale(${rs(f, 0)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="contrast(1.4) saturate(1.4)" /></div>
  <svg width="560" height="300" style={{position: 'absolute', right: 150, top: 200, transform: `scale(${rs(f, 10, 220)}) rotate(${sin(f, 40) * 3}deg)`}}><polygon points="280,10 330,90 430,40 400,130 540,150 410,190 470,280 340,230 280,300 230,220 100,270 160,180 20,140 160,110 120,30 230,90" fill="#FFD000" stroke="#111" strokeWidth="8" />
    <text x="280" y="175" textAnchor="middle" fontFamily={T} fontSize="64" fill="#E53935">{MAJ((c.badge || 'BOUM').split(' ')[0]).slice(0, 8)}</text></svg>
  <div style={{position: 'absolute', left: 70, right: 170, top: 850, background: '#fff', border: '8px solid #111', borderRadius: 50, padding: '30px 40px', transform: `scale(${rs(f, 16)})`, transformOrigin: '20% 0'}}>
    <div style={{position: 'absolute', top: -60, left: 120, width: 0, height: 0, borderLeft: '30px solid transparent', borderRight: '30px solid transparent', borderBottom: '60px solid #111'}} />
    <Lignes c={c} f={f} a="#E53935" t={taille(c.lignes, 760, 84)} couleur="#111" d={20} /></div></>);
// 33. Hologramme : la photo projetée, anneaux lumineux
const Holo: React.FC<M> = ({f, c}) => { const h = '#4DE3FF'; const vac = alea(Math.floor(f / 2)) > 0.9 ? 6 : 0;
  return (<><Fond bg="radial-gradient(circle at 50% 70%, #062033, #010409 70%)" />
    <div style={{position: 'absolute', left: 240, top: 270, width: 500, height: 620, transform: `translateX(${vac}px)`, opacity: 0.85, clipPath: `inset(${(1 - pr(f, 0, 30)) * 100}% 0 0 0)`}}>
      <Ph c={c} f={f} a={h} style={{inset: 0}} filtre="grayscale(1) brightness(1.3) sepia(1) hue-rotate(150deg) saturate(3)" />
      <AbsoluteFill style={{background: `repeating-linear-gradient(0deg, ${h}33 0 3px, transparent 3px 8px)`, backgroundPosition: `0 ${f * 2}px`}} /></div>
    {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 190 - i * 30, top: 880 + i * 18, width: 600 + i * 60, height: 90, borderRadius: '50%', border: `4px solid ${h}`, opacity: 0.6 - i * 0.15, transform: `rotateX(70deg) rotate(${f * (i % 2 ? -2 : 2)}deg)`}} />)}
    <div style={{position: 'absolute', left: 70, right: 170, top: 1010}}><Lignes c={c} f={f} a={h} t={taille(c.lignes, 840, 88)} align="center" couleur="#d9f7ff" d={20} style={{textShadow: `0 0 20px ${h}`}} /></div></>); };
// 34. Ticket doré : ticket or avec reflet qui passe
const TicketOr: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 40%, #3a2a08, #0b0802 75%)" />
  {Array.from({length: 20}, (_, i) => <div key={i} style={{position: 'absolute', left: alea(i) * 1080, top: ((alea(i + 7) * 1500 + f * (2 + alea(i) * 3)) % 1500), width: 14, height: 14, background: '#FFD36B', transform: `rotate(${f * 5 + i * 20}deg)`, opacity: 0.6}} />)}
  <div style={{position: 'absolute', left: 70, right: 170, top: 400, height: 640, borderRadius: 30, background: 'linear-gradient(135deg, #8a6212, #FFD36B 30%, #b8860b 55%, #FFE9A8 75%, #8a6212)', padding: 30, transform: `rotate(${-4 + sin(f, 160) * 2}deg) scale(${rs(f, 0)})`, boxShadow: '0 40px 80px rgba(0,0,0,.6)', overflow: 'hidden'}}>
    <div style={{display: 'flex', gap: 30, height: '100%', border: '4px dashed #5a3e08', borderRadius: 20, padding: 26}}>
      <div style={{width: 280, position: 'relative', borderRadius: 16, overflow: 'hidden', flexShrink: 0}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="sepia(.6) contrast(1.1)" /></div>
      <div style={{flex: 1}}><div style={{fontFamily: S, fontWeight: 800, fontSize: 34, color: '#5a3e08', letterSpacing: 6}}>TICKET D'OR</div><Lignes c={c} f={f} a="#7a1d0a" t={taille(c.lignes, 440, 72)} couleur="#2b1d03" d={12} /></div></div>
    <div style={{position: 'absolute', inset: 0, background: `linear-gradient(110deg, transparent ${(f * 2.5) % 300 - 80}%, rgba(255,255,255,.6) ${(f * 2.5) % 300 - 70}%, transparent ${(f * 2.5) % 300 - 60}%)`}} /></div></>);
// 35. Graffiti : mur de béton, affiche collée, texte bombé
const Graffiti: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="linear-gradient(180deg, #5d5d5a, #3f3f3c)" /><AbsoluteFill style={{backgroundImage: 'radial-gradient(#00000022 2px, transparent 3px), radial-gradient(#ffffff11 2px, transparent 3px)', backgroundSize: '17px 17px, 23px 23px'}} />
  <div style={{position: 'absolute', left: 140, top: 260, width: 640, height: 640, transform: `rotate(-3deg) scale(${rs(f, 0)})`, boxShadow: '0 10px 20px rgba(0,0,0,.4)'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="contrast(1.3) saturate(1.2)" />
    <AbsoluteFill style={{background: 'linear-gradient(160deg, transparent 80%, rgba(255,255,255,.3) 80%)'}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 900, transform: 'rotate(-5deg)'}}>
    {c.lignes.map((l, i) => <div key={i} style={{fontFamily: T, fontSize: taille(c.lignes, 840, 110), lineHeight: 1.05, color: i === c.surligne ? a : '#FF4FD8', WebkitTextStroke: '5px #111', paintOrder: 'stroke', clipPath: `inset(0 ${(1 - pr(f, 10 + i * 10, 26 + i * 10)) * 100}% 0 0)`, textShadow: '6px 6px 0 #111'}}>{MAJ(l)}</div>)}
    {Array.from({length: 5}, (_, i) => <div key={i} style={{position: 'absolute', left: 80 + i * 150, top: 110, width: 8, height: 30 + pr(f, 30, 90) * (40 + alea(i) * 80), background: '#FF4FD8', borderRadius: 8}} />)}</div></>);
// 36. Minimal noir : presque rien, une ligne, un point
const Minimal: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#000" />
  <div style={{position: 'absolute', left: 70, top: 270, width: 240, height: 240, borderRadius: 240, overflow: 'hidden', opacity: pr(f, 0, 20)}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1)" /></div>
  <div style={{position: 'absolute', left: 70, top: 540, width: 700 * pr(f, 6, 40), height: 2, background: '#fff'}} />
  <div style={{position: 'absolute', left: 70 + 700 * pr(f, 6, 40), top: 532, width: 18, height: 18, borderRadius: 18, background: a}} />
  <div style={{position: 'absolute', left: 70, right: 170, top: 600}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 92, 0.55)} police={B} maj={false} style={{fontWeight: 500, letterSpacing: -1}} d={14} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1000}}><Detail c={c} f={f} couleur="#888" d={34} t={38} /></div></>);
// 37. Rétro années 80 : grille qui défile, soleil rayé, titre chromé
const Retro: React.FC<M> = ({f, c}) => (<>
  <Fond bg="linear-gradient(180deg, #0a0220 0%, #2b0a4a 50%, #120018 52%)" />
  <div style={{position: 'absolute', left: 240, top: 330, width: 500, height: 500, borderRadius: 500, overflow: 'hidden', background: 'linear-gradient(180deg, #ffe24d, #ff2d95)'}}>
    <Ph c={c} f={f} a="#ff2d95" style={{inset: 0, mixBlendMode: 'multiply'}} filtre="grayscale(1) contrast(1.3)" />
    {Array.from({length: 6}, (_, i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, top: 290 + i * 36, height: 6 + i * 3, background: '#2b0a4a'}} />)}</div>
  <div style={{position: 'absolute', left: -300, right: -300, top: 1000, height: 600, perspective: 400}}><div style={{width: '100%', height: '100%', transform: 'rotateX(70deg)', transformOrigin: 'top', backgroundImage: 'linear-gradient(#ff2d95 3px, transparent 3px), linear-gradient(90deg, #ff2d95 3px, transparent 3px)', backgroundSize: '90px 90px', backgroundPosition: `0 ${(f * 4) % 90}px`}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 820}}><Lignes c={c} f={f} a="#4DE3FF" t={taille(c.lignes, 840, 100)} align="center" d={10} style={{fontStyle: 'italic', textShadow: '0 4px 0 #ff2d95, 0 0 30px #ff2d95'}} /></div></>);
// 38. Papier déchiré : photo en haut, bord déchiré, texte sur le papier
const Dechire: React.FC<M> = ({f, c, a}) => { const pts = Array.from({length: 25}, (_, i) => `${i * 4.2}% ${alea(i) * 5}%`).join(', ');
  return (<><Ph c={c} f={f} a={a} style={{inset: 0}} />
    <div style={{position: 'absolute', left: -20, right: -20, top: 1700 - pr(f, 0, 26) * 900, height: 1200, background: '#F2EEE3', clipPath: `polygon(${pts}, 100% 3%, 100% 100%, 0 100%)`, boxShadow: '0 -10px 30px rgba(0,0,0,.4)', padding: '110px 190px 0 90px'}}>
      <Badge c={c} f={f} a="#B4462A" style={{fontSize: 36}} /><Lignes c={c} f={f} a="#B4462A" t={taille(c.lignes, 820, 96)} couleur="#111" d={16} /></div></>); };
// 39. Spot lumière : scène sombre, un projecteur qui balaie et s'arrête sur la photo
const Spot: React.FC<M> = ({f, c, a}) => { const x = 490 + (1 - pr(f, 0, 40)) * 400 * Math.cos(f / 10);
  return (<><Fond bg="#050505" />
    <div style={{position: 'absolute', left: 190, top: 300, width: 600, height: 640, borderRadius: 30, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <AbsoluteFill style={{background: `radial-gradient(circle 360px at ${x}px 620px, transparent 0%, transparent 60%, rgba(0,0,0,.92) 100%)`}} />
    <div style={{position: 'absolute', left: x - 380, top: -200, width: 760, height: 900, background: 'linear-gradient(180deg, rgba(255,255,230,.18), transparent)', clipPath: 'polygon(45% 0, 55% 0, 100% 100%, 0 100%)'}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 1000}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 92)} align="center" d={36} /></div></>); };
// 40. Blocs de couleur à la suisse : grille, aplats, grosse typo alignée à gauche
const Suisse: React.FC<M> = ({f, c, a, K}) => (<>
  <Fond bg="#EDEDE8" />
  <div style={{position: 'absolute', left: 0, top: 230, width: 620 * rs(f, 0), height: 300, background: K.rouge}} />
  <div style={{position: 'absolute', left: 620, top: 230, width: 460, height: 640 * rs(f, 6), overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.2)" /></div>
  <div style={{position: 'absolute', left: 0, top: 530, width: 620, height: 340 * rs(f, 10), background: '#111'}} />
  <div style={{position: 'absolute', left: 70, top: 270, fontFamily: T, fontSize: Math.min(200, Math.floor(1000 / Math.max(2, (chiffreDe(c) ?? c.badge ?? c.etiquette).length))), lineHeight: 1, color: '#fff', opacity: pr(f, 10, 20), whiteSpace: 'nowrap'}}>{chiffreDe(c) ?? MAJ(c.badge || c.etiquette)}</div>
  <div style={{position: 'absolute', left: 70, top: 570, fontFamily: S, fontWeight: 800, fontSize: 40, color: '#fff', letterSpacing: 4}}>{MAJ(c.etiquette)}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 900}}><Lignes c={c} f={f} a={K.rouge} t={taille(c.lignes, 840, 96)} couleur="#111" d={16} anim="gauche" /></div></>);
// 41. Encre japonaise : cercle à l'encre, sceau rouge, papier
const Encre: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#F3ECDD" /><AbsoluteFill style={{backgroundImage: 'radial-gradient(#00000008 1px, transparent 2px)', backgroundSize: '9px 9px'}} />
  <div style={{position: 'absolute', left: 250, top: 320, width: 480, height: 480, borderRadius: 480, overflow: 'hidden', opacity: pr(f, 20, 40)}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.3)" /></div>
  <svg width="1080" height="900" style={{position: 'absolute', top: 160}}><circle cx="490" cy="400" r="300" fill="none" stroke="#111" strokeWidth="44" strokeLinecap="round" strokeDasharray="1885" strokeDashoffset={1885 * (1 - pr(f, 0, 30) * 0.92)} transform={`rotate(${-80 + f * 0.1} 490 400)`} opacity=".9" /></svg>
  <div style={{position: 'absolute', right: 190, top: 820, width: 130, height: 130, background: '#C62828', color: '#F3ECDD', fontFamily: T, fontSize: 40, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', transform: `scale(${rs(f, 34, 220)}) rotate(4deg)`}}>{MAJ((c.badge || 'CE').slice(0, 6))}</div>
  <div style={{position: 'absolute', left: 70, right: 340, top: 1000}}><Lignes c={c} f={f} a="#C62828" t={taille(c.lignes, 670, 90)} couleur="#111" d={30} /></div></>);
// 42. Fil d'actu : des messages qui remontent
const FilActu: React.FC<M> = ({f, c, a}) => { const msgs = [c.badge || c.etiquette, ...c.lignes, c.detail ?? ''].filter(Boolean);
  return (<><Fond bg="#0f1419" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 1000, overflow: 'hidden'}}>
      <div style={{transform: `translateY(${300 - pr(f, 0, 90) * 300}px)`}}>
        {msgs.map((m, i) => <div key={i} style={{display: 'flex', gap: 22, padding: '26px 0', borderBottom: '2px solid #2a323a', opacity: pr(f, i * 12, i * 12 + 10)}}>
          <div style={{width: 96, height: 96, borderRadius: 96, overflow: 'hidden', position: 'relative', flexShrink: 0, border: `3px solid ${a}`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
          <div><div style={{fontFamily: B, fontWeight: 500, fontSize: 30, color: '#8b98a5'}}><b style={{color: '#fff'}}>Coup d'Envoi</b> @coupdenvoitv</div>
            <div style={{fontFamily: B, fontWeight: 500, fontSize: i === c.surligne + 1 ? 50 : 42, lineHeight: 1.2, color: i === c.surligne + 1 ? a : '#e7e9ea'}}>{m}</div></div></div>)}</div></div></>); };
// 43. Cercle central : la photo dans le rond central du terrain
const Rond: React.FC<M> = ({f, c, a, K}) => (<>
  <Fond bg={`repeating-linear-gradient(0deg, ${K.gazon} 0 150px, ${K.gazon2} 150px 300px)`} />
  <svg width="1080" height="1920" style={{position: 'absolute'}}><line x1="0" y1="640" x2="1080" y2="640" stroke="#fff" strokeWidth="8" opacity=".8" />
    <circle cx="490" cy="640" r="330" fill="none" stroke="#fff" strokeWidth="8" opacity=".8" strokeDasharray="2073" strokeDashoffset={2073 * (1 - pr(f, 0, 30))} transform={`rotate(${f * 0.4} 490 640)`} /></svg>
  <div style={{position: 'absolute', left: 190, top: 340, width: 600, height: 600, borderRadius: 600, overflow: 'hidden', transform: `scale(${rs(f, 8, 110)})`, boxShadow: '0 0 0 10px #fff'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1010, background: 'rgba(0,0,0,.55)', padding: '24px 30px'}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 780, 88)} align="center" d={20} /></div></>);
// 44. Photo dans un cadre doré, comme au musée, avec son cartel
const CadreOr: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 30%, #4a1620, #1a060a 80%)" />
  <div style={{position: 'absolute', left: 140, top: 250, width: 700, height: 760, padding: 44, background: 'linear-gradient(135deg, #7a5410, #f6d27a 25%, #a8781e 50%, #ffe7a3 70%, #7a5410)', boxShadow: '0 30px 70px rgba(0,0,0,.7), inset 0 0 0 10px #5a3c08', transform: `scale(${0.85 + 0.15 * rs(f, 0)})`}}>
    <div style={{position: 'relative', width: '100%', height: '100%', boxShadow: 'inset 0 0 30px #000'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{position: 'absolute', inset: 0, background: `linear-gradient(120deg, transparent ${(f * 1.5) % 260 - 60}%, rgba(255,255,255,.35) ${(f * 1.5) % 260 - 52}%, transparent ${(f * 1.5) % 260 - 44}%)`}} /></div>
  <div style={{position: 'absolute', left: 140, width: 700, top: 1040, background: '#F4EFE2', padding: '24px 30px', opacity: pr(f, 18, 30)}}>
    <Lignes c={c} f={f} a="#7a1d0a" t={taille(c.lignes, 640, 64, 0.45)} couleur="#111" police={SERIF} maj={false} style={{fontStyle: 'italic', fontWeight: 800}} d={20} /></div></>);
// 45. Chiffres empilés : lignes empilées pleine largeur, pleines ou en contour
const Empiles: React.FC<M> = ({f, c, a}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) brightness(.3)" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 260}}>
    {[...c.lignes, ...c.lignes].slice(0, 5).map((l, i) => { const k = rs(f, i * 5, 160); const t = Math.min(220, Math.floor(840 / (0.5 * Math.max(3, l.length))));
      return <div key={i} style={{fontFamily: T, fontSize: t, lineHeight: 0.95, whiteSpace: 'nowrap', color: i % 2 ? 'transparent' : (i % c.lignes.length === c.surligne ? a : '#fff'), WebkitTextStroke: i % 2 ? `3px ${a}` : 'none', transform: `translateX(${(1 - k) * (i % 2 ? 900 : -900) + sin(f, 80, i * 15) * 10}px)`}}>{MAJ(l)}</div>; })}</div></>);
// 46. Vitrail : polygones colorés translucides et plombs noirs sur la photo
const Vitrail: React.FC<M> = ({f, c, a}) => { const cols = [a, '#2E6BFF', '#E53935', '#FFC400', '#7B3FE4', '#00B894'];
  const pts = Array.from({length: 16}, (_, i) => [((i % 4) + 0.2 + alea(i) * 0.6) * 270, (Math.floor(i / 4) + 0.2 + alea(i + 30) * 0.6) * 280]);
  return (<><Fond bg="#0A0D0B" />
    <div style={{position: 'absolute', left: 40, right: 40, top: 230, height: 1120, overflow: 'hidden', borderRadius: '500px 500px 0 0'}}>
      <Ph c={c} f={f} a={a} style={{inset: 0}} />
      <svg width="1000" height="1120" style={{position: 'absolute', left: 0, top: 0}}>{pts.map(([x, y], i) => i % 4 < 3 && i < 12 ? <polygon key={i} points={`${x},${y} ${pts[i + 1][0]},${pts[i + 1][1]} ${pts[i + 5][0]},${pts[i + 5][1]} ${pts[i + 4][0]},${pts[i + 4][1]}`} fill={cols[i % 6]} fillOpacity={0.28 + 0.12 * sin(f, 60, i * 9)} stroke="#111" strokeWidth="12" /> : null)}</svg></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1010, background: 'rgba(10,13,11,.8)', padding: '20px 26px'}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 780, 80)} align="center" d={16} /></div></>); };
// 47. Typo en vague : les lettres de la ligne principale ondulent
const Vague: React.FC<M> = ({f, c, a}) => { const L = MAJ(c.lignes[c.surligne] ?? c.lignes[0] ?? ''); const t = Math.min(170, Math.floor(860 / (0.5 * Math.max(4, L.length))));
  return (<><Ph c={c} f={f} a={a} style={{left: 0, right: 0, top: 0, height: 900}} /><Fond bg="linear-gradient(180deg, transparent 20%, #0A0D0B 47%)" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 860, textAlign: 'center', fontFamily: T, fontSize: t, color: a, whiteSpace: 'nowrap'}}>
      {L.split('').map((ch, i) => <span key={i} style={{display: 'inline-block', transform: `translateY(${sin(f, 40, i * 4) * 22 + (1 - rs(f, i * 1.5)) * 200}px) rotate(${sin(f, 40, i * 4 + 10) * 6}deg)`, opacity: rs(f, i * 1.5)}}>{ch === ' ' ? ' ' : ch}</span>)}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 880 + t * 1.2}}><Lignes c={{...c, lignes: c.lignes.filter((_, i) => i !== c.surligne), surligne: -1}} f={f} a={a} t={taille(c.lignes, 840, 72)} align="center" d={24} /></div></>); };
// 48. Carte postale : photo, timbre, cachet, mots écrits
const CartePostale: React.FC<M> = ({f, c, a, K}) => (<>
  <Fond bg="radial-gradient(circle at 50% 40%, #35506b, #101a24 80%)" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 300, height: 900, background: '#FBF7EC', padding: 28, transform: `rotate(${3 - 3 * rs(f, 0) + sin(f, 150) * 1}deg) translateX(${(1 - rs(f, 0)) * 1000}px)`, boxShadow: '0 30px 60px rgba(0,0,0,.6)'}}>
    <div style={{position: 'relative', height: 470}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="saturate(1.3) sepia(.15)" />
      <div style={{position: 'absolute', left: 24, bottom: 20, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 60, color: '#fff', textShadow: '0 4px 12px rgba(0,0,0,.6)'}}>{`Bons baisers de ${c.badge ? c.badge.toLowerCase() : 'Coup d’Envoi'}`.slice(0, 32)}</div></div>
    <div style={{position: 'absolute', right: 30, top: 520, width: 130, height: 160, border: '6px dotted #B4462A', background: a, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, fontSize: 40, color: '#111'}}>CE</div>
    <svg width="240" height="240" style={{position: 'absolute', right: 170, top: 620, opacity: pr(f, 20, 26) * 0.7, transform: `rotate(${-20}deg)`}}><circle cx="120" cy="120" r="90" fill="none" stroke={K.rouge} strokeWidth="6" /><text x="120" y="130" textAnchor="middle" fontFamily={S} fontWeight="800" fontSize="34" fill={K.rouge}>{c.date ? c.date.split('-').reverse().slice(0, 2).join('.') : 'FOOT'}</text></svg>
    <div style={{position: 'absolute', left: 36, right: 200, top: 530}}><Lignes c={c} f={f} a="#B4462A" t={taille(c.lignes, 560, 64)} couleur="#1a2a4a" police={S} d={16} style={{fontWeight: 800}} /></div></div></>);
// 49. Ondes radio : ondes qui partent d'un micro
const Ondes: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 35%, #1a1030, #05030b 75%)" />
  {Array.from({length: 6}, (_, i) => { const r = ((f * 4 + i * 110) % 660); return <div key={i} style={{position: 'absolute', left: 490 - r, top: 600 - r, width: r * 2, height: r * 2, borderRadius: r * 2, border: `5px solid ${a}`, opacity: 1 - r / 660}} />; })}
  <div style={{position: 'absolute', left: 290, top: 400, width: 400, height: 400, borderRadius: 400, overflow: 'hidden', border: `8px solid ${a}`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  <div style={{position: 'absolute', left: 70, top: 260, display: 'flex', gap: 16, alignItems: 'center'}}><div style={{width: 26, height: 26, borderRadius: 26, background: '#FF3D2E', opacity: 0.4 + 0.6 * Math.abs(sin(f, 30))}} /><div style={{fontFamily: S, fontWeight: 800, fontSize: 42, color: '#fff', letterSpacing: 6}}>À L'ANTENNE</div></div>
  <div style={{position: 'absolute', left: 140, right: 220, top: 860, height: 80, display: 'flex', alignItems: 'center', gap: 10}}>{Array.from({length: 30}, (_, i) => <div key={i} style={{flex: 1, height: 10 + Math.abs(sin(f, 12 + (i % 5), i * 7)) * 70, background: a, borderRadius: 6}} />)}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 990}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 88)} align="center" d={14} /></div></>);
// 50. Luxe noir et or : filets dorés qui se dessinent, texte or
const Luxe: React.FC<M> = ({f, c, a}) => { const or = 'linear-gradient(180deg, #fff1c1 0%, #d4a63a 45%, #8a6212 55%, #f6d27a 100%)';
  return (<><Fond bg="radial-gradient(circle at 50% 30%, #1d1a14, #050403 75%)" />
    <svg width="1080" height="1920" style={{position: 'absolute'}}><rect x="90" y="250" width="800" height="980" fill="none" stroke="#c9a24a" strokeWidth="3" strokeDasharray="3560" strokeDashoffset={3560 * (1 - pr(f, 0, 50))} /><rect x="110" y="270" width="760" height="940" fill="none" stroke="#c9a24a" strokeWidth="1.5" strokeDasharray="3400" strokeDashoffset={3400 * (1 - pr(f, 10, 60))} /></svg>
    <div style={{position: 'absolute', left: 290, top: 320, width: 400, height: 500, borderRadius: '200px 200px 0 0', overflow: 'hidden', opacity: pr(f, 10, 30)}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.15) brightness(.9)" /></div>
    <div style={{position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', fontFamily: S, fontWeight: 600, fontSize: 32, letterSpacing: 14, color: '#c9a24a'}}>{MAJ(c.badge || c.etiquette)}</div>
    <div style={{position: 'absolute', left: 130, right: 210, top: 910}}>{c.lignes.map((l, i) => <div key={i} style={{textAlign: 'center', fontFamily: T, fontSize: taille(c.lignes, 740, 90), lineHeight: 1.05, backgroundImage: or, WebkitBackgroundClip: 'text', color: 'transparent', backgroundSize: '100% 200%', backgroundPosition: `0 ${sin(f, 120) * 50 + 50}%`, opacity: pr(f, 20 + i * 6, 32 + i * 6)}}>{MAJ(l)}</div>)}</div></>); };

export const MODELES: React.FC<M>[] = [TableauStade, CarteJoueur, Billet, Tactique, Var, DerniereMinute, Coupe, ChiffreContour, Polaroid, Notification,
  CompteRebours, Podium, Barres, MaillotDos, Transfert, Carton, Bandeaux, Calendrier, Radar, MotVertical, Mosaique, Dossier, Citation, Jauge, Feuille,
  Magazine, Neon, Verre, Duotone, EditoBlanc, Coucher, BD, Holo, TicketOr, Graffiti, Minimal, Retro, Dechire, Spot, Suisse, Encre, FilActu, Rond, CadreOr, Empiles, Vitrail, Vague, CartePostale, Ondes, Luxe];
// Modèles à fond clair : sous-titres et pied en sombre
export const CLAIRS = new Set([29, 30, 31, 37, 39, 40]); // Éditorial blanc, BD, Papier déchiré, Bloc suisse, Encre japonaise (index base 0)
// Modèles qui mettent un chiffre en avant
export const POUR_CHIFFRES = [7, 10, 39, 44, 49, 13];

// Aides partagées avec la série 3 (src/Modeles2.tsx)
export {T, S, B, SERIF, rs, pr, sin, alea, MAJ, taille, Ph, Lignes, Detail, Badge, Fond, chiffreDe};
