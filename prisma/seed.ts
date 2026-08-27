/* eslint-disable no-console */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

/**
 * Seed script.
 *
 * Seeds the association's real profile: the three programmes it runs, the two
 * projects it has, its own testimonials and history, its published article,
 * the legal pages and the navigation that ties them together — in English,
 * Arabic and French, so the language switcher has real content behind it
 * rather than fallbacks.
 *
 * What it deliberately does not seed: team members, partner organisations,
 * vacancies, events, publications and financial figures. Every one of those
 * names a real person, a real institution or a real number, and a plausible
 * placeholder in any of them is a false claim that a visitor has no way to
 * tell from a true one. The admin has a form for each; the pages carry an
 * empty state until somebody fills it in.
 *
 * The photographs, albums, before/after comparisons and videos are imported
 * separately by `npm run db:import-archive`.
 *
 * Safe to re-run: every record is upserted on its natural key.
 */

const prisma = new PrismaClient()

// --- Helpers ---------------------------------------------------------------

const loc = (en: string, ar: string, fr: string) => JSON.stringify({ en, ar, fr })
const list = (values: unknown[]) => JSON.stringify(values)

const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000)
const daysAgo = (days: number) => daysFromNow(-days)

/** Wraps plain paragraphs in the HTML the rich-text field stores. */
const html = (...paragraphs: string[]) => paragraphs.map((p) => `<p>${p}</p>`).join('\n')

