import React from 'react';
import {Composition} from 'remotion';
import {Demo} from './Demo';
import {KitDemo} from './KitDemo';
import {GutanSheet} from './host/Sheet';
import {HostStill} from './host/HostStill';
import {TurkPop, TURK_FRAMES} from './samples/TurkPop';
export const Root: React.FC = () => (<>
  <Composition id="LanternDemo" component={Demo} durationInFrames={360} fps={30} width={1080} height={1920} />
  <Composition id="KitDemo" component={KitDemo} durationInFrames={210} fps={30} width={1080} height={1920} />
  <Composition id="GutanSheet" component={GutanSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
  <Composition id="HostLogo" component={HostStill} durationInFrames={60} fps={30} width={1080} height={1920} defaultProps={{look: 'logo' as const}} />
  <Composition id="HostOrang" component={HostStill} durationInFrames={60} fps={30} width={1080} height={1920} defaultProps={{look: 'orang' as const}} />
  <Composition id="TurkPop" component={TurkPop} durationInFrames={TURK_FRAMES} fps={30} width={1080} height={1920} />
</>);
