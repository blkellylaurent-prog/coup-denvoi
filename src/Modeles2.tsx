// Série 3 : 50 modèles d'écran de plus pour les Shorts (51 à 100). Même contenu, même zone utile que src/Modeles.tsx :
// de 240 px à 1250 px de haut, 70 px à gauche, 170 px à droite. Tout bouge ; la photo de la personne reste mise en avant.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {M, T, S, B, SERIF, rs, pr, sin, alea, MAJ, taille, Ph, Lignes, Detail, Badge, Fond, chiffreDe} from './Modeles';

const MONO = '"Courier New", "DejaVu Sans Mono", monospace';
const fort = (c: M['c']) => chiffreDe(c) ?? MAJ((c.lignes[c.surligne] ?? c.lignes[0] ?? '').split(' ')[0]);
const etiq = (c: M['c']) => MAJ(c.badge || c.etiquette);

// 51. Écran géant LED : points lumineux, texte qui défile en ambre
const Led: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#030303" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 560, overflow: 'hidden', borderRadius: 10, border: '10px solid #1a1a1a'}}>
    <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="contrast(1.3) saturate(1.3)" />
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(transparent 2px, #000 3px)', backgroundSize: '9px 9px'}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 850, padding: '24px 30px', background: '#090909', backgroundImage: 'radial-gradient(#1c1404 2px, transparent 3px)', backgroundSize: '10px 10px'}}>
    <Lignes c={c} f={f} a="#FF3B30" t={taille(c.lignes, 780, 100)} couleur="#FFB000" police={MONO} anim="gauche" maj style={{fontWeight: 700, textShadow: '0 0 14px #ffb00099', opacity: 0.8 + 0.2 * Math.abs(sin(f, 7))}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1180, overflow: 'hidden', whiteSpace: 'nowrap', fontFamily: MONO, fontWeight: 700, fontSize: 40, color: '#FF3B30'}}>
    <div style={{transform: `translateX(${-(f * 5) % 900}px)`}}>{`${etiq(c)}  ●  `.repeat(10)}</div></div></>);

// 52. Pellicule : la photo défile dans une bande de film
const Pellicule: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#0d0d0d" />
  <div style={{position: 'absolute', left: 110, width: 700, top: -200, height: 2400, background: '#151515', transform: `translateY(${(f * 3) % 300}px)`}}>
    {[0, 1].map((j) => <div key={j} style={{position: 'absolute', top: 0, bottom: 0, [j ? 'right' : 'left']: 14, width: 40, backgroundImage: 'linear-gradient(#eee 0 0)', backgroundSize: '40px 30px', WebkitMaskImage: 'repeating-linear-gradient(transparent 0 20px, #000 20px 50px)', maskImage: 'repeating-linear-gradient(transparent 0 20px, #000 20px 50px)'}} />)}
  </div>
  <div style={{position: 'absolute', left: 180, width: 560, top: 290, height: 560, border: '6px solid #eee', transform: `scale(${0.85 + 0.15 * rs(f, 0)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="sepia(.25) contrast(1.1)" /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 900, padding: 26, background: 'rgba(0,0,0,.75)'}}>
    <div style={{fontFamily: MONO, fontSize: 32, color: a, marginBottom: 10}}>{`SCÈNE ${1 + (Math.floor(f / 30) % 9)} · PRISE 1`}</div>
    <Lignes c={c} f={f} a={a} t={taille(c.lignes, 780, 92)} d={10} /></div></>);

// 53. Une de journal : titre de presse, photo, colonnes
const Journal: React.FC<M> = ({f, c, a, K}) => (<>
  <Fond bg="#F3EFE6" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, borderBottom: '6px solid #111', paddingBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', opacity: pr(f, 0, 10)}}>
    <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 70, color: '#111'}}>Le Coup d'Envoi</div>
    <div style={{fontFamily: B, fontSize: 26, color: '#444'}}>{c.date ?? ''}</div></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 380}}>
    <Lignes c={c} f={f} a={K.rouge} t={taille(c.lignes, 840, 96, 0.52)} couleur="#111" police={SERIF} maj={false} anim="zoom" style={{fontWeight: 800}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 740, height: 360, border: '2px solid #111'}}><Ph c={c} f={f} a={a} style={{inset: 6}} filtre="grayscale(1) contrast(1.15)" /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1120, columns: 2, columnGap: 30, fontFamily: SERIF, fontSize: 30, lineHeight: 1.25, color: '#222', opacity: pr(f, 20, 34)}}>{c.detail ?? ''}</div></>);

// 54. Story à barres : barres de progression en haut, photo plein écran
const Story: React.FC<M> = ({f, c, a}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="brightness(.65)" />
  <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.5), transparent 30%, transparent 50%, rgba(0,0,0,.85))'}} />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, display: 'flex', gap: 10}}>{[0, 1, 2].map((i) => <div key={i} style={{flex: 1, height: 10, borderRadius: 10, background: 'rgba(255,255,255,.35)', overflow: 'hidden'}}><div style={{height: '100%', width: `${Math.min(100, Math.max(0, (f / 2 - i * 50) * 2))}%`, background: '#fff'}} /></div>)}</div>
  <div style={{position: 'absolute', left: 70, top: 290, display: 'flex', alignItems: 'center', gap: 18}}>
    <div style={{width: 80, height: 80, borderRadius: 80, border: `5px solid ${a}`, background: '#111'}} /><div style={{fontFamily: S, fontWeight: 800, fontSize: 40, color: '#fff'}}>{etiq(c)}</div></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 820}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 100)} d={8} />
    <Detail c={c} f={f} couleur="#fff" style={{marginTop: 20}} t={38} /></div></>);

// 55. Bulles de messages : la conversation s'écrit
const Messages: React.FC<M> = ({f, c, a}) => { const bulles = [etiq(c), ...c.lignes.length > 2 ? [c.lignes.slice(0, -1).join(' '), c.lignes.at(-1)!] : c.lignes];
  return (<><Fond bg="#0B141A" />
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(#ffffff0a 2px, transparent 3px)', backgroundSize: '40px 40px', backgroundPosition: `0 ${-f}px`}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 110, background: '#1F2C34', borderRadius: 20, display: 'flex', alignItems: 'center', gap: 20, padding: '0 20px'}}>
      <div style={{width: 76, height: 76, borderRadius: 76, overflow: 'hidden', position: 'relative'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
      <div><div style={{fontFamily: B, fontWeight: 600, fontSize: 36, color: '#fff'}}>Groupe Foot</div><div style={{fontFamily: B, fontSize: 26, color: a}}>{f % 60 < 40 ? 'en train d\'écrire…' : 'en ligne'}</div></div></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 400, height: 380, borderRadius: 24, overflow: 'hidden', transform: `scale(${rs(f, 4)})`, transformOrigin: 'left top'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    {bulles.map((t, i) => { const k = rs(f, 14 + i * 14, 180); const moi = i % 2 === 1;
      return <div key={i} style={{position: 'absolute', top: 820 + i * 140, [moi ? 'right' : 'left']: moi ? 170 : 70, maxWidth: 760, padding: '20px 28px', borderRadius: 26, background: moi ? '#005C4B' : '#1F2C34', fontFamily: B, fontWeight: 600, fontSize: Math.min(50, Math.floor(1400 / Math.max(10, t.length))), color: i === bulles.length - 1 ? a : '#fff', transform: `scale(${k})`, transformOrigin: moi ? 'right center' : 'left center'}}>{t}</div>; })}</>); };

// 56. Pixel 8 bits : décor de jeu vidéo rétro, pixels qui tombent
const Pixel: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#2B1B54" />
  {Array.from({length: 30}, (_, i) => <div key={i} style={{position: 'absolute', left: Math.floor(alea(i) * 27) * 40, top: ((alea(i + 7) * 1920 + f * (4 + (i % 3) * 3)) % 1920), width: 20, height: 20, background: ['#FFDE59', '#7EF9FF', '#FF5DA2'][i % 3]}} />)}
  <div style={{position: 'absolute', left: 190, top: 270, width: 600, height: 600, border: '16px solid #FFDE59', imageRendering: 'pixelated', boxShadow: '16px 16px 0 #000'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="contrast(1.4) saturate(1.5)" />
    <AbsoluteFill style={{backgroundImage: 'linear-gradient(#0003 2px, transparent 2px), linear-gradient(90deg, #0003 2px, transparent 2px)', backgroundSize: '16px 16px'}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 920, textAlign: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 40, color: '#7EF9FF', opacity: f % 30 < 20 ? 1 : 0.2}}>{`PLAYER 1 · ${etiq(c)}`}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 990}}><Lignes c={c} f={f} a="#FFDE59" t={taille(c.lignes, 840, 80, 0.62)} police={MONO} align="center" d={10} style={{fontWeight: 700, textShadow: '6px 6px 0 #000'}} /></div></>);

// 57. Terminal : le texte se tape au clavier, curseur clignotant
const Terminal: React.FC<M> = ({f, c, a}) => { const vert = '#33FF66'; const tout = c.lignes.join(' '); const n = Math.floor(pr(f, 14, 70) * tout.length);
  return (<><Fond bg="#000" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 440, border: `3px solid ${vert}`}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) sepia(1) hue-rotate(70deg) saturate(3) brightness(.8)" />
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, #0007 0 3px, transparent 3px 6px)'}} /></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 730, fontFamily: MONO, fontWeight: 700, color: vert, textShadow: `0 0 10px ${vert}88`}}>
      <div style={{fontSize: 36, opacity: 0.8}}>{`> ouvrir ${etiq(c).toLowerCase()}.txt`}</div>
      <div style={{fontSize: taille([tout.slice(0, 18)], 840, 76, 0.6), lineHeight: 1.15, marginTop: 16}}>{MAJ(tout.slice(0, n))}<span style={{opacity: f % 20 < 10 ? 1 : 0}}>█</span></div></div></>); };

// 58. Vinyle : disque qui tourne, la photo au centre
const Vinyle: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 30%, #3a2a1c, #120c07 80%)" />
  <div style={{position: 'absolute', left: 140, top: 250, width: 700, height: 700, borderRadius: 700, background: 'repeating-radial-gradient(#111 0 3px, #1d1d1d 3px 6px)', transform: `rotate(${f * 3}deg) translateX(${(1 - rs(f, 0, 80)) * 600}px)`, boxShadow: '0 30px 60px #000'}}>
    <div style={{position: 'absolute', left: 190, top: 190, width: 320, height: 320, borderRadius: 320, overflow: 'hidden', border: `10px solid ${a}`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{position: 'absolute', inset: 0, borderRadius: 700, background: 'linear-gradient(120deg, transparent 40%, #ffffff22 50%, transparent 60%)'}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1000}}><Badge c={c} f={f} a={a} /><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 92)} d={12} /></div></>);

// 59. Origami : panneaux de papier qui se déplient
const Origami: React.FC<M> = ({f, c, a}) => { const k = rs(f, 0, 70); const brique = '#993C1D';
  return (<><Fond bg="#F6C8B8" />
    {[0, 1, 2, 3].map((i) => <div key={i} style={{position: 'absolute', left: 70 + (i % 2) * 420, top: 260 + Math.floor(i / 2) * 330, width: 420, height: 330, overflow: 'hidden', transform: `perspective(1200px) rotate${i % 2 ? 'Y' : 'X'}(${(1 - k) * (i % 2 ? -90 : 90)}deg)`, transformOrigin: i % 2 ? 'left center' : 'center top', filter: `brightness(${1 - 0.08 * i})`}}>
      <div style={{position: 'absolute', left: -(i % 2) * 420, top: -Math.floor(i / 2) * 330, width: 840, height: 660}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div></div>)}
    <div style={{position: 'absolute', left: 70, width: 840, top: 260, height: 660, background: `linear-gradient(90deg, transparent 49.8%, #0003 50%, transparent 50.2%), linear-gradient(0deg, transparent 49.8%, #0003 50%, transparent 50.2%)`}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 960}}><Lignes c={c} f={f} a={brique} t={taille(c.lignes, 840, 96)} couleur="#4A1B0C" d={16} />
      <Detail c={c} f={f} couleur="#712B13" style={{marginTop: 14}} t={36} /></div></>); };

// 60. Tableau noir de vestiaire : craie, effaceur
const TableauNoir: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 40%, #2c3f36, #17221d 85%)" />
  <AbsoluteFill style={{border: '30px solid #6b4a2b', boxSizing: 'border-box'}} />
  <div style={{position: 'absolute', left: 110, top: 280, width: 380, height: 460, background: '#fff', padding: 10, transform: `rotate(${-5 + sin(f, 120) * 1.5}deg) scale(${rs(f, 4)})`}}><Ph c={c} f={f} a={a} style={{inset: 10}} />
    <div style={{position: 'absolute', top: -14, left: 150, width: 80, height: 30, background: '#f3e8a0cc'}} /></div>
  <svg width="1080" height="1920" style={{position: 'absolute'}}><path d="M560 360 Q 760 300 820 520" fill="none" stroke="#f2f2f2" strokeWidth="8" strokeDasharray="500" strokeDashoffset={500 * (1 - pr(f, 10, 40))} strokeLinecap="round" />
    <text x="560" y="640" fontFamily={S} fontWeight="800" fontStyle="italic" fontSize="70" fill="#f2f2f2" opacity={pr(f, 30, 40)}>{etiq(c)}</text></svg>
  <div style={{position: 'absolute', left: 110, right: 190, top: 820}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 780, 96, 0.46)} couleur="#F2F2F2" police={S} d={20} style={{fontStyle: 'italic', fontWeight: 800, textShadow: '0 0 3px #fff8'}} /></div></>);

