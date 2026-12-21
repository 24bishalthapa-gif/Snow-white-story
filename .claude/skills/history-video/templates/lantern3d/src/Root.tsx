import React from 'react';
import {Composition} from 'remotion';
import {Demo} from './Demo';
import {KitDemo} from './KitDemo';
export const Root: React.FC = () => (<>
  <Composition id="LanternDemo" component={Demo} durationInFrames={360} fps={30} width={1080} height={1920} />
  <Composition id="KitDemo" component={KitDemo} durationInFrames={210} fps={30} width={1080} height={1920} />
</>);
