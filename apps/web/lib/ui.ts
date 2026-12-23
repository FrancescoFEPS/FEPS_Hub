import { PODCAST_COLOR, THEME_COLORS } from '@feps/core';
export const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
export const textOn = (hex: string) => (lum(hex) > 150 ? '#000' : '#fff');
export const themeColor = (t: string) => THEME_COLORS[t] ?? '#6b7280';
export { PODCAST_COLOR };
export const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

// ---- colours of the statistics
export const RED = '#ba0909';            // same red as the menu: default colour of a chart
export const TRANS_COLOR = '#e07b00';    // translations
export const EXPECTED_COLOR = '#9fb3bd'; // expected
export const TYPE_COLORS: Record<string, string> = {
  'Policy Study': '#ea4336', 'Book': '#fbbc04', 'Other Publication': '#34a853', 'Policy Brief': '#4285f4',
  'Expert meeting': '#ea4336', 'Training': '#fbbc04', 'Public event': '#4285f4',
};
export const LOCATION_COLORS: Record<string, string> = {
  'EU (outside Brussels)': '#4285f4', 'FEPS HQ': '#ea4336', 'Brussels (outside FEPS HQ)': '#fbbc04', 'Online': '#34a853', 'Outside the EU': '#ff6d01',
};
const FALLBACK = ['#9334e6', '#00acc1', '#8d6e63', '#78909c', '#c2185b', '#7cb342'];
export const colorFor = (name: string, map: Record<string, string>) =>
  map[name] ?? (name.startsWith('(') ? '#b6bfcf' : FALLBACK[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % FALLBACK.length]);
export const QUARTER_COLORS = ['#4285f4', '#34a853', '#fbbc04', '#ea4336'];
export const MONTH_COLORS = ['#3b6fd8', '#4285f4', '#6aa3f8', '#34a853', '#7cc88a', '#b5dd9a', '#fbbc04', '#fdd04a', '#ff6d01', '#ea4336', '#c2185b', '#7e57c2'];
