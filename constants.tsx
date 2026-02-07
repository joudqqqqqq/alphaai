
import { EditMode } from './types';

export const APP_NAME = "ALPHA.AI";

export const APP_THEME = {
  bg: 'bg-[#050505]',
  panel: 'bg-[#0f0f12]',
  panelBorder: 'border-[#1a1a1f]',
  accent: 'violet-500',
  accentGlow: 'shadow-[0_0_20px_rgba(139,92,246,0.3)]',
  textMain: 'text-zinc-100',
  textMuted: 'text-zinc-500'
};

export const MODES = [
  { id: EditMode.STYLE, name: 'Re-Style', desc: 'New outfit, same person.' },
  { id: EditMode.DUO, name: 'Duo', desc: 'Two people, one shot.' },
  { id: EditMode.MERGE, name: 'Fusion', desc: 'Combine two identities.' }
];
