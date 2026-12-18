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
  { id: 'cramps', label: 'Спазмы', category: 'pain', icon: '◍', valence: -1 },
  { id: 'headache', label: 'Головная боль', category: 'pain', icon: '◑', valence: -1 },
  { id: 'migraine', label: 'Мигрень', category: 'pain', icon: '◐', valence: -1 },
  { id: 'backache', label: 'Боль в спине', category: 'pain', icon: '⌒', valence: -1 },
  { id: 'breast_tenderness', label: 'Чувствительность груди', category: 'pain', icon: '◔', valence: -1 },
  { id: 'ovulation_pain', label: 'Овуляторная боль', category: 'pain', icon: '✦', valence: -1 },
  { id: 'joint_pain', label: 'Боль в суставах', category: 'pain', icon: '⋈', valence: -1 },
  { id: 'pelvic_pressure', label: 'Тяжесть внизу живота', category: 'pain', icon: '◓', valence: -1 },

  // ---- mood -------------------------------------------------------------
  { id: 'irritable', label: 'Раздражительность', category: 'mood', icon: '⟁', valence: -1 },
  { id: 'anxious', label: 'Тревожность', category: 'mood', icon: '≋', valence: -1 },
  { id: 'low_mood', label: 'Подавленность', category: 'mood', icon: '☁', valence: -1 },
  { id: 'mood_swings', label: 'Перепады настроения', category: 'mood', icon: '∿', valence: -1 },
  { id: 'tearful', label: 'Плаксивость', category: 'mood', icon: '◌', valence: -1 },
  { id: 'calm', label: 'Спокойствие', category: 'mood', icon: '◡', valence: 1 },
  { id: 'confident', label: 'Уверенность', category: 'mood', icon: '△', valence: 1 },
  { id: 'social', label: 'Общительность', category: 'mood', icon: '◈', valence: 1 },
  { id: 'focused', label: 'Сосредоточенность', category: 'mood', icon: '⊙', valence: 1 },

  // ---- energy -----------------------------------------------------------
  { id: 'fatigue', label: 'Усталость', category: 'energy', icon: '▽', valence: -1 },
  { id: 'insomnia', label: 'Плохой сон', category: 'energy', icon: '☾', valence: -1 },
  { id: 'restless', label: 'Беспокойство', category: 'energy', icon: '⌁', valence: -1 },
  { id: 'high_energy', label: 'Много энергии', category: 'energy', icon: '⚡', valence: 1 },
  { id: 'brain_fog', label: 'Туман в голове', category: 'energy', icon: '⊗', valence: -1 },

  // ---- digestive --------------------------------------------------------
  { id: 'bloating', label: 'Вздутие', category: 'digestive', icon: '◯', valence: -1 },
  { id: 'nausea', label: 'Тошнота', category: 'digestive', icon: '~', valence: -1 },
  { id: 'constipation', label: 'Запор', category: 'digestive', icon: '⊟', valence: -1 },
  { id: 'diarrhea', label: 'Жидкий стул', category: 'digestive', icon: '⊠', valence: -1 },
  { id: 'craving_sweet', label: 'Тяга к сладкому', category: 'digestive', icon: '❋', valence: 0 },
  { id: 'craving_salt', label: 'Тяга к солёному', category: 'digestive', icon: '✧', valence: 0 },
  { id: 'appetite_up', label: 'Аппетит повышен', category: 'digestive', icon: '▲', valence: 0 },
  { id: 'appetite_down', label: 'Аппетит снижен', category: 'digestive', icon: '▼', valence: 0 },

  // ---- skin -------------------------------------------------------------
  { id: 'acne', label: 'Акне', category: 'skin', icon: '⁘', valence: -1 },
  { id: 'oily_skin', label: 'Жирная кожа', category: 'skin', icon: '◉', valence: 0 },
  { id: 'dry_skin', label: 'Сухая кожа', category: 'skin', icon: '⬡', valence: -1 },
  { id: 'clear_skin', label: 'Чистая кожа', category: 'skin', icon: '◇', valence: 1 },
  { id: 'hair_oily', label: 'Жирные волосы', category: 'skin', icon: '≈', valence: 0 },

  // ---- fluid / fertility signs -----------------------------------------
  { id: 'spotting', label: 'Мажущие выделения', category: 'fluid', icon: '·', valence: 0 },
  { id: 'discharge_increase', label: 'Больше выделений', category: 'fluid', icon: '◍', valence: 0 },
  { id: 'libido_high', label: 'Либидо выше', category: 'fluid', icon: '♥', valence: 1 },
  { id: 'libido_low', label: 'Либидо ниже', category: 'fluid', icon: '♡', valence: 0 },

  // ---- other ------------------------------------------------------------
  { id: 'dizziness', label: 'Головокружение', category: 'other', icon: '◎', valence: -1 },
  { id: 'hot_flush', label: 'Приливы', category: 'other', icon: '✸', valence: -1 },
  { id: 'water_retention', label: 'Отёки', category: 'other', icon: '⬢', valence: -1 },
  { id: 'clumsy', label: 'Неловкость', category: 'other', icon: '⋔', valence: 0 },
];

export const SYMPTOM_BY_ID: Record<string, SymptomDef> = Object.fromEntries(
  SYMPTOMS.map((s) => [s.id, s]),
);

export const CATEGORY_LABELS: Record<SymptomDef['category'], string> = {
  pain: 'Тело и боль',
  mood: 'Настроение',
  energy: 'Энергия и сон',
  digestive: 'Пищеварение и аппетит',
  skin: 'Кожа и волосы',
  fluid: 'Выделения и либидо',
  other: 'Другое',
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
