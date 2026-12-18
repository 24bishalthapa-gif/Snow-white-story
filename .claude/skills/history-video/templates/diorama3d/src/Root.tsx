import React from 'react';
import {Composition} from 'remotion';
import {Diorama} from './Diorama';
export const Root: React.FC = () => (<>
  <Composition id="Diorama" component={Diorama} durationInFrames={180} fps={30} width={1920} height={1080} defaultProps={{night: false}} />
  <Composition id="DioramaNight" component={Diorama} durationInFrames={180} fps={30} width={1920} height={1080} defaultProps={{night: true}} />
  <Composition id="DioramaShort" component={Diorama} durationInFrames={180} fps={30} width={1080} height={1920} defaultProps={{night: false}} />
</>);
