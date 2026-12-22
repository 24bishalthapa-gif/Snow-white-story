import React from 'react';
import {Composition} from 'remotion';
import {Onoda, ONODA_FRAMES} from './Onoda';
export const Root: React.FC = () => (<>
  <Composition id="Onoda" component={Onoda} durationInFrames={ONODA_FRAMES} fps={30} width={1080} height={1920} />
</>);
