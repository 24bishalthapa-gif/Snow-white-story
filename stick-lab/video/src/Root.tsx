import React from 'react';
import {Composition} from 'remotion';
import {Stick, STICK_FRAMES} from './Stick';
import {Toon, TOON_FRAMES} from './Toon';
import {Peek, PEEK} from './Peek';
import {Night, NIGHT_FRAMES} from './Night';
import {Lineup, Faces} from './cast/Lineup';
import {Gen, GEN_FRAMES} from './Gen';
import {Tiny, TINY_FRAMES} from './Tiny';
import {Styles, STYLE_COUNT} from './Styles';
import {InkCast} from './InkCast';
export const Root: React.FC = () => (<>
  <Composition id="Stick" component={Stick} durationInFrames={STICK_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Toon" component={Toon} durationInFrames={TOON_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Peek" component={Peek} durationInFrames={PEEK.length} fps={30} width={1280} height={720} />
  <Composition id="Night" component={Night} durationInFrames={NIGHT_FRAMES} fps={30} width={1920} height={1080} />
  <Composition id="Lineup" component={Lineup} durationInFrames={1} fps={30} width={1920} height={1080} />
  <Composition id="Faces" component={Faces} durationInFrames={1} fps={30} width={1920} height={1080} />
  <Composition id="Gen" component={Gen} durationInFrames={GEN_FRAMES} fps={30} width={1920} height={1080} />
  <Composition id="Tiny" component={Tiny} durationInFrames={TINY_FRAMES} fps={30} width={1920} height={1080} />
  <Composition id="Styles" component={Styles} durationInFrames={STYLE_COUNT} fps={30} width={1920} height={1080} />
  <Composition id="InkCast" component={InkCast} durationInFrames={3} fps={30} width={1920} height={1080} />
</>);
