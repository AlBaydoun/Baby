/**
 * What the archive photographs become on the site: four albums, three
 * before/after comparisons and the association's two videos.
 *
 * The before/after pairs were matched on fixed detail rather than on the order
 * the files happened to arrive in — the pine tree, the wrought-iron handrail,
 * the terracotta pots and the retaining wall appear in both halves of each
 * pair, which is what makes the slider read as one place rather than two.
 *
 * No capture dates are recorded here. The association's records preserve the
 * month the building was destroyed but not the day each photograph was taken,
 * so the comparisons carry labels instead of dates.
 */

import type { Localized } from './manifest'

const l = (en: string, ar: string, fr: string): Localized => ({ en, ar, fr })

export type AlbumSpec = {
  slug: string
  title: Localized
  description: Localized
  /** Filenames from `content/archive`, in the order they should appear. */
  files: string[]
  coverFile: string
  featured?: boolean
  order: number
}

export const ALBUMS: AlbumSpec[] = [
  {
    slug: 'the-centre-before',
    title: l('The centre, before', 'المركز قبل', 'Le centre, avant'),
    description: l(
      'The building on Saf Al Hawa street as it stood: the façade with its painted palms and course banners, the entrance steps, and the corner of the street it sat on.',
      'المبنى في شارع صف الهوا كما كان: الواجهة بنخيلها المرسوم ولافتات الدورات، ودرج المدخل، وزاوية الشارع التي كان يقوم عليها.',
      'Le bâtiment de la rue Saf Al Hawa tel qu’il était : la façade aux palmiers peints et aux banderoles de cours, l’escalier d’entrée et l’angle de rue qu’il occupait.',
    ),
    files: [
      'centre-street-before.jpg',
      'centre-entrance-before.jpg',
      'centre-corner-before.jpg',
      'centre-north-side-before.jpg',
      'students-on-the-steps.jpg',
    ],
    coverFile: 'centre-street-before.jpg',
    featured: true,
    order: 10,
  },
  {
    slug: 'after-november-2024',
    title: l('After November 2024', 'بعد تشرين الثاني ٢٠٢٤', 'Après novembre 2024'),
    description: l(
      'The same walls, photographed after the war reached Bint Jbeil. The stairs survived. Almost nothing above them did.',
      'الجدران نفسها، مصوّرة بعدما بلغت الحرب بنت جبيل. نجا الدرج. ولم ينجُ فوقه شيء يُذكر.',
      'Les mêmes murs, photographiés après que la guerre a atteint Bint Jbeil. L’escalier a tenu. Presque rien au-dessus n’a survécu.',
    ),
    files: [
      'centre-street-after.jpg',
      'centre-entrance-after.jpg',
      'centre-corner-after.jpg',
      'centre-rubble-pine.jpg',
      'centre-rubble-interior.jpg',
    ],
    coverFile: 'centre-street-after.jpg',
    featured: true,
    order: 20,
  },
  {
    slug: 'courses-and-workshops',
    title: l('Courses and workshops', 'الدورات والورش', 'Cours et ateliers'),
    description: l(
      'Fifteen years of classes inside the building: languages and computing, nursing, sewing, pastry and preserving, and the vocational training that ran alongside them.',
      'خمس عشرة سنة من الصفوف داخل المبنى: اللغات والكمبيوتر والتمريض والخياطة والحلويات والمونة، والتدريب المهني الذي رافقها.',
      'Quinze années de cours dans le bâtiment : langues et informatique, soins infirmiers, couture, pâtisserie et conserves, ainsi que la formation professionnelle qui les accompagnait.',
    ),
    files: [
      'class-session.jpg',
      'unicef-training-session.jpg',
      'sewing-workshop.jpg',
      'pastry-course-kitchen.jpg',
      'pastry-course-trays.jpg',
      'baking-workshop-dough.jpg',
      'saj-bread-workshop.jpg',
      'food-preserving-workshop.jpg',
      'nursing-cohort-hall.jpg',
      'nursing-cohort-outdoors.jpg',
      'nursing-students-visit.jpg',
      'first-aid-training.jpg',
      'crafts-workshop.jpg',
      'basketry-workshop.jpg',
      'gift-making-workshop.jpg',
      'womens-workshop.jpg',
      'orientation-session.jpg',
      'young-mens-class.jpg',
    ],
    coverFile: 'sewing-workshop.jpg',
    featured: true,
    order: 30,
  },
  {
    slug: 'community-life',
    title: l('Community life', 'الحياة المجتمعية', 'La vie de la communauté'),
    description: l(
      'Graduations, theatre, public assemblies, heritage days and the sports club the association grew out of — the part of the work that filled the hall rather than the classrooms.',
      'حفلات التخرّج والمسرح والاجتماعات العامة وأيام التراث والنادي الرياضي الذي نشأت منه الجمعية — وجه العمل الذي كان يملأ القاعة لا الصفوف.',
      'Remises de diplômes, théâtre, assemblées publiques, journées du patrimoine et le club sportif dont l’association est issue — la part du travail qui remplissait la salle plutôt que les classes.',
    ),
    files: [
      'certificate-ceremony.jpg',
      'graduation-celebration.jpg',
      'training-cohort-group.jpg',
      'theatre-performance.jpg',
      'childrens-day.jpg',
      'awareness-lecture.jpg',
      'public-assembly.jpg',
      'community-lecture-hall.jpg',
      'sports-club-appeal.jpg',
      'sports-awards-ceremony.jpg',
      'strength-competition.jpg',
      'youth-volunteer-day.jpg',
      'heritage-day-bint-jbeil.jpg',
      'civic-ceremony.jpg',
    ],
    coverFile: 'certificate-ceremony.jpg',
    order: 40,
  },
]

