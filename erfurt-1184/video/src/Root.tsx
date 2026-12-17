import React from 'react';
import {Composition, Still} from 'remotion';
import {Main} from './Main';
import {Thumb} from './Thumb';
import {TOTAL_FRAMES} from './timing';
export const Root: React.FC = () => (<>
  <Composition id="Erfurt" component={Main} durationInFrames={TOTAL_FRAMES} fps={30} width={1920} height={1080} defaultProps={{audio: false}} />
  <Still id="Thumb" component={Thumb} width={1280} height={720} />
</>);
