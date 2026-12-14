import React from "react";
import { Composition } from "remotion";
import { MolassesShort, SHORT_FRAMES } from "./molasses/Short";
export const Root: React.FC = () => (<>
  <Composition id="MolassesShort" component={MolassesShort} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} />
</>);
