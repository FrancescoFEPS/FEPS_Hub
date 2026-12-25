import { PODCAST_COLOR, THEME_COLORS } from '@feps/core';
export const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
export const textOn = (hex: string) => (lum(hex) > 150 ? '#000' : '#fff');
export const themeColor = (t: string) => THEME_COLORS[t] ?? '#6b7280';
export { PODCAST_COLOR };
export const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

export { EXPECTED_COLOR, LOCATION_COLORS, MONTH_COLORS, QUARTER_COLORS, RED, SECOND_HALF_COLOR, TRANS_COLOR, TYPE_COLORS, colorFor } from '@feps/core';