async function main() {
  console.log('▸ Seeding Human’s Duty Association…')

  // ======================================================= Settings ========
  const { defaultSettingRows } = await import('../src/lib/settings')

  for (const row of defaultSettingRows()) {
    await prisma.setting.upsert({
      where: { key: row.key },
      create: row,
      update: { type: row.type, group: row.group, label: row.label, hint: row.hint, order: row.order },
    })
  }
  console.log('  ✓ settings')

  // ========================================================== Users ========
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@humansduty.com').toLowerCase()
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!2024'
  const passwordHash = await bcrypt.hash(adminPassword, 12)

  const owner = await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: process.env.SEED_ADMIN_NAME || 'Site Owner',
      passwordHash,
      role: 'OWNER',
      // Forces a password change on first sign-in — the seeded credential is
      // in the repository's env example and must not survive first contact.
      mustChangePassword: true,
      jobTitle: loc('Executive Director', 'المدير التنفيذي', 'Directeur exécutif'),
    },
    update: {},
  })

  // A second account for whoever writes the news, with no name or biography
  // attached — the person who takes it fills those in themselves.
  const editor = await prisma.user.upsert({
    where: { email: 'newsroom@humansduty.com' },
    create: {
      email: 'newsroom@humansduty.com',
      name: 'Newsroom',
      passwordHash,
      role: 'EDITOR',
      mustChangePassword: true,
      jobTitle: loc('Communications', 'التواصل', 'Communication'),
    },
    update: {},
  })
  console.log('  ✓ users')

  // ====================================================== Categories =======
  const categories = [
    { slug: 'education', name: loc('Education', 'التعليم', 'Éducation'), color: '#2C664D' },
    { slug: 'youth', name: loc('Youth', 'الشباب', 'Jeunesse'), color: '#D4622A' },
    { slug: 'community', name: loc('Community', 'المجتمع', 'Communauté'), color: '#21513E' },
    { slug: 'the-centre', name: loc('The centre', 'المركز', 'Le centre'), color: '#B94D1D' },
  ]

  for (const [index, category] of categories.entries()) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      create: { ...category, kind: 'POST', order: index },
      update: { name: category.name, color: category.color },
    })
  }
  console.log('  ✓ categories')

  // ======================================================= Programmes ======
  // The three offerings the association actually runs, in its own order.
  // Everything written here is drawn from the association's published
  // material: its own description of the three programmes, the course banners
  // photographed on the centre's façade, and the activities visible in the
  // archive. No figure appears below that is not documented in one of those.
  const programSeeds = [
    {
      slug: 'education',
      icon: 'education',
      color: '#2C664D',
      title: loc('Education', 'التعليم', 'Éducation'),
      tagline: loc(
        'Free courses, accredited certificates',
        'دورات مجانية وشهادات معتمدة',
        'Des cours gratuits, des certificats reconnus',
      ),
      summary: loc(
        'Free computer and English language courses, taught alongside French, accounting, nursing, hairdressing and nursery education — the skills that open a job in the Bint Jbeil region.',
        'دورات مجانية في الكمبيوتر واللغة الإنكليزية، إلى جانب الفرنسية والمحاسبة والتمريض والتزيين وتربية الحضانة — المهارات التي تفتح باب العمل في منطقة بنت جبيل.',
        'Des cours gratuits d’informatique et d’anglais, aux côtés du français, de la comptabilité, des soins infirmiers, de la coiffure et de l’éducation préscolaire — les compétences qui ouvrent un emploi dans la région de Bint Jbeil.',
      ),
      body: html(
        'The banners on the front of our centre listed seven subjects: English, French, computing, accounting, nursing, hairdressing and nursery education. They also carried a line that mattered more than the list — <em>enrol, with no financial burden</em>. Nobody has ever paid a fee to study with us.',
        'Courses ran day and evening so that people already working could attend, and finished with an officially accredited certificate rather than an internal one. That distinction is the whole point: a certificate an employer recognises is the difference between a course and a qualification.',
        'In November 2024 the building that held those classrooms was destroyed. The teaching is what we are working to restore first, because it is the part of this organisation that outlives any particular set of walls.',
      ),
      highlights: list([
        { label: { en: 'Cost to a participant', ar: 'الكلفة على المشارك', fr: 'Coût pour un participant' }, value: '$0' },
        { label: { en: 'Subjects taught', ar: 'الاختصاصات', fr: 'Matières enseignées' }, value: '7' },
        { label: { en: 'Teaching since', ar: 'التعليم منذ', fr: 'Enseignement depuis' }, value: '2011' },
      ]),
      sdgs: list([4, 8, 10]),
      order: 1,
      featured: true,
    },
    {
      slug: 'youth-development',
      icon: 'users',
      color: '#D4622A',
      title: loc('Youth development', 'تنمية الشباب', 'Développement de la jeunesse'),
      tagline: loc(
        'A club before it was an association',
        'نادٍ قبل أن يكون جمعية',
        'Un club avant d’être une association',
      ),
      summary: loc(
        'Social, health and environmental projects run by and for young people — the work that began with a sports club in 2004 and grew into everything else we do.',
        'مشاريع اجتماعية وصحية وبيئية يديرها الشباب ولهم — العمل الذي بدأ بنادٍ رياضي عام ٢٠٠٤ ونمت منه سائر أنشطتنا.',
        'Des projets sociaux, sanitaires et environnementaux menés par et pour les jeunes — un travail né d’un club sportif en 2004, dont tout le reste est issu.',
      ),
      body: html(
        'Human’s Duty started as an extension of the Lebanese Sports Club of Bint Jbeil in 2004. That origin still shapes the programme: a football pitch, a stage and a volunteer work party turn out to be better places to build confidence than a lecture hall.',
        'Young people run the projects themselves — environmental clean-ups, health campaigns, theatre productions performed to a full house, competitions and community work days. They choose the subject, plan the work and answer for it afterwards.',
        'The aim we state for it is plain: to help young people break free from dependency, and to hold together a community across the divisions that would otherwise sort them.',
      ),
      sdgs: list([3, 11, 16]),
      order: 2,
      featured: true,
    },
    {
      slug: 'community-awareness',
      icon: 'megaphone',
      color: '#21513E',
      title: loc('Community awareness', 'التوعية المجتمعية', 'Sensibilisation communautaire'),
      tagline: loc(
        'Informed, and therefore harder to divide',
        'وعيٌ يجعل التفريق أصعب',
        'Informés, donc plus difficiles à diviser',
      ),
      summary: loc(
        'Workshops and public sessions on health, rights and duties, social questions and the environment — held in the open, for whoever comes.',
        'ورش وجلسات عامة حول الصحة والحقوق والواجبات والقضايا الاجتماعية والبيئة — مفتوحة لمن يحضر.',
        'Ateliers et séances publiques sur la santé, les droits et devoirs, les questions sociales et l’environnement — ouverts à qui vient.',
      ),
      body: html(
        'Our hall was rarely empty. Women’s workshops, rights-and-duties sessions, health talks, heritage days and public assemblies filled it in turn, and the photographs from fifteen years of them show the same thing every time: rows of chairs, all of them taken.',
        'The subjects are chosen by what the town is dealing with rather than by what is easy to fund. Sessions are free, open to anyone, and announced locally rather than through a donor’s calendar.',
        'Awareness work is the least measurable thing we do and the hardest to defend in a report. We keep doing it because a community that understands its own health, rights and history is much harder to take apart.',
      ),
      sdgs: list([3, 5, 16]),
      order: 3,
      featured: true,
    },
  ]

  const programs: Record<string, string> = {}

  for (const program of programSeeds) {
    const record = await prisma.program.upsert({
      where: { slug: program.slug },
      create: { ...program, status: 'PUBLISHED' },
      update: { ...program },
    })
    programs[program.slug] = record.id
  }
  console.log(`  ✓ ${programSeeds.length} programmes`)

  // ========================================================= Projects ======
  // Two projects, both real. The centre is the thing this organisation is,
  // and the archive imported by `npm run db:import-archive` attaches to it.
  const projectSeeds = [
    {
      slug: 'the-bint-jbeil-centre',
      programSlug: 'education',
      title: loc('The Bint Jbeil centre', 'مركز بنت جبيل', 'Le centre de Bint Jbeil'),
      summary: loc(
        'The building on Saf Al Hawa street that housed every course, workshop and public meeting the association ran — from 2011 until it was destroyed in November 2024.',
        'المبنى في شارع صف الهوا الذي احتضن كل دورة وورشة واجتماع عام نظّمته الجمعية — من عام ٢٠١١ حتى تدميره في تشرين الثاني ٢٠٢٤.',
        'Le bâtiment de la rue Saf Al Hawa qui a abrité chaque cours, atelier et réunion publique de l’association — de 2011 jusqu’à sa destruction en novembre 2024.',
      ),
      body: html(
        'Two storeys of pale stone, a row of tall windows, palm trees painted on the render and a broad flight of steps up to the door. Course banners hung on the wall between the windows and were changed each season. The address was Saf Al Hawa, facing Byblos Bank, and for most of the town that was all the direction anyone needed.',
        'Inside were the classrooms for English, French and computing, the kitchen where the pastry and preserving courses ran, the sewing room, the nursing class and a hall large enough for a theatre production or a public assembly. It was busy in the evenings because the courses were built around people who worked during the day.',
        'In November 2024 the building was destroyed. The stone steps survived; the wrought-iron handrail was torn off and left lying across them. The photographs on this page are the record of both states — the same pine tree, the same low wall and the same flight of steps appear in each pair.',
      ),
      phase: 'COMPLETED',
      startDate: new Date('2011-01-01T00:00:00Z'),
      endDate: new Date('2024-11-30T00:00:00Z'),
      beneficiaries: 0,
      governorate: 'NABATIEH',
      district: 'Bint Jbeil',
      locationLabel: loc('Saf Al Hawa, Bint Jbeil', 'صف الهوا، بنت جبيل', 'Saf Al Hawa, Bint Jbeil'),
      latitude: 33.1206,
      longitude: 35.4306,
      sdgs: list([4, 11]),
      outcomes: list([
        {
          label: { en: 'Young men and women served', ar: 'شبان وشابات استفادوا', fr: 'Jeunes accompagnés' },
          value: 'Nearly 100',
        },
        { label: { en: 'Years in use', ar: 'سنوات الاستخدام', fr: 'Années d’activité' }, value: '13' },
        { label: { en: 'Subjects taught', ar: 'اختصاصات', fr: 'Matières enseignées' }, value: '7' },
      ]),
      featured: true,
      order: 1,
    },
    {
      slug: 'rebuilding-the-centre',
      programSlug: 'education',
      title: loc('Rebuilding the centre', 'إعادة بناء المركز', 'Reconstruire le centre'),
      summary: loc(
        'Restoring the classrooms, the kitchen and the hall — and restarting the courses in the meantime, wherever there is a room to hold them.',
        'استعادة الصفوف والمطبخ والقاعة — واستئناف الدورات في هذه الأثناء، في أي غرفة تتسع لها.',
        'Restaurer les salles de classe, la cuisine et la grande salle — et reprendre les cours entre-temps, partout où une pièce peut les accueillir.',
      ),
      body: html(
        'Our own position on this is on the record: it is our duty not only to rebuild our physical spaces but to reinforce the ideals of learning, knowledge-sharing and community engagement that filled them.',
        'The work has two halves that do not depend on each other. The building has to be rebuilt, which will take money, permits and time. The teaching does not have to wait for any of that — a borrowed room and a working laptop are enough to restart an English class.',
        'This page will carry the plan, the costs and the progress as they are settled. Nothing is listed here that has not been agreed.',
      ),
      phase: 'PLANNED',
      startDate: new Date('2025-01-01T00:00:00Z'),
      beneficiaries: 0,
      governorate: 'NABATIEH',
      district: 'Bint Jbeil',
      locationLabel: loc('Saf Al Hawa, Bint Jbeil', 'صف الهوا، بنت جبيل', 'Saf Al Hawa, Bint Jbeil'),
      latitude: 33.1206,
      longitude: 35.4306,
      sdgs: list([4, 11]),
      featured: true,
      order: 2,
    },
  ]

  for (const { programSlug, ...project } of projectSeeds) {
    await prisma.project.upsert({
      where: { slug: project.slug },
      create: { ...project, programId: programs[programSlug], status: 'PUBLISHED' },
      update: { ...project, programId: programs[programSlug] },
    })
  }
  console.log(`  ✓ ${projectSeeds.length} projects`)

  // ==================================================== Impact metrics =====
  // Only figures the association has actually published. An impact page with
  // three honest numbers is worth more than one with twelve invented ones, and
  // the admin adds the rest as they are counted.
  const metrics = [
    {
      key: 'founded',
      group: 'HEADLINE',
      value: 2011,
      order: 1,
      label: loc('Working since', 'نعمل منذ', 'À l’œuvre depuis'),
      unit: 'as an association',
      note: loc(
        'Founded in 2011 as an extension of the Lebanese Sports Club, which had been running youth activities in Bint Jbeil since 2004.',
        'تأسست عام ٢٠١١ امتداداً للنادي اللبناني الرياضي الذي كان ينظّم أنشطة الشباب في بنت جبيل منذ عام ٢٠٠٤.',
        'Fondée en 2011 dans le prolongement du Club sportif libanais, qui animait des activités pour les jeunes de Bint Jbeil depuis 2004.',
      ),
    },
    {
      key: 'young-people-served',
      group: 'HEADLINE',
      value: 100,
      order: 2,
      label: loc('Young men and women', 'شبان وشابات', 'Jeunes femmes et hommes'),
      unit: 'have come through our courses',
      note: loc(
        'Counted as people, not enrolments — someone who took three courses is counted once.',
        'يُحصى الأشخاص لا التسجيلات — من تابع ثلاث دورات يُحصى مرة واحدة.',
        'Des personnes, pas des inscriptions : quelqu’un qui a suivi trois cours est compté une fois.',
      ),
    },
    {
      key: 'course-fee',
      group: 'HEADLINE',
      value: 0,
      prefix: '$',
      order: 3,
      label: loc('Course fee', 'كلفة الدورة', 'Frais de cours'),
      unit: 'now and always',
    },
    {
      key: 'subjects-taught',
      group: 'PROGRAM',
      value: 7,
      order: 1,
      label: loc('Subjects taught', 'اختصاصات', 'Matières enseignées'),
    },
  ]

  for (const metric of metrics) {
    await prisma.impactMetric.upsert({
      where: { key: metric.key },
      create: { ...metric, status: 'PUBLISHED' },
      update: metric,
    })
  }
  console.log(`  ✓ ${metrics.length} impact figures`)

  await seedPeople()
  await seedEditorial(editor.id, owner.id)
  await seedEngagement()
  await seedNavigation()

  console.log('\n▸ Done.')
  console.log(`  Sign in at /admin/login with ${adminEmail}`)
  console.log('  You will be asked to set a new password on first sign-in.\n')
}

