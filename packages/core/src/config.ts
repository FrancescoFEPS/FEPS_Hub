export const DOMAIN = '@feps-europe.eu';
export const TYPES = ['Publication', 'Event', 'Podcast', 'Other'] as const;
export const PUBLICATION_TYPES = ['Book', 'Policy Study', 'Policy Brief', 'Recommendation', 'Position Paper', 'Progressive Post', 'Other', 'TBD'];
// Old publication types: no longer offered, but entries that already have one stay valid
export const LEGACY_PUBLICATION_TYPES = ['Dossiers & Debates', 'Election Observatory', 'Library', 'Other Publication', 'Progressive Page'];
export const EVENT_TYPES = ['Expert meeting / closed-door', 'Public event', 'Training', 'TBD'];
export const ORGANISERS = ['FEPS', 'Other (partner / external)'];
export const THEMES: Record<string, string[]> = {
  'Economy': ['EU Budget', 'Trade', 'Economic Democracy', 'Investment & growth', 'Taxation', 'Economic Governance', 'Recovery Watch', 'Territorial Cohesion', 'Progressive Economics Network', 'Covid-19 Recovery'],
  'Digital': ['Algorithms & AI', 'AI at work', 'Future of Work', 'Public Services', 'Data'],
  'Environment': ['Energy', 'Circular Economy', 'Climate & Finances', 'Just Transition'],
  'World': ['Peace & Security', 'Africa', 'Ukraine', 'Strategic Autonomy', 'Global governance', 'UNited for', 'Strategic actors', 'Neighbourhood', 'EU External Action'],
  'Gender Equality': ['Care Inequalities', 'Gender-Based Violence', 'Feminist Economy', 'Reproductive justice', 'Feminist Foreign Policy', 'Inclusive Societies'],
  'Social': ['Housing', 'Employment', 'Health', 'Education'],
  'Migration': ['New Pact', 'Progressive Migration Group', 'Narratives & Disinformation', 'External Dimension', 'Integration'],
  'Political Europe': ['Enlargement', 'Future of Europe', 'Transnational parties', 'Brexit', 'Election Observatory'],
  'Democracy': ['Democratic Resilience', 'Youth Participation'],
  'Social Democracy': ['Next Left series', 'Case studies', 'Elections', 'Ideological debate'],
  'Training': ['FEPS Yan', 'Autumn Academy', 'Primers', 'National Academies', 'Open Progressive University', 'Training of Trainers', 'Ones to Watch'],
};
export const THEME_COLORS: Record<string, string> = {
  Economy: '#26477e', Digital: '#a6bbd0', Environment: '#229286', World: '#205c26', 'Gender Equality': '#5d51ad', Social: '#ba0909',
  Migration: '#692f3a', 'Political Europe': '#eeb36e', Democracy: '#de7562', 'Social Democracy': '#e30613', Training: '#999999',
};
export const PODCAST_COLOR = '#c026d3'; // every podcast has this colour, whatever its theme
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTH_ABBR = MONTH_NAMES.map(m => m.slice(0, 3));