export type ComparisonSpec = {
  slug: string
  title: Localized
  description: Localized
  beforeFile: string
  afterFile: string
  beforeLabel: Localized
  afterLabel: Localized
  location: Localized
  featured?: boolean
  order: number
}

const SAF_AL_HAWA = l(
  'Saf Al Hawa, Bint Jbeil',
  'صف الهوا، بنت جبيل',
  'Saf Al Hawa, Bint Jbeil',
)

const BEFORE_LABEL = l('Before November 2024', 'قبل تشرين الثاني ٢٠٢٤', 'Avant novembre 2024')
const AFTER_LABEL = l('After November 2024', 'بعد تشرين الثاني ٢٠٢٤', 'Après novembre 2024')

export const COMPARISONS: ComparisonSpec[] = [
  {
    slug: 'the-centre-from-the-street',
    title: l(
      'The centre, from the street',
      'المركز من الشارع',
      'Le centre, depuis la rue',
    ),
    description: l(
      'The same view, from the same side of the road. The pine tree, the low front wall and the flight of steps on the right are in both photographs; the building between them is only in one.',
      'المشهد نفسه من الجهة نفسها من الطريق. الصنوبرة والجدار الأمامي المنخفض والدرج إلى اليمين موجودة في الصورتين؛ أما المبنى بينهما فلا يظهر إلا في واحدة.',
      'La même vue, depuis le même côté de la route. Le pin, le muret et la volée de marches à droite figurent sur les deux photographies ; le bâtiment entre eux, sur une seule.',
    ),
    beforeFile: 'centre-street-before.jpg',
    afterFile: 'centre-street-after.jpg',
    beforeLabel: BEFORE_LABEL,
    afterLabel: AFTER_LABEL,
    location: SAF_AL_HAWA,
    featured: true,
    order: 10,
  },
  {
    slug: 'the-entrance-steps',
    title: l('The entrance steps', 'درج المدخل', 'L’escalier d’entrée'),
    description: l(
      'Students were photographed on these steps for fifteen years. The stone treads and the wrought-iron handrail are still recognisable in the second frame — the handrail is lying across them.',
      'صُوّر الطلاب على هذا الدرج طوال خمس عشرة سنة. لا تزال الدرجات الحجرية ودرابزين الحديد المزخرف واضحة في اللقطة الثانية — الدرابزين ملقى فوقها.',
      'Des étudiants ont été photographiés sur ces marches pendant quinze ans. Les marches de pierre et la rampe en fer forgé restent reconnaissables sur la seconde image — la rampe est couchée en travers.',
    ),
    beforeFile: 'centre-entrance-before.jpg',
    afterFile: 'centre-entrance-after.jpg',
    beforeLabel: BEFORE_LABEL,
    afterLabel: AFTER_LABEL,
    location: SAF_AL_HAWA,
    featured: true,
    order: 20,
  },
  {
    slug: 'the-street-corner',
    title: l('The street corner', 'زاوية الشارع', 'L’angle de la rue'),
    description: l(
      'The corner the centre stood on, before and after. The retaining wall on the left and the block behind are the fixed points; everything between them came down.',
      'الزاوية التي قام عليها المركز، قبل وبعد. الجدار الساند إلى اليسار والبناء في الخلف هما النقطتان الثابتتان؛ وكل ما بينهما سقط.',
      'L’angle où se dressait le centre, avant et après. Le mur de soutènement à gauche et le bloc à l’arrière sont les points fixes ; tout ce qui les séparait s’est effondré.',
    ),
    beforeFile: 'centre-corner-before.jpg',
    afterFile: 'centre-corner-after.jpg',
    beforeLabel: BEFORE_LABEL,
    afterLabel: AFTER_LABEL,
    location: SAF_AL_HAWA,
    order: 30,
  },
]

export type VideoSpec = {
  slug: string
  title: Localized
  description: Localized
  youtubeUrl: string
  location: Localized
  posterFile?: string
  featured?: boolean
  order: number
}

export const VIDEOS: VideoSpec[] = [
  {
    slug: 'humans-duty-dearborn-report',
    // The English title is the one the video carries on the association's own
    // channel; it is left untouched so the two are searchable as one thing.
    title: l(
      'Humans Duty Dearborn.org Report',
      'تقرير Dearborn.org عن «واجب الإنسان»',
      'Reportage Dearborn.org sur Human’s Duty',
    ),
    description: l(
      'A report on the association’s work in Bint Jbeil, published on the Human’s Duty channel.',
      'تقرير عن عمل الجمعية في بنت جبيل، منشور على قناة «واجب الإنسان».',
      'Un reportage sur le travail de l’association à Bint Jbeil, publié sur la chaîne Human’s Duty.',
    ),
    youtubeUrl: 'https://youtu.be/Jmxc8AFLjgA',
    location: l('Bint Jbeil, Lebanon', 'بنت جبيل، لبنان', 'Bint Jbeil, Liban'),
    posterFile: 'centre-street-before.jpg',
    featured: true,
    order: 10,
  },
  {
    slug: 'activities-of-the-association',
    title: l(
      'Activities of the association',
      'أنشطة الجمعية',
      'Les activités de l’association',
    ),
    description: l(
      'Courses, workshops and public events held at the centre, gathered into a single reel.',
      'دورات وورش ومناسبات عامة أُقيمت في المركز، جُمعت في شريط واحد.',
      'Cours, ateliers et événements publics organisés au centre, réunis en une seule séquence.',
    ),
    youtubeUrl: 'https://youtu.be/7haJmXYvtdA',
    location: l('Bint Jbeil, Lebanon', 'بنت جبيل، لبنان', 'Bint Jbeil, Liban'),
    posterFile: 'certificate-ceremony.jpg',
    order: 20,
  },
]