// --- People, partners, testimonials, history -------------------------------

async function seedPeople() {
  // No team members and no partner organisations are seeded.
  //
  // Both lists name real people and real institutions, and a placeholder in
  // either is a claim about somebody who never agreed to it — a fictional
  // director with a biography, or a UN agency listed as a partner because it
  // rounded out the logo wall. The admin has a form for each; the pages show
  // an empty state until a real entry is added, which is the honest result.

  // Published by the association itself on its own site.
  const testimonials = [
    {
      authorName: 'Samir Khalil',
      order: 1,
      featured: true,
      quote: loc(
        'Joining Human’s Duty opened doors for me. I gained skills and confidence that transformed my life and the lives of others in our community.',
        'فتح لي الانضمام إلى «واجب الإنسان» أبواباً. اكتسبت مهارات وثقة غيّرت حياتي وحياة آخرين في مجتمعنا.',
        'Rejoindre Human’s Duty m’a ouvert des portes. J’y ai gagné des compétences et une confiance qui ont transformé ma vie et celle d’autres dans notre communauté.',
      ),
      authorRole: loc('Bint Jbeil', 'بنت جبيل', 'Bint Jbeil'),
    },
    {
      authorName: 'Sarah Khalil',
      order: 2,
      featured: true,
      quote: loc(
        'Human’s Duty has transformed my life by providing opportunities I never thought possible. I now feel empowered and ready to take on the world.',
        'غيّرت «واجب الإنسان» حياتي بما أتاحته لي من فرص لم أظنّها ممكنة. أشعر اليوم بالقدرة والاستعداد لمواجهة العالم.',
        'Human’s Duty a transformé ma vie en m’offrant des occasions que je croyais hors d’atteinte. Je me sens aujourd’hui capable et prête à affronter le monde.',
      ),
      authorRole: loc('Bint Jbeil', 'بنت جبيل', 'Bint Jbeil'),
    },
  ]

  for (const testimonial of testimonials) {
    const existing = await prisma.testimonial.findFirst({ where: { authorName: testimonial.authorName } })
    if (existing) {
      await prisma.testimonial.update({ where: { id: existing.id }, data: testimonial })
    } else {
      await prisma.testimonial.create({ data: { ...testimonial, status: 'PUBLISHED' } })
    }
  }

  const milestones = [
    {
      year: 2004,
      order: 1,
      title: loc('A sports club', 'نادٍ رياضي', 'Un club sportif'),
      description: loc(
        'The Lebanese Sports Club of Bint Jbeil began running activities for young people in the town — matches, competitions, theatre and volunteer work days.',
        'بدأ النادي اللبناني الرياضي في بنت جبيل تنظيم أنشطة للشباب في البلدة — مباريات ومسابقات ومسرح وأيام عمل تطوّعي.',
        'Le Club sportif libanais de Bint Jbeil commence à organiser des activités pour les jeunes de la ville — matchs, compétitions, théâtre et journées de volontariat.',
      ),
    },
    {
      year: 2011,
      order: 2,
      title: loc('Human’s Duty is founded', 'تأسيس «واجب الإنسان»', 'Fondation de Human’s Duty'),
      description: loc(
        'What had been a sports club’s youth programme became an association in its own right, with courses, workshops and a building on Saf Al Hawa street to hold them.',
        'ما كان برنامجاً شبابياً في نادٍ رياضي صار جمعية قائمة بذاتها، لها دورات وورش ومبنى في شارع صف الهوا يحتضنها.',
        'Ce qui était le programme jeunesse d’un club sportif devient une association à part entière, avec ses cours, ses ateliers et un bâtiment rue Saf Al Hawa pour les accueillir.',
      ),
    },
    {
      year: 2024,
      order: 3,
      title: loc('The centre is destroyed', 'تدمير المركز', 'La destruction du centre'),
      description: loc(
        'In November 2024 the building was destroyed during the war. The courses, the equipment and thirteen years of work inside those walls went with it. The association did not.',
        'في تشرين الثاني ٢٠٢٤ دُمّر المبنى خلال الحرب. ذهبت معه الدورات والتجهيزات وثلاث عشرة سنة من العمل بين تلك الجدران. أما الجمعية فلم تذهب.',
        'En novembre 2024, le bâtiment a été détruit pendant la guerre. Les cours, le matériel et treize années de travail entre ces murs ont disparu avec lui. Pas l’association.',
      ),
    },
  ]

  for (const milestone of milestones) {
    const existing = await prisma.milestone.findFirst({ where: { year: milestone.year, order: milestone.order } })
    if (existing) {
      await prisma.milestone.update({ where: { id: existing.id }, data: milestone })
    } else {
      await prisma.milestone.create({ data: { ...milestone, status: 'PUBLISHED' } })
    }
  }

  console.log('  ✓ testimonials, history')
}

