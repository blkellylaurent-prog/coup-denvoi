import React from 'react';
import {Composition, Still} from 'remotion';
import {Intro, Score, Chiffre, Afrique, Clip} from './Maquette';
import {SportVideo, VideoProps} from './Sport';
import {calculer, FPS} from './timing';
import {Logo, Banniere} from './Marque';
import exemple from '../data/exemple.json';

const defaut = {...(exemple as object), nom: "Coup d'Envoi", compte: '@coupdenvoiafrique', voix: null, musique: null} as unknown as VideoProps;
export const Root: React.FC = () => (<>
  <Composition id="Sport" component={SportVideo} width={1080} height={1920} fps={FPS} durationInFrames={calculer(defaut.scenes).total}
    defaultProps={defaut} calculateMetadata={({props}) => ({durationInFrames: calculer(props.scenes, props.voix).total})} />
  <Still id="Logo" component={Logo} width={800} height={800} />
  <Still id="BanniereYT" component={Banniere} width={2048} height={1152} defaultProps={{largeur: 2048, hauteur: 1152}} />
  <Still id="CouvertureFB" component={Banniere} width={1640} height={624} defaultProps={{largeur: 1640, hauteur: 624}} />
  <Still id="Intro" component={Intro} width={1080} height={1920} />
  <Still id="Score" component={Score} width={1080} height={1920} />
  <Still id="Chiffre" component={Chiffre} width={1080} height={1920} />
  <Still id="Afrique" component={Afrique} width={1080} height={1920} />
  <Composition id="Clip" component={Clip} width={1080} height={1920} fps={30} durationInFrames={150} />
</>);
