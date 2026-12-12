import type { CSSProperties } from "react";

import { useTheme } from "@/app/theme";
import garland from "@/assets/seasonal/garland.webp";

// Bulb centres in the garland picture (1199 × 360 px), measured from the image itself.
const W = 1199;
const H = 360;
const BULBS: readonly [number, number][] = [
  [64, 77],
  [172, 34],
  [193, 115],
  [322, 106],
  [350, 11],
  [436, 52],
  [532, 9],
  [630, 25],
  [745, 98],
  [876, 121],
  [992, 78],
  [1036, 153],
  [1090, 37],
  [1161, 92],
];

/**
 * The seasonal decoration behind every main screen: a separate layer under the page
 * content (cards, dialogs and controls keep their own look). It scrolls away with the
 * page, never takes taps, and is hidden from screen readers.
 */
export function SeasonalLayer() {
  const { season } = useTheme();
  if (season !== "garland") return null;
  return (
    <div aria-hidden className="seasonal-layer" data-testid="seasonal-garland">
      <div className="garland">
        <img
          src={garland}
          alt=""
          className="garland-picture"
          decoding="async"
          draggable={false}
        />
        {BULBS.map(([x, y], i) => (
          <span
            key={i}
            className="garland-glow"
            style={
              {
                left: `${(x / W) * 100}%`,
                top: `${(y / H) * 100}%`,
                // Each bulb breathes at its own pace, so they never pulse together.
                animationDuration: `${4.2 + ((i * 7) % 5) * 0.55}s`,
                animationDelay: `${-((i * 1.7) % 6)}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
