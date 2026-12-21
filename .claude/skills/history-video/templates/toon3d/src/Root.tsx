import React from 'react';
import {Composition} from 'remotion';
import {ToonTest} from './ToonTest';
export const Root: React.FC = () => (<>
  <Composition id="ToonTest" component={ToonTest} durationInFrames={90} fps={30} width={1080} height={1920} />
  <Composition id="ToonTestLow" component={ToonTest} durationInFrames={90} fps={30} width={540} height={960} />
</>);