// 61. Plan du métro : lignes colorées, stations qui s'allument
const Metro: React.FC<M> = ({f, c, a}) => { const L = ['#E2231A', '#0072BC', '#00A651']; const pts = [[120, 300], [120, 640], [480, 640], [800, 640], [800, 1000]];
  return (<><Fond bg="#FFFFFF" />
    <svg width="1080" height="1920" style={{position: 'absolute'}}>
      <path d="M120 300 L120 640 L800 640 L800 1000" fill="none" stroke={L[0]} strokeWidth="26" strokeLinejoin="round" strokeDasharray="1600" strokeDashoffset={1600 * (1 - pr(f, 0, 50))} />
      <path d="M480 280 L480 1240" fill="none" stroke={L[1]} strokeWidth="26" strokeDasharray="960" strokeDashoffset={960 * (1 - pr(f, 10, 50))} />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={pr(f, 10 + i * 8, 16 + i * 8) * 26} fill="#fff" stroke="#111" strokeWidth="8" />)}</svg>
    <div style={{position: 'absolute', left: 520, top: 260, width: 340, height: 340, borderRadius: 340, overflow: 'hidden', border: `10px solid ${L[1]}`, transform: `scale(${rs(f, 12)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{position: 'absolute', left: 170, top: 330, fontFamily: B, fontWeight: 700, fontSize: 40, color: '#111'}}>{etiq(c)}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1060, background: '#fff'}}><Lignes c={c} f={f} a={L[0]} t={taille(c.lignes, 840, 80, 0.55)} couleur="#111" police={B} maj={false} d={30} style={{fontWeight: 700}} /></div></>); };

// 62. Boussole : rose des vents, aiguille qui cherche le nord
const Boussole: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 35%, #12405a, #061722 80%)" />
  <div style={{position: 'absolute', left: 140, top: 250, width: 700, height: 700, borderRadius: 700, border: '6px solid #9FE1CB', transform: `rotate(${(1 - rs(f, 0, 50)) * -180}deg)`}}>
    {Array.from({length: 36}, (_, i) => <div key={i} style={{position: 'absolute', left: 347, top: 0, width: 4, height: i % 9 ? 20 : 50, background: '#9FE1CB', transformOrigin: '2px 350px', transform: `rotate(${i * 10}deg)`}} />)}
    <div style={{position: 'absolute', left: 140, top: 140, width: 420, height: 420, borderRadius: 420, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{position: 'absolute', left: 335, top: 40, width: 30, height: 620, background: `linear-gradient(${a} 50%, #fff 50%)`, clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)', transform: `rotate(${sin(f, 90) * 12}deg)`, opacity: 0.85}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1000}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 92)} align="center" d={16} /></div></>);

// 63. Horloge de stade : cadran rétro, la trotteuse tourne
const Horloge: React.FC<M> = ({f, c, a, K}) => (<>
  <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="brightness(.4) blur(2px)" />
  <div style={{position: 'absolute', left: 190, top: 250, width: 600, height: 600, borderRadius: 600, background: '#F7F4EC', border: '22px solid #222', boxShadow: '0 30px 60px #000', transform: `scale(${rs(f, 0)})`}}>
    {Array.from({length: 12}, (_, i) => <div key={i} style={{position: 'absolute', left: 271, top: 10, width: 14, height: 50, background: '#222', transformOrigin: '7px 268px', transform: `rotate(${i * 30}deg)`}} />)}
    <div style={{position: 'absolute', left: 120, top: 120, width: 316, height: 316, borderRadius: 316, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{position: 'absolute', left: 275, top: 40, width: 6, height: 238, background: K.rouge, transformOrigin: '3px 238px', transform: `rotate(${f * 6}deg)`}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 920}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 100)} align="center" d={12} />
    <Detail c={c} f={f} couleur="#fff" style={{textAlign: 'center', marginTop: 16}} t={36} /></div></>);

// 64. Diagonale deux couleurs : écran coupé, la photo glisse dans la moitié haute
const Diagonale: React.FC<M> = ({f, c, a}) => { const k = pr(f, 0, 20);
  return (<><Fond bg="#0A0D0B" />
    <div style={{position: 'absolute', inset: 0, clipPath: `polygon(0 0, 100% 0, 100% ${30 * k}%, 0 ${70 * k}%)`}}><Ph c={c} f={f} a={a} style={{inset: 0}} pos="50% 15%" /></div>
    <div style={{position: 'absolute', inset: 0, background: a, clipPath: `polygon(0 ${70 * k}%, 100% ${30 * k}%, 100% ${32 * k}%, 0 ${72 * k}%)`}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 1000, transform: 'rotate(-6deg)'}}><Badge c={c} f={f} a={a} fond /><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 104)} d={12} anim="gauche" /></div></>); };

