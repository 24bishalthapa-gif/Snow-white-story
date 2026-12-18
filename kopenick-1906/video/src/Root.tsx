import React from 'react';
import {Composition, Still} from 'remotion';
import {ThumbA, ThumbB, ThumbC, ThumbD, ThumbShort} from './Thumbs';
import {Main} from './Main';
import {TOTAL_FRAMES, SHORT_FRAMES} from './timing';
export const Root: React.FC = () => (<>
  <Composition id="Kopenick" component={Main} durationInFrames={TOTAL_FRAMES} fps={30} width={1920} height={1080} defaultProps={{audio: false}} />
  <Composition id="KopenickShort" component={Main} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} defaultProps={{audio: false, short: true}} />
  <Still id="ThumbA" component={ThumbA} width={1920} height={1080} />
  <Still id="ThumbB" component={ThumbB} width={1920} height={1080} />
  <Still id="ThumbC" component={ThumbC} width={1920} height={1080} />
  <Still id="ThumbD" component={ThumbD} width={1920} height={1080} />
  <Still id="ThumbShort" component={ThumbShort} width={1080} height={1920} />
</>);
