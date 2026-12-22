import React from 'react';
import {Composition} from 'remotion';
import {Stick, STICK_FRAMES} from './Stick';
import {Toon, TOON_FRAMES} from './Toon';
import {Peek, PEEK} from './Peek';
import {Night, NIGHT_FRAMES} from './Night';
export const Root: React.FC = () => (<>
  <Composition id="Stick" component={Stick} durationInFrames={STICK_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Toon" component={Toon} durationInFrames={TOON_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Peek" component={Peek} durationInFrames={PEEK.length} fps={30} width={1280} height={720} />
  <Composition id="Night" component={Night} durationInFrames={NIGHT_FRAMES} fps={30} width={1920} height={1080} />
</>);
