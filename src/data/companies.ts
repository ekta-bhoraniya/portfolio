/*
 * Companies shown as bubbles in About me, in the order they pop in.
 * logo: a file name in src/assets/companies (without .webp).
 * x, y, d: the bubble's centre and diameter in design px (from Figma).
 * bg: the brand colour it fills with on hover; sub: colour of the segment line.
 */
export type Company = {
  name: string; segment: 'B2B' | 'B2C'; industry: string; logo: string;
  x: number; y: number; d: number; bg: string; sub: string;
};

export const companies: Company[] = [
  { name: 'meinGPT', segment: 'B2B', industry: 'AI', logo: 'meingpt', x: 894.2, y: 419, d: 360, bg: '#0c31e9', sub: 'rgba(255,255,255,0.72)' },
  { name: 'ProArch', segment: 'B2B', industry: 'Consulting', logo: 'proarch', x: 852.5, y: 717.2, d: 190, bg: '#122a3d', sub: 'rgba(255,255,255,0.7)' },
  { name: 'Flexiple', segment: 'B2B', industry: 'Recruitment', logo: 'flexiple', x: 721.5, y: 610.5, d: 105, bg: '#1a1a1a', sub: 'rgba(255,255,255,0.7)' },
  { name: 'FactSet', segment: 'B2B', industry: 'Fintech', logo: 'factset', x: 1242.7, y: 797, d: 568.8, bg: '#002856', sub: 'rgba(190,225,255,0.85)' },
  { name: 'KiranaClub', segment: 'B2C', industry: 'Retail', logo: 'kiranaclub', x: 1159.2, y: 437.8, d: 134, bg: '#d94f2a', sub: 'rgba(255,255,255,0.8)' },
  { name: 'DcentraLab', segment: 'B2C', industry: 'Web3', logo: 'dcentralab', x: 1300.4, y: 302.4, d: 235, bg: '#000000', sub: 'rgba(255,255,255,0.7)' },
];
