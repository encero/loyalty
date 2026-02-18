export function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return { r: 0, g: 255, b: 65 }; // fallback: phosphor green
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

export function colorWithOpacity(hex: string, opacity: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/**
 * Returns a color suitable for use as a UI accent on a dark background.
 * Dark colors are lightened so borders/glows remain visible against #050805.
 * The original color is preserved for icon badges where it's used as a fill.
 */
export function accentColor(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Colors with luminance below this threshold are too dark to see as borders/glows
  const minLuminance = 0.25;
  if (luminance >= minLuminance || luminance >= 1) return hex;

  // Lerp each channel toward white until we reach minimum visibility
  const boost = Math.min((minLuminance - luminance) / (1 - luminance), 0.65);
  const lr = Math.round(r + (255 - r) * boost);
  const lg = Math.round(g + (255 - g) * boost);
  const lb = Math.round(b + (255 - b) * boost);

  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}