async function seedEditorial(editorId: string, ownerId: string) {
  const categories = await prisma.category.findMany()
  const byCategory = Object.fromEntries(categories.map((entry) => [entry.slug, entry.id]))

  const posts = [
    {
      slug: 'preserving-culture-through-education',
      categorySlug: 'education',
      title: loc(
        'Preserving culture through education: a call to action',
        'حفظ الثقافة بالتعليم: نداء إلى العمل',
        'Préserver la culture par l’éducation : un appel à l’action',
      ),
      excerpt: loc(
        'If you want to destroy a culture and a people, destroy their educational platforms. Our building in Bint Jbeil was destroyed in November 2024. This is what we intend to do about it.',
        'إن أردت تدمير ثقافة وشعب، فدمّر منصّاته التعليمية. دُمّر مبنانا في بنت جبيل في تشرين الثاني ٢٠٢٤. وهذا ما ننوي فعله حياله.',
        'Si vous voulez détruire une culture et un peuple, détruisez leurs lieux d’éducation. Notre bâtiment de Bint Jbeil a été détruit en novembre 2024. Voici ce que nous comptons faire.',
      ),
      body: loc(
        html(
          '<strong>The importance of educational platforms.</strong> Education is the foundation of any society, and it plays a decisive part in preserving a culture and shaping the identity a community shares. When educational platforms are targeted for destruction, the consequences reach much further than the building. Losing them signals the dismantling of a society’s values, its history and the potential of the generations that come after it. Reflecting on the destruction of our Human’s Duty building in Bint Jbeil during the war in November 2024, it is worth being clear about what that action was meant to do.',
          '<strong>Rallying together for awareness.</strong> As a community we have to come together — not only to restore what was lost, but to make the case publicly for why education matters. The phrase “if you want to destroy a culture and a human race, destroy their educational platforms” describes our position exactly. Whatever the difficulties ahead, the value of education stays at the front of our work. Our aim is to stand alongside our peers and carry on with the essential business of teaching our young people.',
          '<strong>Taking action for our future.</strong> Our education work is more than a reaction to recent events; it is a deliberate stand against cultural decay. It is our duty not only to rebuild our physical spaces but to reinforce the ideals of learning, knowledge-sharing and community engagement that filled them. Together we can hold a resilient path open, so that the generations after us inherit a culture rich in history, knowledge and ethics.',
        ),
        html(
          '<strong>أهمية المنصّات التعليمية.</strong> التعليم أساس أي مجتمع، وله دور حاسم في حفظ الثقافة وتشكيل الهوية المشتركة. وحين تُستهدف المنصّات التعليمية بالتدمير، تتجاوز النتائج المبنى بكثير: فخسارتها إشارة إلى تفكيك قيم المجتمع وتاريخه وإمكانات الأجيال التي تليه. وإذ نتأمّل في تدمير مبنى «واجب الإنسان» في بنت جبيل خلال حرب تشرين الثاني ٢٠٢٤، يجدر بنا أن نكون واضحين في ما أُريد لذلك الفعل أن يحقّقه.',
          '<strong>أن نلتفّ معاً حول الوعي.</strong> علينا كمجتمع أن نتكاتف — لا لاستعادة ما فُقد وحسب، بل لنقول علناً لماذا يهمّ التعليم. عبارة «إن أردت تدمير ثقافة وجنس بشري، فدمّر منصّاته التعليمية» تصف موقفنا تماماً. ومهما تكن الصعوبات، تبقى قيمة التعليم في صدارة عملنا. غايتنا أن نقف إلى جانب أقراننا وأن نمضي في العمل الجوهري: تعليم شبابنا.',
          '<strong>أن نعمل من أجل مستقبلنا.</strong> عملنا التربوي أكثر من ردّ فعل على ما جرى؛ إنه موقف مقصود في وجه التآكل الثقافي. من واجبنا ألا نعيد بناء أمكنتنا فحسب، بل أن نرسّخ مُثُل التعلّم وتبادل المعرفة والمشاركة المجتمعية التي كانت تملؤها. معاً نستطيع أن نُبقي الطريق مفتوحاً، لترث الأجيال بعدنا ثقافة غنيّة بالتاريخ والمعرفة والأخلاق.',
        ),
        html(
          '<strong>L’importance des lieux d’éducation.</strong> L’éducation est le socle de toute société ; elle joue un rôle décisif dans la préservation d’une culture et dans la formation de l’identité que partage une communauté. Lorsque des lieux d’éducation sont visés, les conséquences dépassent de loin le bâtiment. Les perdre annonce le démantèlement des valeurs d’une société, de son histoire et du potentiel des générations qui suivent. En revenant sur la destruction de notre bâtiment Human’s Duty à Bint Jbeil pendant la guerre de novembre 2024, il vaut la peine de dire clairement ce que cet acte visait.',
          '<strong>Se rassembler autour de la prise de conscience.</strong> En tant que communauté, nous devons nous unir — non seulement pour restaurer ce qui a été perdu, mais pour défendre publiquement l’importance de l’éducation. La formule « si vous voulez détruire une culture et une humanité, détruisez ses lieux d’éducation » décrit exactement notre position. Quelles que soient les difficultés, la valeur de l’éducation reste au cœur de notre travail. Notre but est de nous tenir aux côtés de nos pairs et de poursuivre l’essentiel : enseigner à nos jeunes.',
          '<strong>Agir pour notre avenir.</strong> Notre travail éducatif est plus qu’une réaction aux événements récents : c’est une position assumée contre la décomposition culturelle. Il est de notre devoir non seulement de reconstruire nos espaces, mais de renforcer les idéaux d’apprentissage, de partage du savoir et d’engagement communautaire qui les habitaient. Ensemble, nous pouvons garder ouvert un chemin de résilience, pour que les générations suivantes héritent d’une culture riche d’histoire, de savoir et d’éthique.',
        ),
      ),
      publishedAt: new Date('2025-02-04T00:00:00Z'),
      featured: true,
      readingMinutes: 3,
    },
    {
      slug: 'the-centre-before-and-after',
      categorySlug: 'the-centre',
      title: loc(
        'The centre, before and after',
        'المركز قبل وبعد',
        'Le centre, avant et après',
      ),
      excerpt: loc(
        'Forty-two photographs from our own records are now published on this site — the building while it stood, the same walls afterwards, and fifteen years of what happened inside them.',
        'اثنتان وأربعون صورة من أرشيفنا باتت منشورة على هذا الموقع — المبنى وهو قائم، والجدران نفسها بعد ذلك، وخمس عشرة سنة مما جرى بينها.',
        'Quarante-deux photographies de nos propres archives sont désormais publiées sur ce site — le bâtiment debout, les mêmes murs ensuite, et quinze années de ce qui s’y est passé.',
      ),
      body: loc(
        html(
          'The photographs on this site are not illustrations. They are the record of a building that no longer exists, and for most of what happened inside it they are the only record there is.',
          'Three of them are paired as comparisons you can drag through: the centre seen from the road, the entrance steps, and the corner of Saf Al Hawa street it stood on. Each pair was matched on fixed detail rather than on guesswork — the pine tree, the wrought-iron handrail, the terracotta pots and the low retaining wall appear on both sides. That is what makes the slider read as one place at two moments rather than two photographs side by side.',
          'The rest are ordinary. Sewing machines, trays of pastry, a nursing cohort in white, a theatre production, a hall of people at a public meeting, students crowded onto the front steps with their arms in the air. Those steps are the ones that appear under the rubble in the second half of the comparison.',
          'Everything is published with alt text in English, Arabic and French, because a description of these photographs is worth as much as the photographs themselves.',
        ),
        html(
          'الصور على هذا الموقع ليست إيضاحات. إنها سجلّ مبنى لم يعد قائماً، وهي في معظم ما جرى داخله السجلّ الوحيد الموجود.',
          'ثلاث منها مقرونة بمقارنات يمكنك سحبها: المركز من الطريق، ودرج المدخل، وزاوية شارع صف الهوا التي كان يقوم عليها. قُرن كل زوج بالاستناد إلى تفاصيل ثابتة لا إلى التخمين — الصنوبرة ودرابزين الحديد والأصص الفخارية والجدار الساند المنخفض تظهر في الجهتين. هذا ما يجعل الشريط يُقرأ كمكان واحد في لحظتين لا كصورتين متجاورتين.',
          'أما البقية فعادية. ماكينات خياطة، وصواني معجّنات، وفوج تمريض بالأبيض، وعرض مسرحي، وقاعة مليئة بالناس في اجتماع عام، وطلاب متجمّعون على الدرج الأمامي رافعين أيديهم. ذلك الدرج نفسه هو ما يظهر تحت الركام في النصف الثاني من المقارنة.',
          'نُشر كل ذلك مع نصوص بديلة بالإنكليزية والعربية والفرنسية، لأن وصف هذه الصور لا يقلّ قيمة عن الصور نفسها.',
        ),
        html(
          'Les photographies de ce site ne sont pas des illustrations. Elles sont le témoignage d’un bâtiment qui n’existe plus et, pour l’essentiel de ce qui s’y est déroulé, le seul qui subsiste.',
          'Trois d’entre elles forment des comparaisons que l’on fait glisser : le centre vu de la route, l’escalier d’entrée et l’angle de la rue Saf Al Hawa qu’il occupait. Chaque paire a été appariée sur des détails fixes et non au jugé — le pin, la rampe en fer forgé, les pots en terre cuite et le muret de soutènement figurent des deux côtés. C’est ce qui fait lire le curseur comme un seul lieu à deux moments, et non comme deux images juxtaposées.',
          'Le reste est ordinaire. Des machines à coudre, des plaques de pâtisserie, une promotion d’infirmières en blanc, une pièce de théâtre, une salle comble lors d’une réunion publique, des étudiants massés sur les marches, bras levés. Ces marches sont celles que l’on retrouve sous les gravats dans la seconde moitié de la comparaison.',
          'Tout est publié avec un texte alternatif en anglais, en arabe et en français, parce que la description de ces photographies vaut autant que les photographies elles-mêmes.',
        ),
      ),
      publishedAt: daysAgo(1),
      featured: true,
      readingMinutes: 2,
    },
  ]

  for (const { categorySlug, ...post } of posts) {
    await prisma.post.upsert({
      where: { slug: post.slug },
      create: { ...post, categoryId: byCategory[categorySlug], status: 'PUBLISHED' },
      update: { ...post, categoryId: byCategory[categorySlug] },
    })
  }

  // --- Not seeded ---
  //
  // Events, albums, publications and vacancies are left empty on purpose.
  //
  //   Events      — a dated event that never happened is a lie with a calendar
  //                 entry attached.
  //   Albums      — the four real ones are built from the photographs in
  //                 content/archive by `npm run db:import-archive`.
  //   Publications— an annual report that does not exist cannot be linked to a
  //                 file, and a broken download on a transparency page is
  //                 worse than an empty section.
  //   Vacancies   — people apply to these.
  //
  // The admin has a form for each, and every listing renders an empty state
  // until there is something real to put in it.

  // --- FAQs ---
  const faqs = [
    {
      topic: 'GENERAL',
      order: 1,
      question: loc('Where do you work?', 'أين تعملون؟', 'Où intervenez-vous ?'),
      answer: html(
        'In the Bint Jbeil region of south Lebanon. Our centre was on Saf Al Hawa street, facing Byblos Bank, until it was destroyed in November 2024.',
      ),
    },
    {
      topic: 'GENERAL',
      order: 2,
      question: loc('What happened to your building?', 'ماذا حلّ بمبناكم؟', 'Qu’est-il arrivé à votre bâtiment ?'),
      answer: html(
        'It was destroyed during the war in November 2024. The photographs on our gallery pages show it before and after. Rebuilding it is a project in its own right; restarting the courses is not waiting for it.',
      ),
    },
    {
      topic: 'PROGRAMS',
      order: 1,
      question: loc('What does a course cost?', 'كم تكلّف الدورة؟', 'Combien coûte un cours ?'),
      answer: html('Nothing. No participant has ever paid a fee, and the certificates issued at the end are officially accredited.'),
    },
    {
      topic: 'PROGRAMS',
      order: 2,
      question: loc('Which subjects do you teach?', 'ما الاختصاصات التي تدرّسونها؟', 'Quelles matières enseignez-vous ?'),
      answer: html(
        'English, French, computing, accounting, nursing, hairdressing and nursery education — alongside practical workshops in sewing, pastry, food preserving and crafts.',
      ),
    },
    {
      topic: 'PROGRAMS',
      order: 3,
      question: loc('Who can enrol?', 'من يمكنه التسجيل؟', 'Qui peut s’inscrire ?'),
      answer: html(
        'Anyone in the region who wants to. We allocate places by need and by the order people apply, not by background, and courses run in the evening so that people already working can attend.',
      ),
    },
    {
      topic: 'VOLUNTEERING',
      order: 1,
      question: loc('Can I volunteer?', 'هل يمكنني التطوع؟', 'Puis-je être bénévole ?'),
      answer: html(
        'Yes. Teaching, workshop assistance and event work are all volunteer-run. Write to us through the contact form and say what you can offer and when.',
      ),
    },
    {
      topic: 'GOVERNANCE',
      order: 1,
      question: loc(
        'Are you politically or religiously affiliated?',
        'هل لديكم انتماء سياسي أو ديني؟',
        'Avez-vous une affiliation politique ou religieuse ?',
      ),
      answer: html(
        'No. Our courses are open to everyone in the region, and helping young people cross the divisions they inherit is one of the things we set out to do.',
      ),
    },
    {
      topic: 'GOVERNANCE',
      order: 2,
      question: loc(
        'How do I report a concern about your staff or volunteers?',
        'كيف أبلّغ عن مخاوف بشأن العاملين أو المتطوعين لديكم؟',
        'Comment signaler une préoccupation concernant votre équipe ?',
      ),
      answer: html(
        'Call +961 70 113081, or use the contact form on this site. Reports can be made anonymously.',
      ),
    },
  ]

  for (const faq of faqs) {
    const existing = await prisma.faq.findFirst({ where: { topic: faq.topic, order: faq.order } })
    if (existing) {
      await prisma.faq.update({ where: { id: existing.id }, data: faq })
    } else {
      await prisma.faq.create({ data: { ...faq, status: 'PUBLISHED' } })
    }
  }

  // --- Pages ---
  const pages = [
    {
      slug: 'privacy-policy',
      template: 'legal',
      order: 1,
      priority: 0.3,
      title: loc('Privacy policy', 'سياسة الخصوصية', 'Politique de confidentialité'),
      lead: loc('What we collect, why, and how long we keep it.', 'ما نجمعه ولماذا وإلى متى نحتفظ به.', 'Ce que nous collectons, pourquoi et pour combien de temps.'),
      body: html(
        'This policy covers humansduty.com and the data we hold about visitors, donors, volunteers and applicants.',
        '<strong>What we collect.</strong> Only what you give us: the contents of a form you submit, and a rotating, non-reversible hash used to count unique visits. We run no third-party analytics or advertising trackers.',
        '<strong>Cookies.</strong> Two, both first-party: one remembers your language, one your colour theme. Neither identifies you.',
        '<strong>Beneficiary data</strong> is held separately from this website, under our data protection procedure, and is never published or shared with donors in identifiable form.',
        '<strong>Retention.</strong> Contact messages are kept for two years, job applications for one year after a recruitment closes, volunteer records for the duration of the placement plus two years.',
        '<strong>Your rights.</strong> Write to info@humansduty.com to ask what we hold about you, to correct it, or to have it deleted.',
      ),
    },
    {
      slug: 'terms-of-use',
      template: 'legal',
      order: 2,
      priority: 0.3,
      title: loc('Terms of use', 'شروط الاستخدام', 'Conditions d’utilisation'),
      lead: loc('The terms governing use of this website.', 'الشروط التي تحكم استخدام هذا الموقع.', 'Les conditions régissant l’usage de ce site.'),
      body: html(
        'By using this website you accept these terms.',
        '<strong>Content.</strong> Text and photographs on this site are the property of Human’s Duty Association unless credited otherwise. You may quote and link freely with attribution; republication of photography requires written permission, because the people pictured consented to a specific use.',
        '<strong>Accuracy.</strong> We publish figures from our monitoring system and correct them publicly when they turn out to be wrong. We do not warrant that every page is current at every moment.',
        '<strong>Donations.</strong> Gifts made through this site are recorded as pledges and confirmed on receipt. Donations are not refundable once applied to programme delivery except where required by law.',
      ),
    },
    {
      slug: 'safeguarding-policy',
      template: 'legal',
      order: 3,
      priority: 0.5,
      title: loc('Safeguarding', 'سياسة الحماية', 'Sauvegarde'),
      lead: loc('Zero tolerance, an open reporting line, and an adviser outside the management chain.', 'عدم تسامح مطلق، خط إبلاغ مفتوح، ومستشارة خارج سلسلة الإدارة.', 'Tolérance zéro, une ligne de signalement ouverte et une conseillère hors de la chaîne hiérarchique.'),
      body: html(
        'Every person we work with — beneficiary, volunteer, staff member or visitor — has the right to be safe from exploitation, abuse and harassment.',
        '<strong>What we require.</strong> Every staff member and volunteer signs our code of conduct and completes safeguarding induction before any placement. No exceptions, including for short-term volunteers and consultants.',
        '<strong>How to report.</strong> Call +961 70 113081, or use the contact form on this site. Reports may be made anonymously.',
        '<strong>What happens next.</strong> Every report is acknowledged and assessed. Substantiated findings end the person’s involvement with us and, where a crime may have been committed, are referred to the authorities.',
      ),
    },
    {
      slug: 'complaints',
      template: 'legal',
      order: 4,
      priority: 0.4,
      title: loc('Complaints', 'الشكاوى', 'Réclamations'),
      lead: loc('If our work has failed you, we want to hear it directly.', 'إن أخفق عملنا في حقّك، نريد أن نسمع ذلك منك مباشرة.', 'Si notre action vous a fait défaut, nous voulons l’entendre directement.'),
      body: html(
        'Complaints can be made in person, by phone on +961 70 113081, by email to info@humansduty.com, or through the contact form on this site.',
        'We acknowledge every complaint and tell you what we intend to do about it. If you are not satisfied with the outcome, you may put it to the board.',
        'Complaints about safeguarding follow the route set out on our safeguarding page.',
      ),
    },
    {
      slug: 'charter',
      template: 'default',
      order: 5,
      priority: 0.6,
      title: loc('Our charter', 'ميثاقنا', 'Notre charte'),
      lead: loc('The commitments we hold ourselves to, and the ones we ask to be judged against.', 'الالتزامات التي نلزم أنفسنا بها ونطلب أن نُحاسب عليها.', 'Les engagements que nous prenons et sur lesquels nous acceptons d’être jugés.'),
      body: html(
        'Human’s Duty was founded on the conviction that responding to a neighbour in need is not generosity but obligation. That conviction produces five commitments.',
        '<strong>We answer to the town first.</strong> Before donors, before the board, before the press. Where those interests conflict, this is the tie-breaker.',
        '<strong>Nobody pays to learn.</strong> Every course we have ever run has been free, and it will stay that way. A fee turns education back into a thing you can be priced out of.',
        '<strong>We allocate by need alone.</strong> No sect, no politics, no family name. Helping young people cross the divisions they inherit is one of the reasons this organisation exists.',
        '<strong>We build local capacity rather than replacing it.</strong> The people who run our work live in the community it serves. Our aim in any programme is to become unnecessary.',
        '<strong>We publish what went wrong.</strong> An organisation that only publishes its successes is not being held to account by anyone, least of all itself.',
      ),
    },
  ]

  for (const page of pages) {
    await prisma.page.upsert({
      where: { slug: page.slug },
      create: { ...page, status: 'PUBLISHED' },
      update: page,
    })
  }

  console.log('  ✓ posts, FAQs, pages')
}

