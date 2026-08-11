import type { SymptomDef } from './types';

/**
 * The symptom vocabulary.
 *
 * Deliberately broad — the whole point of the app is that it remembers what
 * *this* body does, and it can only do that for things it lets you write down.
 * Ordering within a category is roughly by how often people log it.
 */
export const SYMPTOMS: SymptomDef[] = [
  // ---- pain -------------------------------------------------------------
  { id: 'cramps', label: 'Cramps', category: 'pain', icon: '◍', valence: -1 },
  { id: 'headache', label: 'Headache', category: 'pain', icon: '◑', valence: -1 },
  { id: 'migraine', label: 'Migraine', category: 'pain', icon: '◐', valence: -1 },
  { id: 'backache', label: 'Back ache', category: 'pain', icon: '⌒', valence: -1 },
  { id: 'breast_tenderness', label: 'Breast tenderness', category: 'pain', icon: '◔', valence: -1 },
  { id: 'ovulation_pain', label: 'Ovulation twinge', category: 'pain', icon: '✦', valence: -1 },
  { id: 'joint_pain', label: 'Joint pain', category: 'pain', icon: '⋈', valence: -1 },
  { id: 'pelvic_pressure', label: 'Pelvic pressure', category: 'pain', icon: '◓', valence: -1 },

  // ---- mood -------------------------------------------------------------
  { id: 'irritable', label: 'Irritable', category: 'mood', icon: '⟁', valence: -1 },
  { id: 'anxious', label: 'Anxious', category: 'mood', icon: '≋', valence: -1 },
  { id: 'low_mood', label: 'Low mood', category: 'mood', icon: '☁', valence: -1 },
  { id: 'mood_swings', label: 'Mood swings', category: 'mood', icon: '∿', valence: -1 },
  { id: 'tearful', label: 'Tearful', category: 'mood', icon: '◌', valence: -1 },
  { id: 'calm', label: 'Calm', category: 'mood', icon: '◡', valence: 1 },
  { id: 'confident', label: 'Confident', category: 'mood', icon: '△', valence: 1 },
  { id: 'social', label: 'Sociable', category: 'mood', icon: '◈', valence: 1 },
  { id: 'focused', label: 'Focused', category: 'mood', icon: '⊙', valence: 1 },

  // ---- energy -----------------------------------------------------------
  { id: 'fatigue', label: 'Fatigue', category: 'energy', icon: '▽', valence: -1 },
  { id: 'insomnia', label: 'Trouble sleeping', category: 'energy', icon: '☾', valence: -1 },
  { id: 'restless', label: 'Restless', category: 'energy', icon: '⌁', valence: -1 },
  { id: 'high_energy', label: 'High energy', category: 'energy', icon: '⚡', valence: 1 },
  { id: 'brain_fog', label: 'Brain fog', category: 'energy', icon: '⊗', valence: -1 },

  // ---- digestive --------------------------------------------------------
  { id: 'bloating', label: 'Bloating', category: 'digestive', icon: '◯', valence: -1 },
  { id: 'nausea', label: 'Nausea', category: 'digestive', icon: '~', valence: -1 },
  { id: 'constipation', label: 'Constipation', category: 'digestive', icon: '⊟', valence: -1 },
  { id: 'diarrhea', label: 'Loose stools', category: 'digestive', icon: '⊠', valence: -1 },
  { id: 'craving_sweet', label: 'Sweet cravings', category: 'digestive', icon: '❋', valence: 0 },
  { id: 'craving_salt', label: 'Salt cravings', category: 'digestive', icon: '✧', valence: 0 },
  { id: 'appetite_up', label: 'Appetite up', category: 'digestive', icon: '▲', valence: 0 },
  { id: 'appetite_down', label: 'Appetite down', category: 'digestive', icon: '▼', valence: 0 },

  // ---- skin -------------------------------------------------------------
  { id: 'acne', label: 'Acne', category: 'skin', icon: '⁘', valence: -1 },
  { id: 'oily_skin', label: 'Oily skin', category: 'skin', icon: '◉', valence: 0 },
  { id: 'dry_skin', label: 'Dry skin', category: 'skin', icon: '⬡', valence: -1 },
  { id: 'clear_skin', label: 'Clear skin', category: 'skin', icon: '◇', valence: 1 },
  { id: 'hair_oily', label: 'Oily hair', category: 'skin', icon: '≈', valence: 0 },

  // ---- fluid / fertility signs -----------------------------------------
  { id: 'spotting', label: 'Spotting', category: 'fluid', icon: '·', valence: 0 },
  { id: 'discharge_increase', label: 'More discharge', category: 'fluid', icon: '◍', valence: 0 },
  { id: 'libido_high', label: 'Libido up', category: 'fluid', icon: '♥', valence: 1 },
  { id: 'libido_low', label: 'Libido down', category: 'fluid', icon: '♡', valence: 0 },

  // ---- other ------------------------------------------------------------
  { id: 'dizziness', label: 'Dizziness', category: 'other', icon: '◎', valence: -1 },
  { id: 'hot_flush', label: 'Hot flush', category: 'other', icon: '✸', valence: -1 },
  { id: 'water_retention', label: 'Water retention', category: 'other', icon: '⬢', valence: -1 },
  { id: 'clumsy', label: 'Clumsy', category: 'other', icon: '⋔', valence: 0 },
];

export const SYMPTOM_BY_ID: Record<string, SymptomDef> = Object.fromEntries(
  SYMPTOMS.map((s) => [s.id, s]),
);

export const CATEGORY_LABELS: Record<SymptomDef['category'], string> = {
  pain: 'Body & pain',
  mood: 'Mood',
  energy: 'Energy & sleep',
  digestive: 'Digestion & appetite',
  skin: 'Skin & hair',
  fluid: 'Fluids & libido',
  other: 'Other',
};

export const CATEGORY_ORDER: SymptomDef['category'][] = [
  'pain',
  'mood',
  'energy',
  'digestive',
  'skin',
  'fluid',
  'other',
];

export function symptomLabel(id: string): string {
  return SYMPTOM_BY_ID[id]?.label ?? id;
}
