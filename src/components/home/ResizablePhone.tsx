"use client";

import Box from "@mui/material/Box";
import { useRef, useState } from "react";

const BASE_WIDTH = 300;
const GAP = 16; // keep this far from the hero's edges
const MAX_EXTRA_WIDTH = 280;
const MAX_EXTRA_HEIGHT = 260;

type Drag = { axis: "x" | "y"; start: number; from: number; max: number };

/**
 * Phone frame that visitors can stretch: the bar on top pulls it taller, the bar on the
 * right pulls it wider. Height grows evenly up and down (the top bar follows the pointer),
 * so it can use the hero's padding on both sides. Growth uses negative margins and
 * overflow, so the hero keeps its layout; it is capped to the room left inside [data-hero].
 * `bottomExtra` shows as it gets taller, `sideExtra` as it gets wider.
 */
export function ResizablePhone({
  children,
  bottomExtra,
  sideExtra,
}: {
  children: React.ReactNode;
  bottomExtra: React.ReactNode;
  sideExtra: React.ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [extraW, setExtraW] = useState(0);
  const [extraH, setExtraH] = useState(0);
  const [dragging, setDragging] = useState<"x" | "y" | null>(null);

  const begin = (axis: "x" | "y") => (e: React.PointerEvent<HTMLDivElement>) => {
    const el = frame.current;
    const hero = el?.closest("[data-hero]");
    if (!el || !hero) return;
    const box = el.getBoundingClientRect();
    const area = hero.getBoundingClientRect();
    // Room measured from the frame's resting size, so the cap stays put while dragging.
    const max =
      axis === "y"
        ? Math.min(
            MAX_EXTRA_HEIGHT,
            2 * Math.min(box.top + extraH / 2 - area.top, area.bottom - (box.bottom - extraH / 2)) - 2 * GAP,
          )
        : Math.min(MAX_EXTRA_WIDTH, area.right - GAP - (box.right - extraW));
    drag.current = { axis, start: axis === "y" ? e.clientY : e.clientX, from: axis === "y" ? extraH : extraW, max };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(axis);
  };

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // Up grows the height (twice the move, since half of it goes below), right grows the width.
    const delta = d.axis === "y" ? 2 * (d.start - e.clientY) : e.clientX - d.start;
    const next = Math.round(Math.max(0, Math.min(d.max, d.from + delta)));
    if (d.axis === "y") setExtraH(next);
    else setExtraW(next);
  };

  const end = () => {
    drag.current = null;
    setDragging(null);
  };

  const handle = (axis: "x" | "y") => ({
    onPointerDown: begin(axis),
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
  });

  return (
    // Holds the resting size in the layout; the frame grows past it.
    <Box sx={{ width: BASE_WIDTH, maxWidth: "100%", mx: "auto", position: "relative", display: "flow-root" }}>
      <Box
        ref={frame}
        aria-hidden
        sx={{
          position: "relative",
          width: `calc(100% + ${extraW}px)`,
          my: `${-extraH / 2}px`,
          p: 1.5,
          borderRadius: 6,
          bgcolor: "#2b2321",
          boxShadow: "0 30px 60px -20px rgba(150, 42, 80, 0.35)",
          userSelect: dragging ? "none" : undefined,
          zIndex: 1,
        }}
      >
        <Box sx={{ bgcolor: "background.paper", borderRadius: 4.5, overflow: "hidden" }}>
          {/* Top bar: drag up to make the phone taller. */}
          <Box
            {...handle("y")}
            sx={{
              height: 22,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              touchAction: "none",
              cursor: { md: "ns-resize" },
              pointerEvents: { xs: "none", md: "auto" },
              "&:hover > div": { bgcolor: { md: "primary.light" } },
            }}
          >
            <Box
              sx={{
                width: 70,
                height: 6,
                borderRadius: 3,
                bgcolor: dragging === "y" ? "primary.main" : "divider",
                transition: "background-color .15s",
              }}
            />
          </Box>

          <Box sx={{ display: "flex" }}>
            <Box sx={{ flex: "1 1 auto", minWidth: 0 }}>
              {children}
              {/* Revealed from the top down as the phone gets taller. */}
              <Box sx={{ height: extraH, overflow: "hidden" }}>{bottomExtra}</Box>
            </Box>
            {/* Slides in from the right as the phone gets wider. */}
            <Box sx={{ flex: `0 0 ${extraW}px`, overflow: "hidden" }}>{sideExtra}</Box>
          </Box>
        </Box>

        {/* Right bar: drag right to make the phone wider. */}
        <Box
          {...handle("x")}
          sx={{
            display: { xs: "none", md: "flex" },
            position: "absolute",
            top: 0,
            bottom: 0,
            right: -2,
            width: 14,
            alignItems: "center",
            justifyContent: "center",
            cursor: "ew-resize",
            touchAction: "none",
            "&:hover > div": { bgcolor: "primary.light" },
          }}
        >
          <Box
            sx={{
              width: 5,
              height: 64,
              borderRadius: 3,
              bgcolor: dragging === "x" ? "primary.main" : "rgba(255,255,255,0.35)",
              transition: "background-color .15s",
            }}
          />
        </Box>
      </Box>
    </Box>
  );
}
