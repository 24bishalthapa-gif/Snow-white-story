import React from "react";
import { Composition } from "remotion";
import { SnowWhiteShort, SHORT_FRAMES } from "./Short";

export const Root: React.FC = () => (
  <Composition id="SnowWhiteShort" component={SnowWhiteShort} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} />
);
