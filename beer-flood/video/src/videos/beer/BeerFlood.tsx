// The finished short: the 3D cartoon (toolkit look) + word-by-word captions. Sound is muxed after render.
import React from "react";
import { AbsoluteFill } from "remotion";
import { BeerScene } from "./Beer3D";
import { Captions } from "./Captions";
export const BeerFlood: React.FC = () => (
  <AbsoluteFill>
    <BeerScene />
    <Captions />
  </AbsoluteFill>
);
