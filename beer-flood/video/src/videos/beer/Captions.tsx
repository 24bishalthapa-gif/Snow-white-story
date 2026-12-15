// Punchy word-by-word captions timed to the voiceover (Caption JSON from the forced alignment, paged one word
// per page with @remotion/captions). Each word pops in (overshoot scale + tiny tilt) on its onset; emphasis words
// are foam-yellow and bigger. Font: Luckiest Guy (OFL), loaded from public/ so rendering needs no network.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import raw from "./captions.json";

type Cap = Caption & { emph?: boolean };
const CAPS = raw as Cap[];
const EMPH = new Set(CAPS.filter((c) => c.emph).map((c) => c.startMs));
const { pages } = createTikTokStyleCaptions({ captions: CAPS, combineTokensWithinMilliseconds: 0 });
const FONT = "LuckiestGuy";
const INK = "#241726";

const useFont = () => {
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => {
    const f = new FontFace(FONT, `url(${staticFile("fonts/LuckiestGuy.woff2")}) format("woff2")`);
    f.load().then((ff) => { document.fonts.add(ff); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);
};

export const Captions: React.FC = () => {
  useFont();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const page = pages.find((p) => ms >= p.startMs && ms < p.startMs + p.durationMs);
  if (!page) return null;
  const tok = page.tokens[0];
  const end = Math.min(page.startMs + page.durationMs, tok.toMs);
  if (ms >= Math.max(end, tok.toMs)) return null;
  const f0 = (page.startMs / 1000) * fps, k = frame - f0;
  const emph = EMPH.has(page.startMs);
  const pop = interpolate(k, [0, 3, 6], [0.55, emph ? 1.16 : 1.08, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const rise = interpolate(k, [0, 4], [18, 0], { extrapolateRight: "clamp" });
  const tilt = ((Math.round(page.startMs / 7) % 5) - 2) * 0.8 * interpolate(k, [0, 6], [1, 0.4], { extrapolateRight: "clamp" });
  const text = page.text.trim();
  const size = (emph ? 132 : 112) * (text.length > 9 ? 9.5 / text.length : 1);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute", top: 1430, width: 1000, textAlign: "center",
          fontFamily: `${FONT}, Impact, sans-serif`, fontSize: size, lineHeight: 1, letterSpacing: 2,
          color: emph ? "#ffd84a" : "#ffffff",
          WebkitTextStroke: `${emph ? 15 : 13}px ${INK}`, paintOrder: "stroke fill",
          textShadow: `0 10px 0 ${INK}, 0 14px 24px rgba(0,0,0,0.35)`,
          transform: `translateY(${rise}px) scale(${pop}) rotate(${tilt}deg)`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