// 65. Brutaliste : gros blocs bruts, texte énorme
const Brutaliste: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#D9D9D9" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 520, border: '10px solid #000'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.4)" /></div>
  <div style={{position: 'absolute', left: 70, top: 730, background: '#FF4800', padding: '8px 20px', fontFamily: MONO, fontWeight: 700, fontSize: 40, color: '#000', transform: `translateX(${(1 - rs(f, 6)) * -600}px)`}}>{etiq(c)}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 830, background: '#000', padding: '20px 26px', transform: `translateX(${(1 - rs(f, 10)) * 900}px)`}}>
    <Lignes c={c} f={f} a="#FF4800" t={taille(c.lignes, 780, 110)} d={14} /></div></>);

// 66. Bauhaus : cercle, carré et triangle qui tournent autour de la photo
const Bauhaus: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#F2EAD8" />
  <div style={{position: 'absolute', left: 60, top: 250, width: 420, height: 420, borderRadius: 420, background: '#E1251B', transform: `translateY(${sin(f, 120) * 20}px)`}} />
  <div style={{position: 'absolute', left: 560, top: 640, width: 320, height: 320, background: '#1F4E9C', transform: `rotate(${f * 0.6}deg)`}} />
  <div style={{position: 'absolute', left: 520, top: 260, width: 0, height: 0, borderLeft: '150px solid transparent', borderRight: '150px solid transparent', borderBottom: '260px solid #F2B90F', transform: `rotate(${sin(f, 160) * 10}deg)`}} />
  <div style={{position: 'absolute', left: 220, top: 400, width: 460, height: 460, overflow: 'hidden', borderRadius: '0 230px 230px 230px', transform: `scale(${rs(f, 4)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 960}}><Lignes c={c} f={f} a="#E1251B" t={taille(c.lignes, 840, 96)} couleur="#111" d={14} /></div></>);

// 67. Art déco : éventails dorés, arche, lettres espacées
const ArtDeco: React.FC<M> = ({f, c, a}) => { const or = '#D4AF37';
  return (<><Fond bg="#0D1B2A" />
    <svg width="1080" height="1920" style={{position: 'absolute'}}>{Array.from({length: 9}, (_, i) => <line key={i} x1="490" y1="900" x2={490 + Math.cos(Math.PI + (i * Math.PI) / 8) * 520} y2={900 + Math.sin(Math.PI + (i * Math.PI) / 8) * 520} stroke={or} strokeWidth="3" opacity={pr(f, i * 3, i * 3 + 10) * 0.6} />)}</svg>
    <div style={{position: 'absolute', left: 240, top: 300, width: 500, height: 600, borderRadius: '250px 250px 0 0', border: `8px solid ${or}`, overflow: 'hidden', opacity: pr(f, 6, 20)}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="sepia(.35) contrast(1.1)" /></div>
    <div style={{position: 'absolute', left: 0, right: 80, top: 940, textAlign: 'center', fontFamily: S, fontWeight: 600, fontSize: 34, letterSpacing: 18, color: or}}>{etiq(c)}</div>
    <div style={{position: 'absolute', left: 90, right: 170, top: 1000}}><Lignes c={c} f={f} a="#fff" t={taille(c.lignes, 820, 84)} couleur={or} police={SERIF} align="center" d={18} style={{letterSpacing: 4}} /></div></>); };

// 68. Azulejos : carreaux bleus qui se posent, cartouche blanc
const Azulejos: React.FC<M> = ({f, c, a}) => { const bleu = '#1C4FA1';
  return (<><Fond bg="#FFFFFF" />
    {Array.from({length: 48}, (_, i) => <div key={i} style={{position: 'absolute', left: (i % 6) * 180, top: Math.floor(i / 6) * 240, width: 180, height: 240, opacity: pr(f, i * 0.6, i * 0.6 + 8) * 0.55, background: `radial-gradient(circle, transparent 30%, ${bleu} 31% 36%, transparent 37%), conic-gradient(${bleu} 0 25%, transparent 0 50%, ${bleu} 0 75%, transparent 0)`, backgroundSize: '90px 120px', transform: `rotate(${(i % 4) * 90}deg)`}} />)}
    <div style={{position: 'absolute', left: 140, top: 270, width: 700, height: 560, border: `14px solid ${bleu}`, background: '#fff', padding: 14, transform: `scale(${rs(f, 10)})`}}><Ph c={c} f={f} a={a} style={{inset: 14}} /></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 880, background: '#fff', border: `6px solid ${bleu}`, padding: '22px 26px'}}><Lignes c={c} f={f} a="#C8102E" t={taille(c.lignes, 760, 88)} couleur={bleu} d={18} /></div></>); };

// 69. Glitch VHS : décalages de couleur, lignes, compteur
const Glitch: React.FC<M> = ({f, c, a}) => { const g = f % 45 < 4 ? 1 : 0;
  return (<><Fond bg="#0A0A0A" />
    {[['#FF0050', -8], ['#00E5FF', 8], ['', 0]].map(([col, dx], i) => <div key={i} style={{position: 'absolute', left: 70 + (dx as number) * (1 + g * 3), right: 170 - (dx as number) * (1 + g * 3), top: 250, height: 640, mixBlendMode: i < 2 ? 'screen' : 'normal', opacity: i < 2 ? 0.6 : 1}}>
      <Ph c={c} f={f} a={a} style={{inset: 0}} filtre={col ? `grayscale(1) sepia(1) hue-rotate(${i ? 150 : -40}deg) saturate(6)` : 'contrast(1.2)'} /></div>)}
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, #0006 0 2px, transparent 2px 5px)'}} />
    <div style={{position: 'absolute', left: 70, top: 260, fontFamily: MONO, fontWeight: 700, fontSize: 40, color: '#fff'}}>{`▶ PLAY  ${String(Math.floor(f / 30)).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 940, transform: `translateX(${g * 14}px)`}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 104)} d={8} style={{textShadow: '5px 0 #FF0050, -5px 0 #00E5FF'}} /></div></>); };

