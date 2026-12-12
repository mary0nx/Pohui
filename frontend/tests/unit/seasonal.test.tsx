import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ThemeProvider, useTheme } from "@/app/theme";
import { SeasonalLayer } from "@/components/layout/SeasonalLayer";
import { seasonFor } from "@/lib/seasons";

describe("season calendar", () => {
  it("shows the garland from 1 December to 14 January only", () => {
    expect(seasonFor(new Date(2026, 10, 30))).toBeNull();
    expect(seasonFor(new Date(2026, 11, 1))).toBe("garland");
    expect(seasonFor(new Date(2026, 11, 31))).toBe("garland");
    expect(seasonFor(new Date(2027, 0, 14))).toBe("garland");
    expect(seasonFor(new Date(2027, 0, 15))).toBeNull();
    expect(seasonFor(new Date(2027, 6, 1))).toBeNull();
  });
});

function Toggle() {
  const { seasonalEnabled, setSeasonalEnabled } = useTheme();
  return (
    <button type="button" onClick={() => setSeasonalEnabled(!seasonalEnabled)}>
      toggle
    </button>
  );
}

describe("seasonal layer", () => {
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    delete document.documentElement.dataset.season;
  });

  it("is a separate decorative layer that the user can switch off and on", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 12, 12));
    render(
      <ThemeProvider>
        <SeasonalLayer />
        <Toggle />
      </ThemeProvider>,
    );
    const layer = screen.getByTestId("seasonal-garland");
    expect(layer).toHaveAttribute("aria-hidden");
    expect(layer.querySelectorAll(".garland-glow").length).toBeGreaterThan(5);
    expect(document.documentElement.dataset.season).toBe("garland");

    act(() => screen.getByText("toggle").click());
    expect(screen.queryByTestId("seasonal-garland")).not.toBeInTheDocument();
    expect(document.documentElement.dataset.season).toBeUndefined();
    expect(localStorage.getItem("familyos.seasonal.v1")).toBe("off");

    act(() => screen.getByText("toggle").click());
    expect(screen.getByTestId("seasonal-garland")).toBeInTheDocument();
  });

  it("stays hidden out of season", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 6, 1, 12));
    render(
      <ThemeProvider>
        <SeasonalLayer />
      </ThemeProvider>,
    );
    expect(screen.queryByTestId("seasonal-garland")).not.toBeInTheDocument();
    expect(document.documentElement.dataset.season).toBeUndefined();
  });
});