// --- Engagement records ----------------------------------------------------

async function seedEngagement() {
  const announcementMessage = loc(
    'Our centre in Bint Jbeil was destroyed in November 2024. Help us rebuild it — and restart the courses in the meantime.',
    'دُمّر مركزنا في بنت جبيل في تشرين الثاني ٢٠٢٤. ساعدونا على إعادة بنائه — وعلى استئناف الدورات في هذه الأثناء.',
    'Notre centre de Bint Jbeil a été détruit en novembre 2024. Aidez-nous à le reconstruire — et à reprendre les cours entre-temps.',
  )

  const existing = await prisma.announcement.findFirst({ where: { level: 'urgent' } })
  if (!existing) {
    await prisma.announcement.create({
      data: {
        message: announcementMessage,
        href: '/donate',
        linkLabel: loc('Give now', 'تبرّع الآن', 'Faire un don'),
        level: 'urgent',
        active: true,
        dismissible: true,
        // No end date: this one stops being true when the centre is rebuilt,
        // not on a date picked in advance.
      },
    })
  }

  console.log('  ✓ announcement')
}

// --- Navigation ------------------------------------------------------------

async function seedNavigation() {
  // Rebuilt from scratch each run: navigation is derived from this file, and
  // partial upserts would leave orphaned items behind after a rename.
  await prisma.navigationItem.deleteMany({})

  const tree: Array<{
    label: string
    href: string
    location: string
    description?: string
    children?: Array<{ label: string; href: string; description?: string }>
  }> = [
    {
      label: loc('About us', 'من نحن', 'À propos'),
      href: '/about',
      location: 'HEADER',
      children: [
        { label: loc('Who we are', 'من نحن', 'Qui sommes-nous'), href: '/about', description: loc('Mission, vision and values', 'الرسالة والرؤية والقيم', 'Mission, vision et valeurs') },
        { label: loc('Our story', 'قصتنا', 'Notre histoire'), href: '/about/story', description: loc('From a sports club in 2004 to an association', 'من نادٍ رياضي عام ٢٠٠٤ إلى جمعية', 'D’un club sportif en 2004 à une association') },
        { label: loc('Our people', 'فريقنا', 'Notre équipe'), href: '/about/team', description: loc('The people who run the courses', 'من يديرون الدورات', 'Celles et ceux qui animent les cours') },
        { label: loc('Governance', 'الحوكمة', 'Gouvernance'), href: '/about/governance', description: loc('How we are run, and how to complain', 'كيف نُدار، وكيف تُقدَّم الشكوى', 'Comment nous fonctionnons, et comment se plaindre') },
        { label: loc('Partners & donors', 'الشركاء والمانحون', 'Partenaires et bailleurs'), href: '/about/partners', description: loc('Everyone who funds or delivers our work', 'كل من يموّل عملنا أو ينفّذه', 'Tous ceux qui financent ou mettent en œuvre') },
      ],
    },
    {
      label: loc('Our work', 'عملنا', 'Nos actions'),
      href: '/programs',
      location: 'HEADER',
      children: [
        { label: loc('All programmes', 'جميع البرامج', 'Tous les programmes'), href: '/programs', description: loc('Education, youth and community awareness', 'التعليم والشباب والتوعية المجتمعية', 'Éducation, jeunesse et sensibilisation') },
        { label: loc('Projects', 'المشاريع', 'Projets'), href: '/projects', description: loc('The centre, and rebuilding it', 'المركز وإعادة بنائه', 'Le centre, et sa reconstruction') },
        { label: loc('Impact', 'الأثر', 'Impact'), href: '/impact', description: loc('What the work has added up to', 'ما بلغه العمل', 'Ce que le travail a produit') },
        { label: loc('Reports & publications', 'التقارير والمنشورات', 'Rapports et publications'), href: '/reports', description: loc('Annual reports, audits, policies, research', 'تقارير سنوية وتدقيق وسياسات وأبحاث', 'Rapports, audits, politiques, recherches') },
      ],
    },
    {
      label: loc('Newsroom', 'غرفة الأخبار', 'Salle de presse'),
      href: '/news',
      location: 'HEADER',
      children: [
        { label: loc('News', 'الأخبار', 'Actualités'), href: '/news' },
        { label: loc('Stories from the field', 'قصص من الميدان', 'Récits du terrain'), href: '/stories' },
        { label: loc('Events', 'الفعاليات', 'Événements'), href: '/events' },
        { label: loc('Gallery', 'معرض الصور', 'Galerie'), href: '/gallery' },
        { label: loc('Before and after', 'قبل وبعد', 'Avant et après'), href: '/gallery/before-after' },
        { label: loc('Video', 'فيديو', 'Vidéo'), href: '/gallery/videos' },
      ],
    },
    {
      label: loc('Get involved', 'شارك معنا', 'S’engager'),
      href: '/get-involved',
      location: 'HEADER',
      children: [
        { label: loc('Volunteer', 'التطوع', 'Bénévolat'), href: '/get-involved/volunteer', description: loc('Teach a course, run a workshop, help at an event', 'علّم دورة، أدر ورشة، ساعد في مناسبة', 'Enseigner un cours, animer un atelier, aider lors d’un événement') },
        { label: loc('Careers', 'الوظائف', 'Carrières'), href: '/get-involved/careers', description: loc('Open positions and consultancies', 'شواغر واستشارات', 'Postes ouverts et consultances') },
        { label: loc('Partner with us', 'كن شريكاً', 'Devenir partenaire'), href: '/get-involved/partner', description: loc('Institutional, corporate and academic', 'مؤسسي وشركات وأكاديمي', 'Institutionnel, entreprise et académique') },
      ],
    },
    { label: loc('Contact', 'اتصل بنا', 'Contact'), href: '/contact', location: 'HEADER' },

    // Footer columns
    { label: loc('Education', 'التعليم', 'Éducation'), href: '/programs/education', location: 'FOOTER_PROGRAMS' },
    { label: loc('Youth development', 'تنمية الشباب', 'Développement de la jeunesse'), href: '/programs/youth-development', location: 'FOOTER_PROGRAMS' },
    { label: loc('Community awareness', 'التوعية المجتمعية', 'Sensibilisation communautaire'), href: '/programs/community-awareness', location: 'FOOTER_PROGRAMS' },
    { label: loc('The centre', 'المركز', 'Le centre'), href: '/projects/the-bint-jbeil-centre', location: 'FOOTER_PROGRAMS' },

    { label: loc('Who we are', 'من نحن', 'Qui sommes-nous'), href: '/about', location: 'FOOTER_ABOUT' },
    { label: loc('Our story', 'قصتنا', 'Notre histoire'), href: '/about/story', location: 'FOOTER_ABOUT' },
    { label: loc('Our people', 'فريقنا', 'Notre équipe'), href: '/about/team', location: 'FOOTER_ABOUT' },
    { label: loc('Governance', 'الحوكمة', 'Gouvernance'), href: '/about/governance', location: 'FOOTER_ABOUT' },
    { label: loc('Impact', 'الأثر', 'Impact'), href: '/impact', location: 'FOOTER_ABOUT' },
    { label: loc('FAQ', 'الأسئلة الشائعة', 'FAQ'), href: '/faq', location: 'FOOTER_ABOUT' },

    { label: loc('Donate', 'تبرّع', 'Faire un don'), href: '/donate', location: 'FOOTER_ENGAGE' },
    { label: loc('Volunteer', 'التطوع', 'Bénévolat'), href: '/get-involved/volunteer', location: 'FOOTER_ENGAGE' },
    { label: loc('Careers', 'الوظائف', 'Carrières'), href: '/get-involved/careers', location: 'FOOTER_ENGAGE' },
    { label: loc('Partner with us', 'كن شريكاً', 'Devenir partenaire'), href: '/get-involved/partner', location: 'FOOTER_ENGAGE' },
    { label: loc('Contact', 'اتصل بنا', 'Contact'), href: '/contact', location: 'FOOTER_ENGAGE' },

    { label: loc('Privacy policy', 'سياسة الخصوصية', 'Confidentialité'), href: '/privacy-policy', location: 'LEGAL' },
    { label: loc('Terms of use', 'شروط الاستخدام', 'Conditions d’utilisation'), href: '/terms-of-use', location: 'LEGAL' },
    { label: loc('Safeguarding', 'سياسة الحماية', 'Sauvegarde'), href: '/safeguarding-policy', location: 'LEGAL' },
    { label: loc('Complaints', 'الشكاوى', 'Réclamations'), href: '/complaints', location: 'LEGAL' },
  ]

  for (const [index, item] of tree.entries()) {
    const parent = await prisma.navigationItem.create({
      data: {
        label: item.label,
        href: item.href,
        location: item.location,
        description: item.description,
        order: index,
      },
    })

    for (const [childIndex, child] of (item.children ?? []).entries()) {
      await prisma.navigationItem.create({
        data: {
          label: child.label,
          href: child.href,
          description: child.description,
          location: item.location,
          parentId: parent.id,
          order: childIndex,
        },
      })
    }
  }

  console.log('  ✓ navigation')
}

main()
  .catch((error) => {
    console.error('\n✗ Seed failed:\n', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