// 70. Cassette : étiquette manuscrite, bobines qui tournent
const Cassette: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 30%, #f1eadb, #c9bfa8 85%)" />
  <div style={{position: 'absolute', left: 90, top: 280, width: 800, height: 520, background: '#2B2B2B', borderRadius: 30, padding: 30, transform: `rotate(${-3 + 3 * rs(f, 0)}deg)`, boxShadow: '0 30px 50px #0006'}}>
    <div style={{position: 'relative', height: 300, background: '#FFE14D', borderRadius: 10, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 20, top: 16, fontFamily: S, fontWeight: 800, fontStyle: 'italic', fontSize: 44, color: '#412402'}}>{etiq(c)}</div>
      <div style={{position: 'absolute', left: 150, right: 150, top: 90, bottom: 20, borderRadius: 60, overflow: 'hidden', background: '#111'}}><Ph c={c} f={f} a={a} style={{inset: 0}} />
        {[0, 1].map((j) => <div key={j} style={{position: 'absolute', top: 40, [j ? 'right' : 'left']: 30, width: 110, height: 110, borderRadius: 110, border: '14px dashed #eee', transform: `rotate(${f * 4}deg)`}} />)}</div></div>
    <div style={{height: 120, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 40}}>{[0, 1, 2, 3].map((i) => <div key={i} style={{width: 30, height: 30, borderRadius: 30, background: '#555'}} />)}</div></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 870}}><Lignes c={c} f={f} a="#B4462A" t={taille(c.lignes, 840, 96)} couleur="#2B2B2B" d={16} /></div></>);

// 71. Affiche de festival : couleurs franches, gros titre centré
const Festival: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#FF5E3A" />
  <AbsoluteFill style={{background: `repeating-conic-gradient(from ${f * 0.5}deg at 50% 40%, #ff7a5c 0 10deg, transparent 10deg 20deg)`}} />
  <div style={{position: 'absolute', left: 240, top: 280, width: 500, height: 500, borderRadius: 500, overflow: 'hidden', border: '12px solid #1A0B3D', transform: `scale(${rs(f, 0, 100)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  <div style={{position: 'absolute', left: 0, right: 100, top: 820, textAlign: 'center', fontFamily: S, fontWeight: 800, fontSize: 42, letterSpacing: 10, color: '#1A0B3D'}}>{etiq(c)}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 880}}><Lignes c={c} f={f} a="#1A0B3D" t={taille(c.lignes, 840, 110)} align="center" d={10} anim="zoom" /></div></>);

// 72. Passeport tamponné : page de passeport, tampon qui s'abat
const Passeport: React.FC<M> = ({f, c, a, K}) => { const k = rs(f, 26, 260);
  return (<><Fond bg="#163A2F" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 270, height: 760, background: '#F5EFE0', borderRadius: 16, padding: 36, backgroundImage: 'repeating-linear-gradient(45deg, #e8dfc8 0 2px, transparent 2px 14px)'}}>
      <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 30, color: '#163A2F', letterSpacing: 6}}>PASSEPORT · FOOTBALL</div>
      <div style={{position: 'absolute', left: 36, top: 100, width: 300, height: 380, border: '4px solid #163A2F'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
      <div style={{position: 'absolute', left: 370, right: 30, top: 110}}><Lignes c={c} f={f} a={K.rouge} t={taille(c.lignes, 420, 64, 0.58)} couleur="#163A2F" police={MONO} d={10} style={{fontWeight: 700}} /></div>
      <div style={{position: 'absolute', right: 60, bottom: 60, border: `8px solid ${K.rouge}`, borderRadius: 20, padding: '10px 24px', fontFamily: S, fontWeight: 800, fontSize: 60, color: K.rouge, transform: `rotate(-14deg) scale(${2.4 - 1.4 * k})`, opacity: Math.min(1, k * 2) * 0.85}}>{etiq(c)}</div></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1070}}><Detail c={c} f={f} couleur="#E8F1EC" t={36} /></div></>); };

// 73. Carte météo : l'info comme un bulletin, symboles qui passent
const Meteo: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="linear-gradient(180deg, #0A3D62, #062538)" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 560, borderRadius: 24, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} />
    <AbsoluteFill style={{background: `radial-gradient(circle at ${30 + sin(f, 200) * 20}% 40%, #FFD32A55, transparent 40%), radial-gradient(circle at 70% ${50 + sin(f, 150) * 15}%, #3c9cff55, transparent 40%)`}} />
    {Array.from({length: 20}, (_, i) => <div key={i} style={{position: 'absolute', left: `${alea(i) * 100}%`, top: ((alea(i + 4) * 560 + f * 12) % 560), width: 4, height: 30, background: '#bfe3ff', transform: 'rotate(15deg)', opacity: 0.7}} />)}</div>
  <div style={{position: 'absolute', left: 70, top: 840, display: 'flex', gap: 16, alignItems: 'center'}}><div style={{fontFamily: S, fontWeight: 800, fontSize: 40, color: '#fff', letterSpacing: 6}}>PRÉVISIONS</div><div style={{fontFamily: S, fontWeight: 800, fontSize: 40, color: '#062538', background: '#FFD32A', padding: '0 16px'}}>{etiq(c)}</div></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 920}}><Lignes c={c} f={f} a="#FFD32A" t={taille(c.lignes, 840, 100)} d={14} /></div></>);

// 74. Barre de chargement : un pourcentage qui monte, la photo se révèle
const Chargement: React.FC<M> = ({f, c, a}) => { const k = pr(f, 6, 80); const n = chiffreDe(c);
  return (<><Fond bg="#0E0E12" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 600, overflow: 'hidden', clipPath: `inset(0 ${100 - k * 100}% 0 0)`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 600, border: '3px solid #ffffff33'}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 890, height: 44, border: '4px solid #fff', padding: 5}}><div style={{height: '100%', width: `${k * 100}%`, background: a}} /></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 950, display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontWeight: 700, fontSize: 40, color: a}}><span>{n ? `${etiq(c)} : ${n}` : etiq(c)}</span><span>{Math.round(k * 100)} %</span></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1020}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 76)} d={20} /></div></>); };

