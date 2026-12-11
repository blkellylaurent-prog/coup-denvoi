import React from 'react';
import {Composition, Still} from 'remotion';
import {Intro, Score, Chiffre, Afrique, Clip} from './Scenes';
export const Root: React.FC = () => (<>
  <Still id="Intro" component={Intro} width={1080} height={1920} />
  <Still id="Score" component={Score} width={1080} height={1920} />
  <Still id="Chiffre" component={Chiffre} width={1080} height={1920} />
  <Still id="Afrique" component={Afrique} width={1080} height={1920} />
  <Composition id="Clip" component={Clip} width={1080} height={1920} fps={30} durationInFrames={150} />
</>);
