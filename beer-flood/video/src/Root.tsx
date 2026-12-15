import React from "react";
import { Composition } from "remotion";
import { BeerScene, BEER_FRAMES } from "./videos/beer/Beer3D";
import { BeerFlood } from "./videos/beer/BeerFlood";
export const Root: React.FC = () => (
  <>
    <Composition id="BeerFlood" component={BeerFlood} durationInFrames={BEER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BeerScene" component={BeerScene} durationInFrames={BEER_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