// 75. Sablier : le sable s'écoule à côté de la photo
const Sablier: React.FC<M> = ({f, c, a}) => { const sable = '#E8C27A'; const k = (f % 240) / 240;
  return (<><Fond bg="radial-gradient(circle at 50% 35%, #3d2c1e, #140e09 80%)" />
    <div style={{position: 'absolute', left: 90, top: 280, width: 300, height: 640}}>
      <div style={{position: 'absolute', inset: 0, border: `6px solid ${sable}`, clipPath: 'polygon(0 0, 100% 0, 55% 50%, 100% 100%, 0 100%, 45% 50%)', background: '#ffffff10'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 320 * k, height: 320 * (1 - k), background: sable, clipPath: 'polygon(0 0, 100% 0, 55% 100%, 45% 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 320 * k, background: sable, clipPath: 'polygon(45% 0, 55% 0, 100% 100%, 0 100%)'}} />
      <div style={{position: 'absolute', left: 146, top: 320, width: 8, height: 320, background: sable, opacity: 0.8}} /></div>
    <div style={{position: 'absolute', left: 430, top: 280, width: 450, height: 640, borderRadius: 30, overflow: 'hidden', transform: `translateX(${(1 - rs(f, 4)) * 500}px)`}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="sepia(.2)" /></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 970}}><Badge c={c} f={f} a={sable} /><Lignes c={c} f={f} a={sable} t={taille(c.lignes, 840, 88)} d={14} /></div></>); };

// 76. Écharpe tricotée : rayures de laine, texte en mailles
const Echarpe: React.FC<M> = ({f, c, a}) => { const maille = `repeating-linear-gradient(90deg, ${a} 0 18px, #fff 18px 36px)`;
  return (<><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="brightness(.45)" />
    <div style={{position: 'absolute', left: -60, right: -60, top: 820, transform: `rotate(-5deg) translateX(${sin(f, 140) * 30}px)`, boxShadow: '0 20px 40px #000a'}}>
      <div style={{height: 50, background: maille}} />
      <div style={{background: '#111', padding: '22px 130px 22px 130px', backgroundImage: 'repeating-linear-gradient(45deg, #ffffff08 0 4px, transparent 4px 8px)'}}>
        <Lignes c={c} f={f} a={a} t={taille(c.lignes, 820, 96)} align="center" d={10} anim="gauche" /></div>
      <div style={{height: 50, background: maille}} /></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 300}}><Badge c={c} f={f} a={a} fond /></div>
    <div style={{position: 'absolute', left: 300, top: 420, width: 380, height: 380, borderRadius: 380, overflow: 'hidden', border: `10px solid ${a}`, transform: `scale(${rs(f, 4)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div></>); };

// 77. Drapeau qui flotte : la photo imprimée sur un drapeau qui ondule
const Drapeau: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="linear-gradient(180deg, #87B5E0, #CFE3F3)" />
  <div style={{position: 'absolute', left: 90, top: 250, width: 14, height: 1000, background: '#5a5a5a', borderRadius: 7}} />
  <div style={{position: 'absolute', left: 104, top: 270, width: 780, height: 520, display: 'flex'}}>{Array.from({length: 26}, (_, i) => <div key={i} style={{width: 30, height: '100%', overflow: 'hidden', position: 'relative', transform: `translateY(${sin(f, 50, -i * 4) * 18 * (i / 26)}px)`, filter: `brightness(${1 + sin(f, 50, -i * 4 + 12) * 0.12})`}}>
    <div style={{position: 'absolute', left: -i * 30, top: 0, width: 780, height: 520}}><Ph c={c} f={0} a={a} style={{inset: 0}} /></div></div>)}</div>
  <div style={{position: 'absolute', left: 140, right: 170, top: 860}}><Badge c={c} f={f} a="#042C53" /><Lignes c={c} f={f} a="#C8102E" t={taille(c.lignes, 770, 96)} couleur="#042C53" d={14} /></div></>);

// 78. Tifo de tribune : mosaïque de cartons qui se retournent pour former la photo
const Tifo: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#0A0A0A" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 700, display: 'grid', gridTemplateColumns: 'repeat(14, 1fr)', gridTemplateRows: 'repeat(12, 1fr)'}}>
    {Array.from({length: 168}, (_, i) => { const x = i % 14, y = Math.floor(i / 14); const k = pr(f, (x + y) * 1.2, (x + y) * 1.2 + 8);
      return <div key={i} style={{position: 'relative', overflow: 'hidden', transform: `rotateX(${(1 - k) * 90}deg)`, background: (x + y) % 2 ? a : '#111'}}>
        <div style={{position: 'absolute', left: -x * 60, top: -y * 58.3, width: 840, height: 700}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div></div>; })}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 990}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 100)} align="center" d={26} /></div></>);

// 79. Ballon en orbite : la photo comme une planète, anneau et satellite
const Orbite: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="radial-gradient(circle at 50% 35%, #12123a, #04040f 75%)" />
  {Array.from({length: 50}, (_, i) => <div key={i} style={{position: 'absolute', left: alea(i) * 1080, top: alea(i + 9) * 1300, width: 3, height: 3, borderRadius: 3, background: '#fff', opacity: 0.3 + 0.7 * Math.abs(sin(f, 40 + i, i * 5))}} />)}
  <div style={{position: 'absolute', left: 240, top: 330, width: 500, height: 500, borderRadius: 500, overflow: 'hidden', boxShadow: `0 0 80px ${a}55`, transform: `scale(${rs(f, 0, 80)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} />
    <AbsoluteFill style={{background: 'radial-gradient(circle at 30% 30%, transparent 50%, #000a 80%)'}} /></div>
  <div style={{position: 'absolute', left: 90, top: 520, width: 800, height: 140, borderRadius: '50%', border: `5px solid ${a}`, transform: 'rotate(-14deg)', opacity: 0.8}} />
  <div style={{position: 'absolute', left: 490 + Math.cos(f / 25) * 400 - 25, top: 590 + Math.sin(f / 25) * 70 - 25, width: 50, height: 50, borderRadius: 50, background: '#fff', transform: 'rotate(-14deg)'}} />
  <div style={{position: 'absolute', left: 70, right: 170, top: 960}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 96)} align="center" d={14} /></div></>);

// 80. Constellation : étoiles reliées qui dessinent le cadre de la photo
const Constellation: React.FC<M> = ({f, c, a}) => { const pts = [[200, 300], [780, 280], [860, 640], [700, 900], [260, 880], [120, 560]];
  return (<><Fond bg="#070B1F" />
    {Array.from({length: 80}, (_, i) => <div key={i} style={{position: 'absolute', left: alea(i) * 1080, top: alea(i + 2) * 1920, width: 2, height: 2, background: '#fff', opacity: 0.2 + 0.5 * Math.abs(sin(f, 50, i * 3))}} />)}
    <div style={{position: 'absolute', left: 230, top: 380, width: 520, height: 440, overflow: 'hidden', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', borderRadius: 20, opacity: pr(f, 20, 40)}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="saturate(.8) brightness(.9)" /></div>
    <svg width="1080" height="1920" style={{position: 'absolute'}}>
      <polygon points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#9FB8FF" strokeWidth="3" strokeDasharray="3000" strokeDashoffset={3000 * (1 - pr(f, 0, 40))} />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={8 + Math.abs(sin(f, 30, i * 10)) * 6} fill="#fff" />)}</svg>
    <div style={{position: 'absolute', left: 70, right: 170, top: 970}}><Lignes c={c} f={f} a="#9FB8FF" t={taille(c.lignes, 840, 84)} police={SERIF} align="center" maj={false} d={20} style={{fontWeight: 800, fontStyle: 'italic'}} /></div></>); };

// 81. Plan technique : quadrillage, cotes qui se tracent
const Plan: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#0B4F8A" />
  <AbsoluteFill style={{backgroundImage: 'linear-gradient(#ffffff1f 2px, transparent 2px), linear-gradient(90deg, #ffffff1f 2px, transparent 2px)', backgroundSize: '40px 40px', backgroundPosition: `${f}px ${f}px`}} />
  <div style={{position: 'absolute', left: 130, right: 230, top: 300, height: 540, border: '3px solid #fff'}}><Ph c={c} f={f} a={a} style={{inset: 10}} filtre="grayscale(1) contrast(1.2) brightness(1.1)" />
    <AbsoluteFill style={{background: '#0B4F8A', mixBlendMode: 'multiply'}} /></div>
  <svg width="1080" height="1920" style={{position: 'absolute'}}>
    <line x1="130" y1="270" x2={130 + 720 * pr(f, 10, 40)} y2="270" stroke="#fff" strokeWidth="3" /><text x="440" y="258" fill="#fff" fontFamily={MONO} fontSize="28" opacity={pr(f, 30, 40)}>{etiq(c)}</text>
    <line x1="100" y1="300" x2="100" y2={300 + 540 * pr(f, 16, 46)} stroke="#fff" strokeWidth="3" /></svg>
  <div style={{position: 'absolute', left: 70, right: 170, top: 900, border: '3px solid #fff', padding: 24}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 780, 80, 0.6)} police={MONO} d={20} style={{fontWeight: 700}} /></div></>);

// 82. Lignes de niveau : carte topographique qui ondule
const Niveaux: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#F4F0E6" />
  <AbsoluteFill style={{background: `repeating-radial-gradient(circle at ${30 + sin(f, 300) * 10}% ${40 + sin(f, 240) * 8}%, transparent 0 26px, #8C6D4677 26px 29px)`}} />
  <div style={{position: 'absolute', left: 300, top: 260, width: 560, height: 680, borderRadius: '50% 40% 45% 55% / 45% 50% 50% 55%', overflow: 'hidden', border: '8px solid #412402', transform: `scale(${rs(f, 4)}) rotate(${sin(f, 200) * 2}deg)`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  <div style={{position: 'absolute', left: 70, top: 300, fontFamily: MONO, fontWeight: 700, fontSize: 34, color: '#412402', writingMode: 'vertical-rl', transform: 'rotate(180deg)'}}>{`ALT. ${1000 + Math.floor(f * 3)} M · ${etiq(c)}`}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 990}}><Lignes c={c} f={f} a="#B4462A" t={taille(c.lignes, 840, 92)} couleur="#412402" d={14} /></div></>);

// 83. Aquarelle : taches de couleur qui se diffusent, titre à l'encre
const Aquarelle: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#FBF7F0" />
  {[['#9FD3E6', 160, 300], ['#F6B3C2', 560, 520], ['#C3E6A0', 260, 820]].map(([col, x, y], i) => <div key={i} style={{position: 'absolute', left: x as number, top: y as number, width: 460, height: 380, borderRadius: '40% 60% 55% 45% / 50% 45% 55% 50%', background: col as string, opacity: 0.55, filter: 'blur(14px)', transform: `scale(${0.6 + 0.4 * pr(f, i * 8, i * 8 + 40)}) rotate(${sin(f, 300, i * 50) * 10}deg)`}} />)}
  <div style={{position: 'absolute', left: 170, top: 300, width: 640, height: 560, borderRadius: '45% 55% 50% 50% / 50% 50% 50% 50%', overflow: 'hidden', WebkitMaskImage: 'radial-gradient(circle, #000 60%, transparent 72%)', maskImage: 'radial-gradient(circle, #000 60%, transparent 72%)'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="saturate(.85) contrast(.95)" /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 920}}><Lignes c={c} f={f} a="#993556" t={taille(c.lignes, 840, 88, 0.5)} couleur="#0C447C" police={SERIF} align="center" maj={false} d={16} style={{fontWeight: 800, fontStyle: 'italic'}} /></div></>);

