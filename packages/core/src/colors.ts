// Colours of the statistics (pages and PowerPoint export)
export const RED = '#ba0909';            // same red as the menu: default colour of a chart
export const TRANS_COLOR = '#e07b00';    // translations
export const SECOND_HALF_COLOR = '#26477e'; // September–December (January–August is red)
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
/** A colour mixed with white (used for what is only expected, in the PowerPoint where a hatch is not possible). */
export const tint = (hex: string, amount = 0.55) => {
  const n = parseInt(hex.slice(1), 16), m = (c: number) => Math.round(c + (255 - c) * amount);
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(m).map(v => v.toString(16).padStart(2, '0')).join('');
};
