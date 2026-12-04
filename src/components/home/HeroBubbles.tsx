import Box from "@mui/material/Box";

/** Rose bubbles drifting behind the homepage hero, ported from the main site's hero. */
const BUBBLES = [
  { size: 100, pos: { top: "10%", left: "10%" }, alpha: 0.1, anim: "heroBubbleBob 3s ease-in-out infinite" },
  { size: 150, pos: { top: "60%", right: "15%" }, alpha: 0.07, anim: "heroBubbleBob 3s ease-in-out 1s infinite" },
  { size: 80, pos: { bottom: "10%", left: "20%" }, alpha: 0.09, anim: "heroBubbleDrift 5s linear infinite" },
] as const;

export function HeroBubbles() {
  return (
    <Box
      aria-hidden
      sx={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        "@keyframes heroBubbleBob": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-20px)" },
        },
        "@keyframes heroBubbleDrift": {
          "0%, 100%": { transform: "translate(0, 0)" },
          "50%": { transform: "translate(30px, 30px)" },
        },
      }}
    >
      {BUBBLES.map(({ size, pos, alpha, anim }) => (
        <Box
          key={size}
          sx={{
            position: "absolute",
            ...pos,
            width: size,
            height: size,
            borderRadius: "50%",
            bgcolor: `rgba(194, 65, 107, ${alpha})`,
            animation: anim,
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        />
      ))}
    </Box>
  );
}