// 84. Étiquette kraft : papier kraft, ficelle, étiquette qui se balance
const Kraft: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#C49A6C" />
  <AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(12deg, #00000008 0 3px, transparent 3px 9px)'}} />
  <div style={{position: 'absolute', left: 120, top: 260, width: 520, height: 620, background: '#fff', padding: 16, transform: `rotate(${-4 + sin(f, 160) * 1.2}deg)`, boxShadow: '0 20px 30px #0004'}}><Ph c={c} f={f} a={a} style={{inset: 16}} filtre="sepia(.25)" /></div>
  <div style={{position: 'absolute', left: 560, top: 300, width: 6, height: 260, background: '#6b4a2b', transformOrigin: 'top', transform: `rotate(${sin(f, 60) * 6}deg)`}} />
  <div style={{position: 'absolute', left: 470, top: 540, width: 360, padding: '24px 20px', background: '#E5C9A0', borderRadius: '10px 10px 10px 10px', fontFamily: MONO, fontWeight: 700, fontSize: 44, color: '#3B2611', textAlign: 'center', transformOrigin: '90px -240px', transform: `rotate(${sin(f, 60) * 6}deg)`}}>{etiq(c)}</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 950}}><Lignes c={c} f={f} a="#7A1E0E" t={taille(c.lignes, 840, 92)} couleur="#2A1A0A" d={16} /></div></>);

// 85. Ticket de caisse : les infos s'impriment ligne à ligne
const Caisse: React.FC<M> = ({f, c, a}) => { const lignes = [etiq(c), ...c.lignes]; const h = pr(f, 0, 50);
  return (<><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="brightness(.35) blur(3px)" />
    <div style={{position: 'absolute', left: 180, width: 620, top: 250, height: 360, overflow: 'hidden', background: '#fff', border: '6px solid #fff'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.3)" /></div>
    <div style={{position: 'absolute', left: 180, width: 620, top: 610, height: (230 + c.lignes.length * 90) * h, overflow: 'hidden', background: '#fff', padding: '30px 34px', fontFamily: MONO, color: '#111', clipPath: 'polygon(0 0, 100% 0, 100% 98%, 95% 100%, 90% 98%, 85% 100%, 80% 98%, 75% 100%, 70% 98%, 65% 100%, 60% 98%, 55% 100%, 50% 98%, 45% 100%, 40% 98%, 35% 100%, 30% 98%, 25% 100%, 20% 98%, 15% 100%, 10% 98%, 5% 100%, 0 98%)'}}>
      {lignes.map((l, i) => <div key={i} style={{fontSize: i === 0 ? 36 : Math.min(i === c.surligne + 1 ? 66 : 56, Math.floor(1000 / Math.max(8, l.length))), fontWeight: 700, lineHeight: 1.2, marginBottom: 12, borderBottom: i === 0 ? '3px dashed #111' : 'none', paddingBottom: i === 0 ? 12 : 0}}>{MAJ(l)}</div>)}
      <div style={{fontSize: 30, marginTop: 20}}>{'*** MERCI ***'}</div></div></>); };

// 86. Code-barres : un scanner passe et révèle l'info
const CodeBarres: React.FC<M> = ({f, c, a, K}) => { const y = 260 + ((f * 8) % 600);
  return (<><Fond bg="#FFFFFF" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 600}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{position: 'absolute', left: 50, right: 150, top: y, height: 6, background: K.rouge, boxShadow: `0 0 20px ${K.rouge}`}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 880, height: 140, display: 'flex', gap: 4}}>{Array.from({length: 70}, (_, i) => <div key={i} style={{width: alea(i) > 0.6 ? 10 : 4, height: '100%', background: '#111', opacity: pr(f, i * 0.3, i * 0.3 + 4)}} />)}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1030, fontFamily: MONO, fontWeight: 700, fontSize: 30, color: '#111', letterSpacing: 8}}>{`${etiq(c)} · ${fort(c)}`}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1080}}><Lignes c={c} f={f} a={K.rouge} t={taille(c.lignes, 840, 56)} couleur="#111" d={20} /></div></>); };

// 87. Machine à écrire : le titre se tape lettre par lettre sur une feuille
const Machine: React.FC<M> = ({f, c, a}) => { const tout = c.lignes.join('\n'); const n = Math.floor(pr(f, 10, 60) * tout.length);
  return (<><Fond bg="#EFE9DC" />
    <div style={{position: 'absolute', left: 520, top: 260, width: 360, height: 460, background: '#fff', padding: 12, transform: `rotate(${4 + sin(f, 140)}deg)`, boxShadow: '0 10px 20px #0003'}}><Ph c={c} f={f} a={a} style={{inset: 12}} filtre="grayscale(.6) sepia(.3)" />
      <div style={{position: 'absolute', top: -10, left: 140, width: 26, height: 60, border: '6px solid #888', borderRadius: 14}} /></div>
    <div style={{position: 'absolute', left: 70, top: 280, fontFamily: MONO, fontSize: 30, color: '#555'}}>{etiq(c)}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 780, fontFamily: MONO, fontWeight: 700, fontSize: taille(c.lignes, 840, 76, 0.6), lineHeight: 1.2, color: '#222', whiteSpace: 'pre-wrap'}}>{tout.slice(0, n)}<span style={{opacity: f % 16 < 8 ? 1 : 0}}>|</span></div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 1150}}><Detail c={c} f={f} couleur="#555" police={MONO} t={30} d={60} /></div></>); };

// 88. Mur de post-it : les idées collées une à une
const PostIt: React.FC<M> = ({f, c, a}) => { const cols = ['#FFE14D', '#FF8FB1', '#8FE3FF', '#B6F07A']; const items = [etiq(c), ...c.lignes].slice(0, 4);
  return (<><Fond bg="#5B4636" />
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(#00000022 2px, transparent 3px)', backgroundSize: '16px 16px'}} />
    <div style={{position: 'absolute', left: 300, top: 260, width: 400, height: 480, background: '#fff', padding: 14, transform: `rotate(${2 + sin(f, 180)}deg) scale(${rs(f, 0)})`}}><Ph c={c} f={f} a={a} style={{inset: 14}} /></div>
    {items.map((t, i) => { const k = rs(f, 10 + i * 10, 200); return <div key={i} style={{position: 'absolute', left: [70, 520, 90, 540][i], top: [700, 760, 990, 1010][i], width: 360, height: 220, background: cols[i], padding: 22, fontFamily: S, fontWeight: 800, fontSize: Math.min(56, Math.floor(700 / Math.max(6, t.length))), lineHeight: 1.05, color: '#222', transform: `rotate(${[-6, 4, 3, -4][i]}deg) scale(${k})`, boxShadow: '0 10px 16px #0005'}}>{MAJ(t)}</div>; })}</>); };

// 89. Pochette d'album : carré coloré, typo en bas à gauche, disque qui sort
const Album: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#1B1B1B" />
  <div style={{position: 'absolute', left: 260 + 240 * rs(f, 14, 80), top: 300, width: 620, height: 620, borderRadius: 620, background: 'repeating-radial-gradient(#111 0 3px, #222 3px 6px)', transform: `rotate(${f * 2}deg)`}} />
  <div style={{position: 'absolute', left: 70, top: 300, width: 680, height: 680, background: '#E94F37', overflow: 'hidden', boxShadow: '20px 20px 40px #000a'}}>
    <Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.2)" /><AbsoluteFill style={{background: '#E94F37', mixBlendMode: 'multiply'}} />
    <div style={{position: 'absolute', left: 30, top: 24, fontFamily: S, fontWeight: 800, fontSize: 40, color: '#fff', letterSpacing: 6}}>{etiq(c)}</div></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1020}}><Lignes c={c} f={f} a="#E94F37" t={taille(c.lignes, 840, 96)} d={20} /></div></>);

