// Only the locally supplied trial has discrete weights. The two open families are variable.
export const seasonFaces = [
  "Light",
  "Regular",
  "Medium",
  "SemiBold",
  "Bold",
  "Heavy",
].flatMap((name, i) =>
  ["normal", "italic"].map((style) => ({
    weight: (i + 3) * 100,
    style,
    name,
    file: `SeasonMix-TRIAL-${name}${style === "italic" ? "Italic" : ""}.woff2`,
  })),
);
