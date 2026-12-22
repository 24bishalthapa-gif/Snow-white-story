import React from 'react';
import {Composition} from 'remotion';
import {Stick, STICK_FRAMES} from './Stick';
export const Root: React.FC = () => <Composition id="Stick" component={Stick} durationInFrames={STICK_FRAMES} fps={30} width={1080} height={1920} />;