// 90. Mot géant cinétique : un mot plein écran qui glisse, la photo dedans
const MotGeant: React.FC<M> = ({f, c, a}) => { const mot = MAJ((c.lignes[c.surligne] ?? c.lignes.at(-1) ?? '').split(' ').sort((x, y) => y.length - x.length)[0] ?? '');
  return (<><Fond bg={a} />
    <div style={{position: 'absolute', left: -150, right: -50, top: 300, height: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(-8deg) translateX(${(1 - rs(f, 0, 70)) * 900 + sin(f, 200) * 30}px)`}}>
      <div style={{fontFamily: T, fontSize: Math.min(480, Math.floor(1700 / Math.max(3, mot.length))), lineHeight: 1, color: '#0A0D0B', position: 'relative'}}>{mot}</div></div>
    <div style={{position: 'absolute', left: 560, top: 820, width: 340, height: 340, borderRadius: 340, overflow: 'hidden', border: '10px solid #0A0D0B', transform: `scale(${rs(f, 14)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
    <div style={{position: 'absolute', left: 70, width: 470, top: 880}}><Lignes c={{...c, surligne: -1}} f={f} a="#0A0D0B" t={taille(c.lignes, 470, 60)} couleur="#0A0D0B" d={20} /></div></>); };

// 91. Loupe : une loupe passe sur la photo et grossit le chiffre
const Loupe: React.FC<M> = ({f, c, a}) => { const x = 300 + sin(f, 160) * 140, y = 520 + sin(f, 220, 30) * 80;
  return (<><Fond bg="#E9EEF2" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 640, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(.4)" /></div>
    <div style={{position: 'absolute', left: x - 70, top: y - 250, width: 300, height: 300, borderRadius: 300, overflow: 'hidden', border: '14px solid #222', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, fontSize: Math.min(140, Math.floor(500 / Math.max(2, fort(c).length))), color: '#111', transform: `scale(${rs(f, 6)})`}}>{fort(c)}</div>
    <div style={{position: 'absolute', left: x + 180, top: y + 20, width: 30, height: 160, background: '#222', borderRadius: 14, transform: 'rotate(-40deg)', transformOrigin: 'top'}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 930}}><Badge c={c} f={f} a="#185FA5" /><Lignes c={c} f={f} a="#185FA5" t={taille(c.lignes, 840, 88)} couleur="#111" d={14} /></div></>); };

// 92. Échiquier : cases qui basculent, la photo comme pièce maîtresse
const Echiquier: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#F5F5F0" />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 840, display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gridTemplateRows: 'repeat(8, 1fr)', transform: 'perspective(1600px) rotateX(18deg)', transformOrigin: 'bottom'}}>
    {Array.from({length: 64}, (_, i) => <div key={i} style={{background: (i + Math.floor(i / 8)) % 2 ? '#222' : '#EEE', transform: `scaleY(${pr(f, i * 0.4, i * 0.4 + 6)})`}} />)}</div>
  <div style={{position: 'absolute', left: 290, top: 380, width: 400, height: 500, overflow: 'hidden', border: '10px solid #fff', boxShadow: '0 30px 50px #0007', transform: `translateY(${(1 - rs(f, 20)) * -800}px)`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 1110, background: '#111', padding: '16px 24px'}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 790, 60)} d={26} /></div></>);

// 93. Cartes à jouer : des cartes s'étalent, la photo sur l'as
const Cartes: React.FC<M> = ({f, c, a, K}) => (<>
  <Fond bg="radial-gradient(circle at 50% 40%, #157a4c, #0a3a24 80%)" />
  {[-24, -12, 0].map((r, i) => <div key={i} style={{position: 'absolute', left: 230, top: 300, width: 480, height: 680, background: '#fff', borderRadius: 30, border: '4px solid #ddd', transformOrigin: '50% 120%', transform: `rotate(${r * rs(f, i * 6, 90) + (i === 2 ? sin(f, 140) * 2 : 0)}deg)`, boxShadow: '0 20px 40px #0006', overflow: 'hidden'}}>
    {i === 2 ? <><Ph c={c} f={f} a={a} style={{left: 40, right: 40, top: 110, bottom: 110}} />
      <div style={{position: 'absolute', left: 24, top: 14, fontFamily: SERIF, fontWeight: 800, fontSize: 80, color: K.rouge}}>A</div>
      <div style={{position: 'absolute', right: 24, bottom: 14, fontFamily: SERIF, fontWeight: 800, fontSize: 80, color: K.rouge, transform: 'rotate(180deg)'}}>A</div></>
      : <div style={{position: 'absolute', inset: 20, borderRadius: 20, background: `repeating-linear-gradient(45deg, ${K.rouge} 0 12px, #fff 12px 24px)`}} />}</div>)}
  <div style={{position: 'absolute', left: 70, right: 170, top: 1020}}><Lignes c={c} f={f} a={a} t={taille(c.lignes, 840, 92)} align="center" d={20} /></div></>);

// 94. Score d'arcade : chiffres qui défilent, bordure néon
const Arcade: React.FC<M> = ({f, c, a}) => { const n = chiffreDe(c); const v = n ? String(Math.round(Number(n.replace(',', '.')) * pr(f, 6, 50))).padStart(4, '0') : String(f * 7).padStart(4, '0').slice(-4);
  return (<><Fond bg="#14002E" />
    <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 1000, border: '8px solid #FF2BD6', borderRadius: 30, boxShadow: `0 0 ${30 + 20 * Math.abs(sin(f, 30))}px #FF2BD6, inset 0 0 30px #FF2BD6`}} />
    <div style={{position: 'absolute', left: 0, right: 100, top: 290, textAlign: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 48, color: '#FF2BD6'}}>HIGH SCORE</div>
    <div style={{position: 'absolute', left: 0, right: 100, top: 350, textAlign: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 200, color: '#fff', textShadow: '0 0 20px #00F0FF'}}>{v}</div>
    <div style={{position: 'absolute', left: 290, top: 600, width: 400, height: 300, overflow: 'hidden', border: '6px solid #00F0FF'}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="saturate(1.5) contrast(1.2)" /></div>
    <div style={{position: 'absolute', left: 110, right: 210, top: 940}}><Lignes c={c} f={f} a="#00F0FF" t={taille(c.lignes, 760, 70, 0.6)} police={MONO} align="center" d={20} style={{fontWeight: 700}} /></div></>); };

// 95. Tableau à volets : les lettres tournent comme dans un aéroport
const Volets: React.FC<M> = ({f, c, a}) => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return (<><Ph c={c} f={f} a={a} style={{left: 0, right: 0, top: 0, height: 760}} filtre="brightness(.7)" />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, transparent 20%, #111 40%)'}} />
    <div style={{position: 'absolute', left: 70, top: 680, fontFamily: B, fontWeight: 700, fontSize: 34, color: '#FFD000', letterSpacing: 6}}>{`DÉPARTS · ${etiq(c)}`}</div>
    <div style={{position: 'absolute', left: 70, right: 170, top: 740}}>{c.lignes.slice(0, 4).map((l, i) => { const mots = MAJ(l).slice(0, 14).split(''); const t = Math.min(84, Math.floor(820 / Math.max(8, mots.length) / 1.05));
      return <div key={i} style={{display: 'flex', gap: 6, marginBottom: 10}}>{mots.map((ch, j) => { const fin = 8 + i * 6 + j * 2; const vu = f >= fin ? ch : L[(f * 3 + j * 7) % L.length];
        return <div key={j} style={{width: t, height: t * 1.3, background: '#222', borderTop: '2px solid #444', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontWeight: 700, fontSize: t * 0.95, color: i === c.surligne ? a : '#FFD000', position: 'relative'}}>{vu === ' ' ? '' : vu}<div style={{position: 'absolute', left: 0, right: 0, top: '50%', height: 2, background: '#000'}} /></div>; })}</div>; })}</div></>); };

