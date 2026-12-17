import React from 'react';
import {Composition, Still} from 'remotion';
import {Main} from './Main';
import {Thumb} from './Thumb';
import {ThumbA, ThumbB, ThumbC, ThumbShort} from './Thumbs';
import {TOTAL_FRAMES, SHORT_FRAMES} from './timing';
export const Root: React.FC = () => (<>
  <Composition id="Erfurt" component={Main} durationInFrames={TOTAL_FRAMES} fps={30} width={1920} height={1080} defaultProps={{audio: false}} />
  <Composition id="ErfurtShort" component={Main} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} defaultProps={{audio: false, short: true}} />
  <Still id="Thumb" component={Thumb} width={1280} height={720} />
  <Still id="ThumbA" component={ThumbA} width={1280} height={720} />
  <Still id="ThumbB" component={ThumbB} width={1280} height={720} />
  <Still id="ThumbC" component={ThumbC} width={1280} height={720} />
  <Still id="ThumbShort" component={ThumbShort} width={1080} height={1920} />
</>);
