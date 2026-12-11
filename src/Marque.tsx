import React from 'react';
import {AbsoluteFill} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/800.css';
import {K} from './Sport';

const T = '"Anton", sans-serif', S = '"Barlow Condensed", sans-serif';
// Logo carré (profil YouTube, Facebook, Instagram) : un coup de sifflet stylisé = ballon + « CE »
export const Logo: React.FC = () => (
  <AbsoluteFill style={{background: K.gazon, alignItems: 'center', justifyContent: 'center'}}>
    <AbsoluteFill style={{background: `repeating-linear-gradient(0deg, ${K.gazon2} 0 100px, ${K.gazon} 100px 200px)`, opacity: 0.6}} />
    <div style={{position: 'absolute', width: 640, height: 640, borderRadius: 320, background: K.lime, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 20px 0 rgba(0,0,0,.35)'}}>
      <div style={{fontFamily: T, fontSize: 250, lineHeight: 0.9, color: K.noir}}>COUP</div>
      <div style={{fontFamily: T, fontSize: 170, lineHeight: 0.95, color: K.noir}}>D'ENVOI</div>
    </div>
  </AbsoluteFill>
);
// Bannière large : le logo à gauche (zone sûre au centre pour YouTube : 1235 × 338)
export const Banniere: React.FC<{largeur: number; hauteur: number}> = ({largeur, hauteur}) => {
  const u = hauteur / 1152; // échelle
  return (
    <AbsoluteFill style={{background: K.gazon}}>
      <AbsoluteFill style={{background: `repeating-linear-gradient(90deg, ${K.gazon2} 0 ${160 * u}px, ${K.gazon} ${160 * u}px ${320 * u}px)`, opacity: 0.55}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, transparent 35%, rgba(0,0,0,.6) 100%)'}} />
      <div style={{position: 'absolute', top: 0, bottom: 0, left: -200 * u, width: (largeur / 2 + 500 * u), background: K.lime, transform: 'skewX(-14deg)', opacity: 0.0}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 60 * u}}>
        <div style={{background: K.lime, padding: `${10 * u}px ${50 * u}px`, transform: 'skewX(-8deg)'}}>
          <div style={{fontFamily: T, fontSize: 260 * u, lineHeight: 1, color: K.noir, transform: 'skewX(8deg)', whiteSpace: 'nowrap'}}>COUP D'ENVOI</div>
        </div>
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: hauteur / 2 - 235 * u, textAlign: 'center', fontFamily: S, fontWeight: 800, fontSize: 64 * u, letterSpacing: 10 * u, color: K.blanc}}>
        LE FOOT DE L'AFRIQUE · CHAQUE MATIN
      </div>
    </AbsoluteFill>
  );
};