// 96. Thermomètre : la température monte jusqu'au titre
const Thermo: React.FC<M> = ({f, c, a, K}) => { const k = pr(f, 6, 60);
  return (<><Fond bg="#FFF4EC" />
    <div style={{position: 'absolute', left: 90, top: 270, width: 70, height: 760, borderRadius: 70, border: '8px solid #993C1D', overflow: 'hidden', background: '#fff'}}><div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: `${k * 92}%`, background: K.rouge}} /></div>
    <div style={{position: 'absolute', left: 65, top: 1000, width: 120, height: 120, borderRadius: 120, background: K.rouge, border: '8px solid #993C1D'}} />
    {Array.from({length: 10}, (_, i) => <div key={i} style={{position: 'absolute', left: 180, top: 300 + i * 70, width: i % 2 ? 20 : 40, height: 5, background: '#993C1D'}} />)}
    <div style={{position: 'absolute', left: 270, right: 170, top: 270, height: 520, overflow: 'hidden', borderRadius: 20}}><Ph c={c} f={f} a={a} style={{inset: 0}} />
      <AbsoluteFill style={{background: `linear-gradient(0deg, ${K.rouge}66 ${k * 100}%, transparent ${k * 100}%)`}} /></div>
    <div style={{position: 'absolute', left: 270, right: 170, top: 830}}><Badge c={c} f={f} a="#993C1D" /><Lignes c={c} f={f} a={K.rouge} t={taille(c.lignes, 640, 84)} couleur="#4A1B0C" d={16} /></div></>); };

// 97. Manga : traits de vitesse, bulle qui éclate
const Manga: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#FFFFFF" />
  <AbsoluteFill style={{background: `repeating-conic-gradient(from ${f}deg at 50% 35%, #000 0 1.5deg, transparent 1.5deg 7deg)`, opacity: 0.35}} />
  <div style={{position: 'absolute', left: 70, right: 170, top: 250, height: 620, border: '10px solid #000', overflow: 'hidden', transform: `rotate(-2deg)`}}><Ph c={c} f={f} a={a} style={{inset: 0}} filtre="grayscale(1) contrast(1.6)" />
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(#0005 2px, transparent 3px)', backgroundSize: '10px 10px'}} /></div>
  <div style={{position: 'absolute', left: 600, top: 220, padding: '24px 30px', background: '#fff', border: '6px solid #000', borderRadius: '50%', fontFamily: T, fontSize: 64, color: '#000', transform: `scale(${rs(f, 8, 260)}) rotate(8deg)`}}>{etiq(c).slice(0, 10)} !</div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 920, background: '#fff', border: '6px solid #000', padding: '18px 24px', transform: 'rotate(1deg)'}}><Lignes c={c} f={f} a="#D4537E" t={taille(c.lignes, 780, 88)} couleur="#000" d={16} /></div></>);

// 98. Dégradé maillé : couleurs qui se mélangent lentement derrière une photo arrondie
const Maille: React.FC<M> = ({f, c, a}) => (<>
  <Fond bg="#7B5CFF" />
  <AbsoluteFill style={{background: `radial-gradient(at ${20 + sin(f, 200) * 15}% ${20 + sin(f, 260) * 10}%, #FF6AD5, transparent 55%), radial-gradient(at ${80 + sin(f, 230) * 10}% ${70 + sin(f, 180) * 15}%, #5EE7FF, transparent 55%), radial-gradient(at 50% 100%, ${a}, transparent 50%)`}} />
  <div style={{position: 'absolute', left: 160, top: 280, width: 660, height: 660, borderRadius: 80, overflow: 'hidden', border: '4px solid #ffffff88', transform: `translateY(${sin(f, 150) * 14}px) scale(${rs(f, 0)})`}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div>
  <div style={{position: 'absolute', left: 70, right: 170, top: 990}}><Lignes c={c} f={f} a="#1A0B3D" t={taille(c.lignes, 840, 92, 0.5)} police={B} maj={false} d={14} style={{fontWeight: 800}} /></div></>);

// 99. Argile 3D : formes gonflées et douces
const Argile: React.FC<M> = ({f, c, a}) => { const pate = (col: string, fonce: string, clair: string) => ({background: col, boxShadow: `inset -10px -10px 0 ${fonce}, inset 10px 10px 0 ${clair}, 0 20px 30px #0002`});
  return (<><Fond bg="#FFD9C7" />
    <div style={{position: 'absolute', left: 120, top: 270, width: 740, height: 640, borderRadius: 80, padding: 30, ...pate('#FF9D76', '#E57A52', '#FFC2A8'), transform: `scale(${0.9 + 0.1 * rs(f, 0)})`}}>
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 56, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} /></div></div>
    {[[90, 250, 120], [820, 860, 100]].map(([x, y, s], i) => <div key={i} style={{position: 'absolute', left: x, top: y + sin(f, 90, i * 30) * 16, width: s, height: s, borderRadius: s, ...pate(i ? '#8FD0FF' : '#B6F07A', i ? '#5aaee6' : '#8fd04f', i ? '#c3e6ff' : '#d8ffad')}} />)}
    <div style={{position: 'absolute', left: 70, right: 170, top: 960, borderRadius: 50, padding: '24px 30px', ...pate('#FFFFFF', '#e8d6cc', '#ffffff')}}><Lignes c={c} f={f} a="#D85A30" t={taille(c.lignes, 780, 80, 0.5)} couleur="#4A1B0C" police={B} maj={false} d={16} style={{fontWeight: 800}} /></div></>); };

// 100. Rideau de théâtre : le rideau s'ouvre sur la photo
const Rideau: React.FC<M> = ({f, c, a}) => { const k = pr(f, 4, 40); const plis = 'repeating-linear-gradient(90deg, #8B0F1F 0 30px, #5c0a14 30px 60px)'; const or = '#F5D06B';
  return (<><Fond bg="#1a0306" />
    <div style={{position: 'absolute', left: 120, right: 200, top: 300, height: 700, overflow: 'hidden'}}><Ph c={c} f={f} a={a} style={{inset: 0}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, transparent 40%, #000c 85%)`}} /></div>
    <div style={{position: 'absolute', left: 0, top: 250, height: 800, width: 560 - 400 * k, background: plis, boxShadow: '10px 0 30px #000'}} />
    <div style={{position: 'absolute', right: 0, top: 250, height: 800, width: 560 - 400 * k, background: plis, boxShadow: '-10px 0 30px #000'}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 230, height: 90, background: plis, borderBottom: `6px solid ${or}`}} />
    <div style={{position: 'absolute', left: 70, right: 170, top: 1080}}><Lignes c={c} f={f} a="#fff" t={taille(c.lignes, 840, 80, 0.5)} couleur={or} police={SERIF} align="center" maj={false} d={30} style={{fontWeight: 800, fontStyle: 'italic'}} /></div></>); };

export const MODELES2: React.FC<M>[] = [Led, Pellicule, Journal, Story, Messages, Pixel, Terminal, Vinyle, Origami, TableauNoir,
  Metro, Boussole, Horloge, Diagonale, Brutaliste, Bauhaus, ArtDeco, Azulejos, Glitch, Cassette, Festival, Passeport, Meteo, Chargement, Sablier,
  Echarpe, Drapeau, Tifo, Orbite, Constellation, Plan, Niveaux, Aquarelle, Kraft, Caisse, CodeBarres, Machine, PostIt, Album, MotGeant,
  Loupe, Echiquier, Cartes, Arcade, Volets, Thermo, Manga, Maille, Argile, Rideau];
// Fonds clairs (index base 0 dans MODELES2) : sous-titres et pied en sombre
export const CLAIRS2 = new Set([2, 8, 10, 14, 15, 17, 19, 26, 31, 32, 33, 35, 36, 39, 40, 41, 45, 46, 48]);
// Modèles qui mettent un chiffre en avant
export const POUR_CHIFFRES2 = [0, 23, 34, 40, 43, 44];
