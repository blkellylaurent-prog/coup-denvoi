import React from 'react';
import {Composition, Still} from 'remotion';
import {Intro, Score, Chiffre, Afrique, Clip} from './Maquette';
import {SportVideo, VideoProps} from './Sport';
import {calculer, FPS} from './timing';
import exemple from '../data/exemple.json';

const defaut = {...(exemple as object), nom: "Coup d'Envoi", compte: '@coupdenvoiafrique', voix: null, musique: null} as unknown as VideoProps;
export const Root: React.FC = () => (<>
  <Composition id="Sport" component={SportVideo} width={1080} height={1920} fps={FPS} durationInFrames={calculer(defaut.scenes).total}
    defaultProps={defaut} calculateMetadata={({props}) => ({durationInFrames: calculer(props.scenes, props.voix).total})} />
  <Still id="Intro" component={Intro} width={1080} height={1920} />
  <Still id="Score" component={Score} width={1080} height={1920} />
  <Still id="Chiffre" component={Chiffre} width={1080} height={1920} />
  <Still id="Afrique" component={Afrique} width={1080} height={1920} />
  <Composition id="Clip" component={Clip} width={1080} height={1920} fps={30} durationInFrames={150} />
</>);
