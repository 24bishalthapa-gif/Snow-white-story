import React from 'react';
import {Composition, Still} from 'remotion';
import {ThumbA, ThumbB, ThumbC, ThumbD, ThumbShort} from './Thumbs';
import {Main} from './Main';
import {LakeTest} from './LakeTest';
import {TL, TS} from './timing';
import {FlowTest} from './FlowTest';
export const Root: React.FC = () => (<>
  <Composition id="TurkLong" component={Main} durationInFrames={TL.FRAMES} fps={30} width={1920} height={1080} defaultProps={{audio: false}} />
  <Composition id="TurkShort" component={Main} durationInFrames={TS.FRAMES} fps={30} width={1080} height={1920} defaultProps={{audio: false, short: true}} />
  <Still id="ThumbA" component={ThumbA} width={1920} height={1080} />
  <Still id="ThumbB" component={ThumbB} width={1920} height={1080} />
  <Still id="ThumbC" component={ThumbC} width={1920} height={1080} />
  <Still id="ThumbD" component={ThumbD} width={1920} height={1080} />
  <Still id="ThumbShort" component={ThumbShort} width={1080} height={1920} />
  <Composition id="LakeTest" component={LakeTest} durationInFrames={120} fps={30} width={1920} height={1080} />
  <Composition id="FlowTest" component={FlowTest} durationInFrames={840} fps={30} width={1920} height={1080} />
  <Composition id="FlowTestV" component={FlowTest} durationInFrames={840} fps={30} width={1080} height={1920} />
</>);
