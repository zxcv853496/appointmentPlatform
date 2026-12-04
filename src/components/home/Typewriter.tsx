"use client";

import Box from "@mui/material/Box";
import { useEffect, useState } from "react";

/**
 * Types `text` out one character at a time with a blinking caret.
 * The full text stays in the DOM (transparent) so layout never jumps and
 * screen readers / crawlers read it whole; reduced-motion users see it at once.
 */
export function Typewriter({ text, speed = 50 }: { text: string; speed?: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(text.length);
      return;
    }
    setCount(0);
    const id = setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          clearInterval(id);
          return c;
        }
        return c + 1;
      });
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  return (
    <Box component="span" sx={{ display: "grid" }}>
      <Box component="span" sx={{ gridArea: "1 / 1", color: "transparent" }}>
        {text}
      </Box>
      <Box component="span" aria-hidden sx={{ gridArea: "1 / 1" }}>
        {text.slice(0, count)}
        <Box
          component="span"
          sx={{
            ml: "2px",
            fontWeight: 700,
            "@keyframes typewriterCaret": { "0%, 100%": { opacity: 0 }, "50%": { opacity: 1 } },
            animation: "typewriterCaret 0.8s linear infinite",
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        >
          |
        </Box>
      </Box>
    </Box>
  );
}
