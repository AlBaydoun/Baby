/* eslint-disable no-console */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

/**
 * Seed script.
 *
 * Produces a complete, believable site: six programmes, projects across all
 * eight governorates, a newsroom, events, staff, partners, publications,
 * vacancies and the navigation that ties them together. Everything is written
 * in English, Arabic and French so the language switcher has real content
 * behind it rather than fallbacks.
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

  const editor = await prisma.user.upsert({
    where: { email: 'newsroom@humansduty.com' },
    create: {
      email: 'newsroom@humansduty.com',
      name: 'Rana Khoury',
      passwordHash,
      role: 'EDITOR',
      mustChangePassword: true,
      jobTitle: loc('Communications Lead', 'مسؤولة التواصل', 'Responsable communication'),
      bio: loc(
        'Rana coordinates the newsroom and field reporting from Beirut, and has documented the association’s work since the 2020 port explosion.',
        'تنسّق رنا غرفة الأخبار والتقارير الميدانية من بيروت، وتوثّق عمل الجمعية منذ انفجار المرفأ عام ٢٠٢٠.',
        'Rana coordonne la salle de presse et les reportages de terrain depuis Beyrouth ; elle documente le travail de l’association depuis l’explosion du port en 2020.',
      ),
    },
    update: {},
  })
  console.log('  ✓ users')

  // ====================================================== Categories =======
  const categories = [
    { slug: 'emergency-response', name: loc('Emergency response', 'الاستجابة الطارئة', 'Réponse d’urgence'), color: '#B94D1D' },
    { slug: 'education', name: loc('Education', 'التعليم', 'Éducation'), color: '#2C664D' },
    { slug: 'health', name: loc('Health', 'الصحة', 'Santé'), color: '#21513E' },
    { slug: 'field-notes', name: loc('Field notes', 'ملاحظات ميدانية', 'Notes de terrain'), color: '#D4622A' },
    { slug: 'governance', name: loc('Governance', 'الحوكمة', 'Gouvernance'), color: '#163D2F' },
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
  const programSeeds = [
    {
      slug: 'emergency-relief',
      icon: 'relief',
      color: '#B94D1D',
      title: loc('Emergency relief', 'الإغاثة الطارئة', 'Aide d’urgence'),
      tagline: loc(
        'On the ground within seventy-two hours',
        'على الأرض خلال ٧٢ ساعة',
        'Sur le terrain en soixante-douze heures',
      ),
      summary: loc(
        'Rapid response to displacement, explosions, fires and winter storms — cash assistance, hot meals, blankets and shelter kits delivered by volunteers who live where the crisis is.',
        'استجابة سريعة للنزوح والانفجارات والحرائق والعواصف الشتوية — مساعدات نقدية ووجبات ساخنة وبطانيات وحقائب إيواء يوزّعها متطوعون يعيشون حيث تقع الأزمة.',
        'Réponse rapide aux déplacements, explosions, incendies et tempêtes hivernales — aide en espèces, repas chauds, couvertures et kits d’abri distribués par des bénévoles du quartier.',
      ),
      body: html(
        'When a building collapses in Tripoli or a settlement floods in the Beqaa, the first hours decide how much of a family’s life can be salvaged. Our emergency roster of 240 trained volunteers can reach any Lebanese governorate within seventy-two hours, carrying pre-positioned stock from warehouses in Beirut, Zahle and Tyre.',
        'We lead with cash where markets function — it is faster, cheaper to deliver, and lets a family buy what it actually needs rather than what we guessed. In-kind distribution is reserved for places where the shops are closed or the roads are cut.',
        'Every response is followed by a post-distribution monitoring visit within three weeks, and the findings are published in our annual report whether or not they are flattering.',
      ),
      highlights: list([
        { label: { en: 'People reached in the last year', ar: 'المستفيدون خلال العام الماضي', fr: 'Personnes atteintes l’an dernier' }, value: '31,400' },
        { label: { en: 'Average response time', ar: 'متوسط زمن الاستجابة', fr: 'Délai moyen d’intervention' }, value: '41', unit: 'hours' },
        { label: { en: 'Cash transferred', ar: 'المساعدات النقدية', fr: 'Aide en espèces versée' }, value: '$1.2M' },
      ]),
      sdgs: list([1, 2, 11]),
      order: 1,
      featured: true,
    },
    {
      slug: 'food-security',
      icon: 'food',
      color: '#D4622A',
      title: loc('Food security', 'الأمن الغذائي', 'Sécurité alimentaire'),
      tagline: loc('A hot meal, then a way to cook one', 'وجبة ساخنة، ثم وسيلة لطهيها', 'Un repas chaud, puis les moyens de le préparer'),
      summary: loc(
        'Community kitchens, monthly food parcels and kitchen-garden training in the Beqaa and Akkar, designed to move families from receiving food to producing it.',
        'مطابخ مجتمعية وحصص غذائية شهرية وتدريب على حدائق المنازل في البقاع وعكار، بهدف الانتقال بالعائلات من تلقّي الغذاء إلى إنتاجه.',
        'Cuisines communautaires, colis alimentaires mensuels et formation au potager dans la Békaa et l’Akkar, pour faire passer les familles de la réception à la production.',
      ),
      body: html(
        'Two in three households we assess report skipping meals. Our response runs on two tracks at once: immediate calories through community kitchens and monthly parcels, and a slower track that gives households the means to grow and preserve their own food.',
        'The community kitchens are run by women from the same neighbourhoods, paid a daily wage. That is deliberate — the kitchen is both a food programme and a livelihoods programme, and the wage stays in the local economy.',
        'Kitchen-garden training pairs seeds, tools and drip irrigation with eight weeks of practical instruction. Households that complete it report an average 22% reduction in monthly food spending.',
      ),
      highlights: list([
        { label: { en: 'Meals served', ar: 'الوجبات المقدَّمة', fr: 'Repas servis' }, value: '486,000' },
        { label: { en: 'Food parcels distributed', ar: 'الحصص الغذائية', fr: 'Colis distribués' }, value: '19,200' },
        { label: { en: 'Kitchen gardens established', ar: 'حدائق منزلية', fr: 'Potagers créés' }, value: '640' },
      ]),
      sdgs: list([1, 2, 12]),
      order: 2,
      featured: true,
    },
    {
      slug: 'education',
      icon: 'education',
      color: '#2C664D',
      title: loc('Education', 'التعليم', 'Éducation'),
      tagline: loc('No child out of school for the price of a bus fare', 'لا طفل خارج المدرسة بسبب أجرة باص', 'Aucun enfant déscolarisé faute de transport'),
      summary: loc(
        'Tuition support, transport, remedial classes and accelerated learning for Lebanese and refugee children who have fallen out of the school system.',
        'دعم الأقساط والنقل وصفوف الدعم والتعليم المكثّف للأطفال اللبنانيين واللاجئين الذين تسرّبوا من المدرسة.',
        'Frais de scolarité, transport, cours de soutien et apprentissage accéléré pour les enfants libanais et réfugiés sortis du système scolaire.',
      ),
      body: html(
        'The barriers that keep a child out of a Lebanese classroom are rarely dramatic. They are a bus fare, a missing stationery kit, two years of lost schooling that make a nine-year-old too old for the grade they belong in.',
        'We work on all three. Tuition and transport support removes the immediate cost. Remedial classes in our four learning centres close the gap for children who are behind. Accelerated learning programmes give over-age children a route back into a formal grade rather than a permanent alternative to one.',
        'Every child enrolled is tracked for two academic years after we stop paying, because the number that matters is not enrolment — it is whether they are still there in year three.',
      ),
      highlights: list([
        { label: { en: 'Children enrolled or re-enrolled', ar: 'أطفال مسجَّلون أو أُعيد تسجيلهم', fr: 'Enfants (ré)inscrits' }, value: '4,180' },
        { label: { en: 'Retention after two years', ar: 'نسبة الاستمرار بعد سنتين', fr: 'Maintien après deux ans' }, value: '87', unit: '%' },
        { label: { en: 'Learning centres', ar: 'مراكز تعلّم', fr: 'Centres d’apprentissage' }, value: '4' },
      ]),
      sdgs: list([4, 10]),
      order: 3,
      featured: true,
    },
    {
      slug: 'health',
      icon: 'health',
      color: '#21513E',
      title: loc('Health & wellbeing', 'الصحة والعافية', 'Santé et bien-être'),
      tagline: loc('Care that reaches the village, not the other way round', 'رعاية تصل إلى القرية لا العكس', 'Des soins qui vont au village, et non l’inverse'),
      summary: loc(
        'Mobile clinics, chronic-disease medication, maternal health and psychosocial support in areas where the nearest functioning hospital is an hour and a fare away.',
        'عيادات متنقلة وأدوية للأمراض المزمنة وصحة الأم والدعم النفسي الاجتماعي في مناطق يبعد فيها أقرب مستشفى عامل ساعة وأجرة نقل.',
        'Cliniques mobiles, traitements des maladies chroniques, santé maternelle et soutien psychosocial là où l’hôpital le plus proche est à une heure et un trajet payant.',
      ),
      body: html(
        'Lebanon’s health system did not collapse evenly. In Akkar and the northern Beqaa, a consultation that costs nothing in principle costs an hour of travel and a fare a household cannot spare in practice.',
        'Two mobile clinics run a fixed weekly circuit of eleven villages, staffed by a doctor, a nurse and a community health worker from the area. They carry three months of chronic-disease medication, antenatal care and a referral pathway to partner hospitals for anything they cannot treat.',
        'Psychosocial support runs alongside, not after. Group sessions for mothers and structured play for children are part of the same visit — separating them means most people attend neither.',
      ),
      highlights: list([
        { label: { en: 'Consultations', ar: 'استشارات طبية', fr: 'Consultations' }, value: '27,600' },
        { label: { en: 'Patients on chronic medication', ar: 'مرضى مزمنون يتلقون الدواء', fr: 'Patients sous traitement chronique' }, value: '2,340' },
        { label: { en: 'Villages on the clinic circuit', ar: 'قرى ضمن جولة العيادة', fr: 'Villages desservis' }, value: '11' },
      ]),
      sdgs: list([3, 5]),
      order: 4,
      featured: true,
    },
    {
      slug: 'shelter',
      icon: 'shelter',
      color: '#7E705C',
      title: loc('Shelter & rehabilitation', 'المأوى وإعادة التأهيل', 'Abri et réhabilitation'),
      tagline: loc('A roof that holds through February', 'سقف يصمد حتى شباط', 'Un toit qui tient jusqu’en février'),
      summary: loc(
        'Emergency repairs, winterisation and rehabilitation of substandard housing across Beirut, Tripoli and the informal settlements of the Beqaa.',
        'إصلاحات طارئة وتجهيز شتوي وإعادة تأهيل مساكن دون المستوى في بيروت وطرابلس والمخيمات غير الرسمية في البقاع.',
        'Réparations d’urgence, hivernage et réhabilitation de logements insalubres à Beyrouth, Tripoli et dans les campements informels de la Békaa.',
      ),
      body: html(
        'A shelter programme in Lebanon is mostly a plumbing, glazing and roofing programme. Families are not usually homeless; they are living in a flat with no window glass, a leaking roof and a bathroom that has not drained since the summer.',
        'We work with local contractors and pay local rates, which keeps money in the neighbourhood and gets the work done faster than importing a crew. Every rehabilitation includes a security-of-tenure agreement with the landlord: a minimum twelve-month rent freeze in exchange for the improvement.',
        'Winterisation runs from October: sealing, insulation, heaters and fuel vouchers, prioritised by an assessment that weights households with infants, older people and anyone with a respiratory condition.',
      ),
      highlights: list([
        { label: { en: 'Homes rehabilitated', ar: 'منازل أُعيد تأهيلها', fr: 'Logements réhabilités' }, value: '1,120' },
        { label: { en: 'Winterisation kits', ar: 'حقائب التدفئة', fr: 'Kits d’hivernage' }, value: '3,600' },
        { label: { en: 'Average tenure secured', ar: 'متوسط ضمان السكن', fr: 'Durée moyenne de bail sécurisé' }, value: '14', unit: 'months' },
      ]),
      sdgs: list([1, 11]),
      order: 5,
      featured: true,
    },
    {
      slug: 'livelihoods',
      icon: 'livelihood',
      color: '#163D2F',
      title: loc('Livelihoods', 'سبل العيش', 'Moyens de subsistance'),
      tagline: loc('The last programme a family needs from us', 'آخر برنامج تحتاجه العائلة منا', 'Le dernier programme dont une famille a besoin'),
      summary: loc(
        'Vocational training, small-business grants and job placement — the work that lets a household stop depending on assistance altogether.',
        'تدريب مهني ومنح للمشاريع الصغيرة وتوظيف — العمل الذي يتيح للأسرة الاستغناء عن المساعدة نهائياً.',
        'Formation professionnelle, subventions aux micro-entreprises et placement — de quoi permettre à un foyer de se passer d’aide.',
      ),
      body: html(
        'Every other programme we run is a bridge. This one is the far bank. Vocational training in trades with actual demand — electrical work, tailoring, phone repair, agricultural processing — is paired with a toolkit grant and six months of mentoring.',
        'Small-business grants average $1,400 and are matched to a business plan developed with the applicant, not for them. We fund roughly one in three applications; the rest are given feedback and invited to reapply in the next cycle.',
        'Eighteen months after a grant, 61% of the businesses are still trading. That number is lower than we would like to print, and it is the number we use.',
      ),
      highlights: list([
        { label: { en: 'People trained', ar: 'متدرّبون', fr: 'Personnes formées' }, value: '890' },
        { label: { en: 'Businesses funded', ar: 'مشاريع ممولة', fr: 'Entreprises financées' }, value: '212' },
        { label: { en: 'Still trading after 18 months', ar: 'مستمرة بعد ١٨ شهراً', fr: 'Actives après 18 mois' }, value: '61', unit: '%' },
      ]),
      sdgs: list([1, 8, 5]),
      order: 6,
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
  const projectSeeds = [
    {
      slug: 'akkar-winter-response-2024',
      programSlug: 'emergency-relief',
      title: loc('Akkar winter response', 'الاستجابة الشتوية في عكار', 'Réponse hivernale à l’Akkar'),
      summary: loc(
        'Fuel, heaters, insulation and blankets for 2,400 households across 18 villages in Lebanon’s poorest governorate.',
        'مازوت ومدافئ وعزل وبطانيات لـ٢٤٠٠ أسرة في ١٨ قرية في أفقر محافظات لبنان.',
        'Combustible, chauffages, isolation et couvertures pour 2 400 foyers dans 18 villages du gouvernorat le plus pauvre du Liban.',
      ),
      body: html(
        'Akkar sits above 700 metres in places and receives the country’s heaviest snowfall, in the governorate with the lowest household income. Winter is not a discomfort there; it is the season when respiratory admissions triple.',
        'This response combines fuel vouchers redeemable at seven local suppliers, sealed-window kits installed by trained local labour, and blanket and mattress distribution prioritised for households with infants and older members.',
        'Distribution ran through village committees rather than a central point, which cut the average distance a household travelled to collect from 9km to under 2km.',
      ),
      phase: 'ONGOING',
      startDate: daysAgo(120),
      endDate: daysFromNow(60),
      budget: 340_000,
      beneficiaries: 12_400,
      governorate: 'AKKAR',
      district: 'Halba',
      latitude: 34.5386,
      longitude: 36.0806,
      donorNames: list(['UNHCR', 'Caritas Lebanon', 'Private donors']),
      sdgs: list([1, 11]),
      outcomes: list([
        { label: { en: 'Households reached', ar: 'أسر مستفيدة', fr: 'Foyers atteints' }, value: '2,400' },
        { label: { en: 'Villages covered', ar: 'قرى مشمولة', fr: 'Villages couverts' }, value: '18' },
        { label: { en: 'Windows sealed', ar: 'نوافذ معزولة', fr: 'Fenêtres calfeutrées' }, value: '5,100' },
      ]),
      featured: true,
      order: 1,
    },
    {
      slug: 'beirut-learning-centre',
      programSlug: 'education',
      title: loc('Beirut learning centre', 'مركز التعلّم في بيروت', 'Centre d’apprentissage de Beyrouth'),
      summary: loc(
        'A year-round remedial and accelerated learning centre in Bourj Hammoud serving 620 children in two shifts.',
        'مركز للدعم الدراسي والتعليم المكثّف يعمل طوال العام في برج حمود ويخدم ٦٢٠ طفلاً على فترتين.',
        'Un centre de soutien et d’apprentissage accéléré à Bourj Hammoud accueillant 620 enfants en deux services.',
      ),
      body: html(
        'Bourj Hammoud packs Lebanese, Armenian, Syrian and Palestinian families into one of the densest square kilometres in the country. Its public schools run double shifts and are still full.',
        'The centre operates on the shift the schools cannot: mornings for children enrolled in the afternoon shift, afternoons for the morning cohort. Classes are capped at eighteen. Teachers are recruited locally and paid at the public-sector rate.',
        'Alongside the classroom work, a caseworker follows each child’s enrolment status with their school — the single intervention that most reliably keeps a child registered.',
      ),
      phase: 'ONGOING',
      startDate: daysAgo(700),
      budget: 210_000,
      beneficiaries: 620,
      governorate: 'BEIRUT',
      district: 'Bourj Hammoud',
      latitude: 33.8938,
      longitude: 35.5442,
      donorNames: list(['UNICEF', 'Diaspora giving circle']),
      sdgs: list([4, 10]),
      outcomes: list([
        { label: { en: 'Children enrolled', ar: 'أطفال مسجَّلون', fr: 'Enfants inscrits' }, value: '620' },
        { label: { en: 'Returned to formal school', ar: 'عادوا إلى التعليم النظامي', fr: 'Retour à l’école formelle' }, value: '412' },
      ]),
      featured: true,
      order: 2,
    },
    {
      slug: 'bekaa-mobile-clinic',
      programSlug: 'health',
      title: loc('Beqaa mobile clinic', 'العيادة المتنقلة في البقاع', 'Clinique mobile de la Békaa'),
      summary: loc(
        'A weekly circuit of eleven villages and settlements between Zahle and Baalbek, with a doctor, nurse and community health worker.',
        'جولة أسبوعية تشمل إحدى عشرة قرية ومخيماً بين زحلة وبعلبك، مع طبيب وممرضة وعامل صحة مجتمعية.',
        'Une tournée hebdomadaire de onze villages et campements entre Zahlé et Baalbek, avec médecin, infirmière et agent de santé communautaire.',
      ),
      body: html(
        'The clinic is a converted van, a fixed schedule and eleven communities that know exactly which day it arrives. Predictability turns out to matter more than capacity: attendance rose 40% once the circuit stopped changing week to week.',
        'It carries three months of chronic-disease medication, antenatal care, childhood vaccination coordination with the Ministry of Public Health, and a referral pathway to two partner hospitals.',
        'Community health workers are recruited from the villages themselves and do the follow-up between visits — the part of primary care that a mobile clinic otherwise cannot provide.',
      ),
      phase: 'ONGOING',
      startDate: daysAgo(420),
      budget: 165_000,
      beneficiaries: 8_900,
      governorate: 'BEKAA',
      district: 'Zahle',
      latitude: 33.8463,
      longitude: 35.9019,
      donorNames: list(['WHO Lebanon', 'Médecins du Monde']),
      sdgs: list([3, 5]),
      outcomes: list([
        { label: { en: 'Consultations', ar: 'استشارات', fr: 'Consultations' }, value: '27,600' },
        { label: { en: 'Antenatal visits', ar: 'زيارات ما قبل الولادة', fr: 'Visites prénatales' }, value: '1,840' },
      ]),
      featured: true,
      order: 3,
    },
    {
      slug: 'tripoli-shelter-rehabilitation',
      programSlug: 'shelter',
      title: loc('Tripoli shelter rehabilitation', 'إعادة تأهيل المساكن في طرابلس', 'Réhabilitation de logements à Tripoli'),
      summary: loc(
        'Structural and sanitary repairs to 380 substandard flats in Bab al-Tabbaneh and Jabal Mohsen, with a twelve-month rent freeze.',
        'إصلاحات إنشائية وصحية لـ٣٨٠ شقة دون المستوى في باب التبانة وجبل محسن، مع تجميد الإيجار لاثني عشر شهراً.',
        'Réparations structurelles et sanitaires de 380 logements insalubres à Bab al-Tabbaneh et Jabal Mohsen, avec gel des loyers sur douze mois.',
      ),
      body: html(
        'Tripoli holds some of the poorest urban districts on the Mediterranean. The housing stock is old, densely occupied and, in places, structurally unsound.',
        'Work is scoped by an engineer, carried out by local contractors on local rates, and signed off by both the tenant and the landlord. The landlord agreement — twelve months of frozen rent in exchange for the improvement — is what stops a rehabilitation becoming a reason to raise the rent and evict.',
        'Priority goes to households with children under five, and to flats where the sanitary situation presents an immediate health risk.',
      ),
      phase: 'ONGOING',
      startDate: daysAgo(200),
      endDate: daysFromNow(160),
      budget: 420_000,
      beneficiaries: 1_900,
      governorate: 'NORTH',
      district: 'Tripoli',
      latitude: 34.4367,
      longitude: 35.8497,
      donorNames: list(['Norwegian Refugee Council', 'EU Madad Fund']),
      sdgs: list([1, 11]),
      outcomes: list([
        { label: { en: 'Flats rehabilitated', ar: 'شقق أُعيد تأهيلها', fr: 'Logements réhabilités' }, value: '380' },
        { label: { en: 'Tenure agreements signed', ar: 'اتفاقيات سكن موقّعة', fr: 'Accords de bail signés' }, value: '380' },
      ]),
      order: 4,
    },
    {
      slug: 'south-womens-cooperative',
      programSlug: 'livelihoods',
      title: loc('Southern women’s food cooperative', 'تعاونية النساء الغذائية في الجنوب', 'Coopérative alimentaire des femmes du Sud'),
      summary: loc(
        'A mouneh production cooperative of 64 women in Nabatieh, from training and equipment to a route to market.',
        'تعاونية لإنتاج المونة تضم ٦٤ امرأة في النبطية، من التدريب والتجهيز إلى الوصول إلى السوق.',
        'Une coopérative de production de mouneh réunissant 64 femmes à Nabatieh, de la formation à l’accès au marché.',
      ),
      body: html(
        'Mouneh — the preserved foods of a Lebanese pantry — is a skill most households in the south already hold. What they lacked was food-safety certification, equipment beyond a home kitchen, and a buyer.',
        'The cooperative provides all three: a certified production kitchen, training to national food-safety standards, and supply agreements with four Beirut retailers and two diaspora distributors.',
        'Members hold shares in the cooperative and elect its board. The association’s role ends when the cooperative is trading at break-even, which the current projection puts eleven months out.',
      ),
      phase: 'ONGOING',
      startDate: daysAgo(300),
      budget: 128_000,
      beneficiaries: 64,
      governorate: 'NABATIEH',
      district: 'Nabatieh',
      latitude: 33.3789,
      longitude: 35.4839,
      donorNames: list(['UN Women', 'Lebanese diaspora fund']),
      sdgs: list([5, 8, 2]),
      outcomes: list([
        { label: { en: 'Cooperative members', ar: 'عضوات التعاونية', fr: 'Membres de la coopérative' }, value: '64' },
        { label: { en: 'Average monthly income', ar: 'متوسط الدخل الشهري', fr: 'Revenu mensuel moyen' }, value: '$310' },
      ]),
      order: 5,
    },
    {
      slug: 'mount-lebanon-community-kitchens',
      programSlug: 'food-security',
      title: loc('Mount Lebanon community kitchens', 'المطابخ المجتمعية في جبل لبنان', 'Cuisines communautaires du Mont-Liban'),
      summary: loc(
        'Three kitchens in Aley, Chouf and Metn serving 1,800 hot meals a day, staffed and run by women from the same towns.',
        'ثلاثة مطابخ في عاليه والشوف والمتن تقدّم ١٨٠٠ وجبة ساخنة يومياً، تديرها نساء من البلدات نفسها.',
        'Trois cuisines à Aley, au Chouf et au Metn servant 1 800 repas chauds par jour, tenues par des femmes des mêmes localités.',
      ),
      body: html(
        'The kitchens started during the 2021 fuel crisis as a stopgap and did not close, because the need did not either.',
        'Each kitchen employs eleven women on a daily wage and sources produce from farms within thirty kilometres. Meals go to households identified by municipal social workers, to two schools, and to anyone who arrives at the door — the last category is deliberate and unrationed.',
        'Running cost per meal, including wages and fuel, is $1.12.',
      ),
      phase: 'ONGOING',
      startDate: daysAgo(900),
      budget: 295_000,
      beneficiaries: 14_600,
      governorate: 'MOUNT_LEBANON',
      district: 'Aley',
      latitude: 33.8,
      longitude: 35.6,
      donorNames: list(['World Food Programme', 'Municipal partnerships']),
      sdgs: list([2, 8]),
      outcomes: list([
        { label: { en: 'Meals per day', ar: 'وجبات يومياً', fr: 'Repas par jour' }, value: '1,800' },
        { label: { en: 'Women employed', ar: 'نساء موظفات', fr: 'Femmes employées' }, value: '33' },
        { label: { en: 'Cost per meal', ar: 'كلفة الوجبة', fr: 'Coût par repas' }, value: '$1.12' },
      ]),
      order: 6,
    },
    {
      slug: 'baalbek-hermel-water-access',
      programSlug: 'emergency-relief',
      title: loc('Baalbek-Hermel water access', 'الوصول إلى المياه في بعلبك الهرمل', 'Accès à l’eau à Baalbek-Hermel'),
      summary: loc(
        'Borehole rehabilitation and household filtration for 900 families in villages where the network has not run reliably since 2019.',
        'إعادة تأهيل آبار وفلاتر منزلية لـ٩٠٠ عائلة في قرى لم تعمل فيها الشبكة بانتظام منذ ٢٠١٩.',
        'Réhabilitation de forages et filtration domestique pour 900 familles dans des villages sans réseau fiable depuis 2019.',
      ),
      body: html(
        'Power cuts stopped the pumps; the pumps stopped, and the network followed. Villages in Hermel have been buying tanker water at three times the tariff ever since.',
        'The project rehabilitated four boreholes with solar pumping, so supply no longer depends on a grid that is not coming back, and distributed household filtration units with replacement cartridges for eighteen months.',
        'Water committees elected in each village hold the maintenance budget and the spare parts. The engineering was the easy half.',
      ),
      phase: 'COMPLETED',
      startDate: daysAgo(560),
      endDate: daysAgo(90),
      budget: 186_000,
      beneficiaries: 4_500,
      governorate: 'BAALBEK_HERMEL',
      district: 'Hermel',
      latitude: 34.0058,
      longitude: 36.2181,
      donorNames: list(['Swiss Agency for Development', 'Private foundation']),
      sdgs: list([6, 7]),
      outcomes: list([
        { label: { en: 'Boreholes rehabilitated', ar: 'آبار أُعيد تأهيلها', fr: 'Forages réhabilités' }, value: '4' },
        { label: { en: 'Households with filtration', ar: 'أسر لديها فلاتر', fr: 'Foyers équipés de filtres' }, value: '900' },
      ]),
      order: 7,
    },
    {
      slug: 'south-lebanon-emergency-displacement',
      programSlug: 'emergency-relief',
      title: loc('South Lebanon displacement response', 'استجابة النزوح في جنوب لبنان', 'Réponse au déplacement au Liban-Sud'),
      summary: loc(
        'Cash assistance, mattresses and psychosocial first aid for families displaced from border villages to collective shelters in Tyre and Saida.',
        'مساعدات نقدية وفرش ودعم نفسي أولي للعائلات النازحة من القرى الحدودية إلى مراكز الإيواء في صور وصيدا.',
        'Aide en espèces, matelas et premiers secours psychologiques pour les familles déplacées des villages frontaliers vers les abris collectifs de Tyr et Saïda.',
      ),
      body: html(
        'Displacement from the southern border villages moved fast and in stages, with families relocating two and three times. A registration system tied to a location does not work under those conditions.',
        'We registered households rather than shelters, which meant assistance followed the family when it moved rather than lapsing at the door of a shelter they had left.',
        'Psychosocial first aid was delivered by teams trained to work in collective settings where privacy is impossible — a different discipline from clinic-based counselling, and one we had to build.',
      ),
      phase: 'ONGOING',
      startDate: daysAgo(150),
      budget: 275_000,
      beneficiaries: 6_800,
      governorate: 'SOUTH',
      district: 'Tyre',
      latitude: 33.2704,
      longitude: 35.2038,
      donorNames: list(['OCHA Lebanon Humanitarian Fund', 'Emergency appeal donors']),
      sdgs: list([1, 3, 16]),
      outcomes: list([
        { label: { en: 'Households registered', ar: 'أسر مسجّلة', fr: 'Foyers enregistrés' }, value: '1,360' },
        { label: { en: 'Cash disbursed', ar: 'مساعدات نقدية', fr: 'Aide versée' }, value: '$418,000' },
      ]),
      featured: true,
      order: 8,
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
  const metrics = [
    { key: 'people-reached', group: 'HEADLINE', value: 84_600, order: 1, label: loc('People reached', 'المستفيدون', 'Personnes atteintes'), unit: 'in the last financial year', note: loc('Individuals, not services — a family receiving food and healthcare is counted once.', 'أفراد لا خدمات — العائلة التي تتلقى غذاءً ورعاية صحية تُحصى مرة واحدة.', 'Des personnes, pas des services : une famille recevant nourriture et soins est comptée une fois.') },
    { key: 'governorates', group: 'HEADLINE', value: 8, order: 2, label: loc('Governorates', 'المحافظات', 'Gouvernorats'), unit: 'all of Lebanon' },
    { key: 'volunteers', group: 'HEADLINE', value: 740, order: 3, label: loc('Active volunteers', 'متطوعون ناشطون', 'Bénévoles actifs'), unit: 'trained and inducted' },
    { key: 'programme-spend', group: 'HEADLINE', value: 92, suffix: '%', order: 4, label: loc('Reaches programmes', 'يصل إلى البرامج', 'Va aux programmes'), unit: 'of every dollar' },
    { key: 'meals', group: 'PROGRAM', value: 486_000, order: 1, label: loc('Meals served', 'وجبات مقدَّمة', 'Repas servis') },
    { key: 'children-school', group: 'PROGRAM', value: 4_180, order: 2, label: loc('Children in school', 'أطفال في المدرسة', 'Enfants scolarisés') },
    { key: 'consultations', group: 'PROGRAM', value: 27_600, order: 3, label: loc('Medical consultations', 'استشارات طبية', 'Consultations médicales') },
    { key: 'homes-repaired', group: 'PROGRAM', value: 1_120, order: 4, label: loc('Homes repaired', 'منازل مُصلَحة', 'Logements réparés') },
    { key: 'businesses', group: 'PROGRAM', value: 212, order: 5, label: loc('Businesses funded', 'مشاريع ممولة', 'Entreprises financées') },
    { key: 'cash-transferred', group: 'PROGRAM', value: 1_200_000, prefix: '$', order: 6, label: loc('Cash transferred', 'مساعدات نقدية', 'Aide en espèces versée') },
    { key: 'total-income', group: 'FINANCE', value: 3_180_000, prefix: '$', order: 1, label: loc('Total income', 'إجمالي الإيرادات', 'Recettes totales'), year: new Date().getFullYear() - 1 },
    { key: 'programme-expenditure', group: 'FINANCE', value: 2_926_000, prefix: '$', order: 2, label: loc('Programme expenditure', 'الإنفاق على البرامج', 'Dépenses de programme'), year: new Date().getFullYear() - 1 },
    { key: 'admin-cost', group: 'FINANCE', value: 159_000, prefix: '$', order: 3, label: loc('Administration', 'الإدارة', 'Administration'), year: new Date().getFullYear() - 1 },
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
  const team = [
    { slug: 'nour-haddad', department: 'LEADERSHIP', isBoard: false, order: 1, name: loc('Nour Haddad', 'نور حداد', 'Nour Haddad'), role: loc('Executive Director', 'المديرة التنفيذية', 'Directrice exécutive'), bio: loc('Nour co-founded the association in 2011 and has led it since 2016. She trained as a civil engineer and spent six years in municipal water management before humanitarian work.', 'شاركت نور في تأسيس الجمعية عام ٢٠١١ وتقودها منذ ٢٠١٦. درست الهندسة المدنية وعملت ست سنوات في إدارة المياه البلدية قبل العمل الإنساني.', 'Nour a cofondé l’association en 2011 et la dirige depuis 2016. Ingénieure civile de formation, elle a passé six ans dans la gestion municipale de l’eau.') },
    { slug: 'karim-mansour', department: 'LEADERSHIP', isBoard: false, order: 2, name: loc('Karim Mansour', 'كريم منصور', 'Karim Mansour'), role: loc('Director of Programmes', 'مدير البرامج', 'Directeur des programmes'), bio: loc('Karim oversees all six programmes and the field coordination teams. He joined from a decade with the Lebanese Red Cross.', 'يشرف كريم على البرامج الستة وفرق التنسيق الميداني. انضم إلينا بعد عقد مع الصليب الأحمر اللبناني.', 'Karim supervise les six programmes et les équipes de coordination. Il arrive après dix ans à la Croix-Rouge libanaise.') },
    { slug: 'maya-abou-zeid', department: 'FINANCE', isBoard: false, order: 3, name: loc('Maya Abou Zeid', 'مايا أبو زيد', 'Maya Abou Zeid'), role: loc('Head of Finance & Compliance', 'رئيسة المالية والامتثال', 'Responsable finance et conformité'), bio: loc('Maya is a chartered accountant responsible for the audit relationship, donor reporting and the anti-fraud policy.', 'مايا محاسبة قانونية مسؤولة عن علاقة التدقيق وتقارير المانحين وسياسة مكافحة الاحتيال.', 'Maya, experte-comptable, gère la relation d’audit, les rapports aux bailleurs et la politique anti-fraude.') },
    { slug: 'rana-khoury', department: 'COMMUNICATIONS', isBoard: false, order: 4, name: loc('Rana Khoury', 'رنا خوري', 'Rana Khoury'), role: loc('Communications Lead', 'مسؤولة التواصل', 'Responsable communication'), bio: loc('Rana runs the newsroom and the association’s reporting from the field.', 'تدير رنا غرفة الأخبار وتقارير الجمعية من الميدان.', 'Rana anime la salle de presse et les reportages de terrain.') },
    { slug: 'samir-ayoub', department: 'OPERATIONS', isBoard: false, order: 5, name: loc('Samir Ayoub', 'سمير أيوب', 'Samir Ayoub'), role: loc('Logistics Manager', 'مدير اللوجستيات', 'Responsable logistique'), bio: loc('Samir runs the three warehouses and the emergency stock rotation.', 'يدير سمير المستودعات الثلاثة ودورة المخزون الطارئ.', 'Samir gère les trois entrepôts et la rotation des stocks d’urgence.') },
    { slug: 'leila-fares', department: 'FIELD', isBoard: false, order: 6, name: loc('Leila Fares', 'ليلى فارس', 'Leila Fares'), role: loc('Beqaa Field Coordinator', 'منسقة ميدانية في البقاع', 'Coordinatrice terrain Békaa'), bio: loc('Leila has coordinated the Beqaa response since 2018 and lives in Zahle.', 'تنسّق ليلى الاستجابة في البقاع منذ ٢٠١٨ وتقيم في زحلة.', 'Leila coordonne la réponse dans la Békaa depuis 2018 et vit à Zahlé.') },
    { slug: 'georges-eid', department: 'BOARD', isBoard: true, order: 7, name: loc('Georges Eid', 'جورج عيد', 'Georges Eid'), role: loc('Chair of the Board', 'رئيس مجلس الأمناء', 'Président du conseil'), bio: loc('Georges chairs the board and previously served as a regional director at an international NGO.', 'يرأس جورج مجلس الأمناء وشغل سابقاً منصب مدير إقليمي في منظمة دولية.', 'Georges préside le conseil et fut directeur régional d’une ONG internationale.') },
    { slug: 'hala-shamseddine', department: 'BOARD', isBoard: true, order: 8, name: loc('Hala Shamseddine', 'هالة شمس الدين', 'Hala Shamseddine'), role: loc('Treasurer', 'أمينة الصندوق', 'Trésorière'), bio: loc('Hala is a partner at a Beirut audit practice and chairs the finance committee.', 'هالة شريكة في مكتب تدقيق في بيروت وترأس لجنة المالية.', 'Hala est associée dans un cabinet d’audit à Beyrouth et préside le comité des finances.') },
    { slug: 'ziad-baroudi', department: 'BOARD', isBoard: true, order: 9, name: loc('Ziad Baroudi', 'زياد بارودي', 'Ziad Baroudi'), role: loc('Board member', 'عضو مجلس الأمناء', 'Membre du conseil'), bio: loc('Ziad teaches public health at a Lebanese university and advises on the health programme.', 'يدرّس زياد الصحة العامة في جامعة لبنانية ويقدّم المشورة لبرنامج الصحة.', 'Ziad enseigne la santé publique et conseille le programme santé.') },
    { slug: 'amal-rizk', department: 'ADVISORY', isBoard: false, order: 10, name: loc('Amal Rizk', 'أمل رزق', 'Amal Rizk'), role: loc('Safeguarding Adviser', 'مستشارة الحماية', 'Conseillère sauvegarde'), bio: loc('Amal is an independent safeguarding specialist and the external point of contact for complaints.', 'أمل مختصة مستقلة في الحماية وجهة الاتصال الخارجية للشكاوى.', 'Amal, spécialiste indépendante, est le point de contact externe pour les plaintes.') },
  ]

  for (const member of team) {
    await prisma.teamMember.upsert({
      where: { slug: member.slug },
      create: { ...member, status: 'PUBLISHED' },
      update: member,
    })
  }

  const partners = [
    { slug: 'unhcr', name: 'UNHCR Lebanon', kind: 'UN_AGENCY', order: 1, featured: true },
    { slug: 'unicef', name: 'UNICEF Lebanon', kind: 'UN_AGENCY', order: 2, featured: true },
    { slug: 'wfp', name: 'World Food Programme', kind: 'UN_AGENCY', order: 3, featured: true },
    { slug: 'un-women', name: 'UN Women', kind: 'UN_AGENCY', order: 4 },
    { slug: 'who-lebanon', name: 'WHO Lebanon', kind: 'UN_AGENCY', order: 5 },
    { slug: 'eu-madad', name: 'EU Madad Fund', kind: 'DONOR', order: 6, featured: true },
    { slug: 'sdc', name: 'Swiss Agency for Development and Cooperation', kind: 'DONOR', order: 7 },
    { slug: 'nrc', name: 'Norwegian Refugee Council', kind: 'IMPLEMENTING', order: 8 },
    { slug: 'caritas-lebanon', name: 'Caritas Lebanon', kind: 'IMPLEMENTING', order: 9 },
    { slug: 'lebanese-red-cross', name: 'Lebanese Red Cross', kind: 'IMPLEMENTING', order: 10 },
    { slug: 'ministry-of-social-affairs', name: 'Ministry of Social Affairs', kind: 'INSTITUTIONAL', order: 11 },
    { slug: 'aub', name: 'American University of Beirut', kind: 'ACADEMIC', order: 12 },
    { slug: 'usj', name: 'Université Saint-Joseph', kind: 'ACADEMIC', order: 13 },
    { slug: 'lebanon-humanitarian-forum', name: 'Lebanon Humanitarian INGO Forum', kind: 'NETWORK', order: 14 },
    { slug: 'bank-of-beirut', name: 'Bank of Beirut', kind: 'CORPORATE', order: 15 },
  ]

  for (const partner of partners) {
    await prisma.partner.upsert({
      where: { slug: partner.slug },
      create: { ...partner, status: 'PUBLISHED' },
      update: partner,
    })
  }

  const testimonials = [
    {
      authorName: 'Fatima H.',
      order: 1,
      featured: true,
      quote: loc(
        'They came back in March to see whether the roof had held. Nobody had ever come back before.',
        'عادوا في آذار ليروا إن كان السقف قد صمد. لم يعد أحد من قبل.',
        'Ils sont revenus en mars pour voir si le toit avait tenu. Personne n’était jamais revenu avant.',
      ),
      authorRole: loc('Tripoli, shelter programme', 'طرابلس، برنامج المأوى', 'Tripoli, programme abri'),
    },
    {
      authorName: 'Dr. Elie Nassar',
      order: 2,
      featured: true,
      quote: loc(
        'The mobile clinic arrives on the same day every week. That sounds trivial. It is why people come.',
        'تصل العيادة المتنقلة في اليوم نفسه كل أسبوع. يبدو الأمر تافهاً. لهذا يأتي الناس.',
        'La clinique mobile arrive le même jour chaque semaine. Cela paraît anodin. C’est pourquoi les gens viennent.',
      ),
      authorRole: loc('Partner physician, Beqaa', 'طبيب شريك، البقاع', 'Médecin partenaire, Békaa'),
    },
    {
      authorName: 'Mariam K.',
      order: 3,
      featured: true,
      quote: loc(
        'I registered for the food parcel. I left with a supplier contract for the cooperative.',
        'سجّلت للحصول على حصة غذائية. خرجت بعقد توريد للتعاونية.',
        'Je m’étais inscrite pour un colis alimentaire. Je suis repartie avec un contrat de fourniture.',
      ),
      authorRole: loc('Nabatieh, livelihoods programme', 'النبطية، برنامج سبل العيش', 'Nabatieh, programme moyens de subsistance'),
    },
    {
      authorName: 'Hussein A.',
      order: 4,
      featured: true,
      quote: loc(
        'My daughter lost two years of school. She is in the right grade now, with children her own age.',
        'خسرت ابنتي سنتين دراسيتين. هي الآن في الصف المناسب مع أطفال في عمرها.',
        'Ma fille avait perdu deux années. Elle est aujourd’hui dans la bonne classe, avec des enfants de son âge.',
      ),
      authorRole: loc('Bourj Hammoud, education programme', 'برج حمود، برنامج التعليم', 'Bourj Hammoud, programme éducation'),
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
    { year: 2011, order: 1, title: loc('A convoy, not an organisation', 'قافلة لا منظمة', 'Un convoi, pas une organisation'), description: loc('Nine volunteers drove three vans of blankets to Akkar during a winter storm. The association was registered four months later.', 'تسعة متطوعين قادوا ثلاث شاحنات بطانيات إلى عكار خلال عاصفة شتوية. سُجّلت الجمعية بعد أربعة أشهر.', 'Neuf bénévoles ont conduit trois camionnettes de couvertures vers l’Akkar. L’association fut enregistrée quatre mois plus tard.') },
    { year: 2013, order: 2, title: loc('First permanent programme', 'أول برنامج دائم', 'Premier programme permanent'), description: loc('The food security programme opened with a single community kitchen in Aley.', 'انطلق برنامج الأمن الغذائي بمطبخ مجتمعي واحد في عاليه.', 'Le programme de sécurité alimentaire démarre avec une cuisine à Aley.') },
    { year: 2016, order: 3, title: loc('Education takes root', 'التعليم يترسّخ', 'L’éducation s’installe'), description: loc('The Bourj Hammoud learning centre opened with 90 children. It now serves 620 in two shifts.', 'افتُتح مركز التعلّم في برج حمود بـ٩٠ طفلاً. يخدم اليوم ٦٢٠ على فترتين.', 'Le centre de Bourj Hammoud ouvre avec 90 enfants ; il en accueille 620 aujourd’hui.') },
    { year: 2020, order: 4, title: loc('The port explosion', 'انفجار المرفأ', 'L’explosion du port'), description: loc('Within six hours our teams were clearing glass in Karantina and Mar Mikhael. We rehabilitated 640 homes over the following year.', 'خلال ست ساعات كانت فرقنا ترفع الزجاج في الكرنتينا ومار مخايل. أعدنا تأهيل ٦٤٠ منزلاً خلال السنة التالية.', 'En six heures, nos équipes déblayaient Karantina et Mar Mikhaël. 640 logements réhabilités l’année suivante.') },
    { year: 2021, order: 5, title: loc('Health goes mobile', 'الصحة تصبح متنقلة', 'La santé devient mobile'), description: loc('The first mobile clinic began its Beqaa circuit as the fuel crisis closed rural dispensaries.', 'بدأت أول عيادة متنقلة جولتها في البقاع مع إقفال المستوصفات الريفية بسبب أزمة المحروقات.', 'La première clinique mobile démarre sa tournée alors que la crise du carburant ferme les dispensaires.') },
    { year: 2023, order: 6, title: loc('Nationwide coverage', 'تغطية وطنية', 'Couverture nationale'), description: loc('With the Nabatieh cooperative, the association became active in all eight Lebanese governorates.', 'مع تعاونية النبطية، أصبحت الجمعية ناشطة في المحافظات اللبنانية الثماني.', 'Avec la coopérative de Nabatieh, l’association devient active dans les huit gouvernorats.') },
    { year: 2024, order: 7, title: loc('Southern displacement response', 'استجابة النزوح الجنوبي', 'Réponse au déplacement du Sud'), description: loc('Registration moved from shelters to households, so assistance followed families as they relocated.', 'انتقل التسجيل من مراكز الإيواء إلى الأسر، فتبعت المساعدة العائلات أينما انتقلت.', 'L’enregistrement passe des abris aux ménages : l’aide suit les familles qui se déplacent.') },
  ]

  for (const milestone of milestones) {
    const existing = await prisma.milestone.findFirst({ where: { year: milestone.year, order: milestone.order } })
    if (existing) {
      await prisma.milestone.update({ where: { id: existing.id }, data: milestone })
    } else {
      await prisma.milestone.create({ data: { ...milestone, status: 'PUBLISHED' } })
    }
  }

  console.log('  ✓ team, partners, testimonials, history')
}

// --- Editorial content -----------------------------------------------------

async function seedEditorial(editorId: string, ownerId: string) {
  const categories = await prisma.category.findMany()
  const byCategory = Object.fromEntries(categories.map((entry) => [entry.slug, entry.id]))

  const posts = [
    {
      slug: 'winter-response-reaches-2400-households-in-akkar',
      kind: 'NEWS',
      categorySlug: 'emergency-response',
      authorId: editorId,
      publishedAt: daysAgo(4),
      featured: true,
      location: 'Halba, Akkar',
      readingMinutes: 4,
      title: loc('Winter response reaches 2,400 households in Akkar', 'الاستجابة الشتوية تصل إلى ٢٤٠٠ أسرة في عكار', 'La réponse hivernale atteint 2 400 foyers dans l’Akkar'),
      excerpt: loc('Fuel vouchers, sealed windows and blankets reached eighteen villages before the first heavy snowfall of the season.', 'وصلت قسائم المحروقات والنوافذ المعزولة والبطانيات إلى ثماني عشرة قرية قبل أول تساقط كثيف للثلوج.', 'Bons de combustible, fenêtres calfeutrées et couvertures ont atteint dix-huit villages avant les premières neiges.'),
      body: html(
        'The final distribution of the season closed on Thursday in Qoubaiyat, bringing the winter response to 2,400 households across eighteen villages in Akkar.',
        'The programme combined fuel vouchers redeemable at seven local suppliers with window-sealing kits installed by trained local labour, and blanket and mattress distribution prioritised for households with infants and older members.',
        'Working through village committees rather than a central distribution point cut the average distance a household travelled to collect from nine kilometres to under two — a change requested by the communities themselves after last year’s response.',
        'Post-distribution monitoring begins in three weeks and the findings, including what did not work, will be published in the annual report.',
      ),
    },
    {
      slug: 'she-registered-for-a-food-parcel-and-left-with-a-contract',
      kind: 'STORY',
      categorySlug: 'field-notes',
      authorId: editorId,
      publishedAt: daysAgo(11),
      featured: true,
      location: 'Nabatieh',
      readingMinutes: 6,
      title: loc('She registered for a food parcel and left with a contract', 'سجّلت لحصة غذائية وخرجت بعقد', 'Venue pour un colis, repartie avec un contrat'),
      excerpt: loc('Mariam joined the queue for a monthly parcel. Eleven months later she chairs a cooperative supplying four Beirut retailers.', 'انضمت مريم إلى طابور الحصة الشهرية. بعد أحد عشر شهراً تترأس تعاونية تزوّد أربعة متاجر في بيروت.', 'Mariam faisait la queue pour un colis mensuel. Onze mois plus tard, elle préside une coopérative qui fournit quatre détaillants beyrouthins.'),
      body: html(
        '“I could make mouneh before,” Mariam says. “Every woman in my family could. What I could not do was sell it to a shop in Beirut, because no shop in Beirut will buy from a kitchen without a certificate.”',
        'The gap between a skill and an income, in her case, was food-safety certification, a production kitchen that met the standard, and somebody willing to make the first phone call to a buyer.',
        'The cooperative now has sixty-four members, supply agreements with four Beirut retailers and two diaspora distributors, and an elected board that Mariam chairs. Average member income is $310 a month.',
        '“The parcel kept us eating,” she says. “The contract is what stopped us needing the parcel.”',
      ),
    },
    {
      slug: 'annual-report-published-with-full-audited-accounts',
      kind: 'PRESS',
      categorySlug: 'governance',
      authorId: ownerId,
      publishedAt: daysAgo(24),
      readingMinutes: 3,
      title: loc('Annual report published with full audited accounts', 'نشر التقرير السنوي مع الحسابات المدققة كاملة', 'Rapport annuel publié avec les comptes audités'),
      excerpt: loc('Total income of $3.18 million, of which 92% reached programmes. The full audit and every donor are listed.', 'إيرادات إجمالية بلغت ٣٫١٨ مليون دولار، وصل ٩٢٪ منها إلى البرامج. التدقيق الكامل وكل الجهات المانحة مدرجة.', 'Recettes de 3,18 millions de dollars, dont 92 % sont allés aux programmes. L’audit complet et tous les bailleurs sont publiés.'),
      body: html(
        'Human’s Duty Association has published its annual report for the last financial year, together with the full audited accounts prepared by Nassar & Partners.',
        'Total income was $3.18 million. Programme expenditure accounted for 92% of spending, administration 5% and fundraising 3%. Every institutional donor is named, with the amount received.',
        'The report also records two things that went wrong: a three-month delay to the Tripoli rehabilitation schedule caused by a contractor default, and an over-count of beneficiaries in the 2023 food security figures, corrected in this edition.',
        'Both the report and the audit are available on the reports page in English and Arabic.',
      ),
    },
    {
      slug: 'what-we-learned-from-registering-households-not-shelters',
      kind: 'BLOG',
      categorySlug: 'emergency-response',
      authorId: editorId,
      publishedAt: daysAgo(38),
      readingMinutes: 7,
      title: loc('What we learned from registering households, not shelters', 'ما تعلّمناه من تسجيل الأسر بدل مراكز الإيواء', 'Ce que nous a appris l’enregistrement des ménages plutôt que des abris'),
      excerpt: loc('Displaced families in the south moved two and three times. A registration tied to a building could not follow them.', 'تنقّلت العائلات النازحة في الجنوب مرتين وثلاثاً. لم يكن بوسع التسجيل المرتبط بمبنى أن يتبعها.', 'Les familles déplacées du Sud ont bougé deux ou trois fois. Un enregistrement lié à un bâtiment ne pouvait pas suivre.'),
      body: html(
        'Standard practice in a collective-shelter response is to register the shelter and count who is in it. It is administratively simple and it works when displacement is a single movement.',
        'Displacement from the southern border villages was not a single movement. Families relocated two and three times as the situation changed, and each move reset their status in a shelter-based system: a household that had been assessed and approved in Tyre arrived in Saida as a new registration.',
        'Switching to household-level registration with a portable identifier took three weeks we did not have and was the right call anyway. Assistance followed the family. Duplicate registrations fell by an estimated 18%.',
        'The cost was real: the transition period produced a backlog, and roughly forty households waited longer than they should have. We would still do it again, earlier.',
      ),
    },
    {
      slug: 'mobile-clinic-completes-first-year-in-the-beqaa',
      kind: 'NEWS',
      categorySlug: 'health',
      authorId: editorId,
      publishedAt: daysAgo(52),
      readingMinutes: 4,
      title: loc('Mobile clinic completes first year in the Beqaa', 'العيادة المتنقلة تكمل عامها الأول في البقاع', 'La clinique mobile boucle sa première année dans la Békaa'),
      excerpt: loc('27,600 consultations across eleven villages, and one finding that surprised us: predictability mattered more than capacity.', '٢٧٬٦٠٠ استشارة في إحدى عشرة قرية، ونتيجة فاجأتنا: الانتظام أهم من السعة.', '27 600 consultations dans onze villages, et un constat inattendu : la régularité compte plus que la capacité.'),
      body: html(
        'The Beqaa mobile clinic has completed its first full year of operation, recording 27,600 consultations across eleven villages between Zahle and Baalbek.',
        'The single change with the largest effect was not clinical. When the circuit stopped varying week to week and settled into a fixed schedule, attendance rose by 40%.',
        'Chronic-disease patients now number 2,340, each receiving three months of medication at a time. Antenatal visits reached 1,840.',
        'A second vehicle enters service in the spring, extending the circuit to four additional villages in Hermel.',
      ),
    },
    {
      slug: 'the-bus-fare-problem',
      kind: 'BLOG',
      categorySlug: 'education',
      authorId: editorId,
      publishedAt: daysAgo(70),
      readingMinutes: 5,
      title: loc('The bus fare problem', 'مشكلة أجرة الباص', 'Le problème du ticket de bus'),
      excerpt: loc('The most common reason a child in our catchment leaves school is not war, poverty in the abstract, or parental choice. It is transport.', 'السبب الأكثر شيوعاً لترك طفل المدرسة في مناطق عملنا ليس الحرب ولا الفقر المجرّد ولا قرار الأهل. إنه النقل.', 'La raison la plus fréquente d’abandon scolaire n’est ni la guerre, ni la pauvreté en général, ni le choix des parents. C’est le transport.'),
      body: html(
        'When we ask families why a child stopped attending, the answer is rarely the one a funding proposal expects. It is almost never a rejection of education. It is, overwhelmingly, the daily cost of getting there.',
        'A bus fare of 40,000 LBP each way, for two children, five days a week, is a sum that competes directly with food. Faced with that comparison, families make the decision anyone would.',
        'Transport support is unglamorous and cheap. It is also, per dollar, the most effective enrolment intervention we run — more effective than tuition support, because tuition is often already waived and the fare never is.',
      ),
    },
  ]

  for (const { categorySlug, ...post } of posts) {
    await prisma.post.upsert({
      where: { slug: post.slug },
      create: { ...post, categoryId: byCategory[categorySlug], status: 'PUBLISHED' },
      update: { ...post, categoryId: byCategory[categorySlug] },
    })
  }

  // --- Events ---
  const events = [
    {
      slug: 'winter-appeal-distribution-day-akkar',
      kind: 'DISTRIBUTION',
      startAt: daysFromNow(9),
      endAt: daysFromNow(9),
      governorate: 'AKKAR',
      capacity: 400,
      featured: true,
      title: loc('Winter distribution day — Akkar', 'يوم التوزيع الشتوي — عكار', 'Journée de distribution hivernale — Akkar'),
      summary: loc('Volunteers needed for the final winter distribution of the season across four villages near Halba.', 'مطلوب متطوعون للتوزيع الشتوي الأخير للموسم في أربع قرى قرب حلبا.', 'Bénévoles recherchés pour la dernière distribution hivernale dans quatre villages près de Halba.'),
      body: html('We need forty volunteers for loading, sorting and distribution across four villages. Transport departs from our Beirut warehouse at 06:00 and returns by 20:00. Lunch is provided.', 'No prior experience is required; a briefing runs on arrival. Please wear sturdy footwear and clothing suitable for cold, wet conditions.'),
      venueName: loc('Halba municipal hall', 'قاعة بلدية حلبا', 'Salle municipale de Halba'),
      address: loc('Halba, Akkar Governorate', 'حلبا، محافظة عكار', 'Halba, gouvernorat d’Akkar'),
      latitude: 34.5386,
      longitude: 36.0806,
    },
    {
      slug: 'annual-report-briefing',
      kind: 'FORUM',
      startAt: daysFromNow(21),
      endAt: daysFromNow(21),
      governorate: 'BEIRUT',
      capacity: 120,
      featured: true,
      title: loc('Annual report public briefing', 'جلسة عامة حول التقرير السنوي', 'Présentation publique du rapport annuel'),
      summary: loc('An open session on last year’s accounts, results and mistakes. Questions from anyone, on anything.', 'جلسة مفتوحة حول حسابات العام الماضي ونتائجه وأخطائه. أسئلة من الجميع في كل شيء.', 'Une séance ouverte sur les comptes, les résultats et les erreurs de l’an dernier. Toutes les questions sont recevables.'),
      body: html('Our finance and programme leads present the audited accounts and the year’s results, then take questions for as long as there are questions. The session is held in Arabic with English interpretation.', 'Beneficiaries, donors, journalists and the generally sceptical are all welcome.'),
      venueName: loc('HDA head office, Badaro', 'المركز الرئيسي، بدارو', 'Siège de l’ADH, Badaro'),
      address: loc('Sami el-Solh Avenue, Badaro, Beirut', 'شارع سامي الصلح، بدارو، بيروت', 'Avenue Sami el-Solh, Badaro, Beyrouth'),
      latitude: 33.8785,
      longitude: 35.5162,
    },
    {
      slug: 'volunteer-induction-spring',
      kind: 'TRAINING',
      startAt: daysFromNow(35),
      governorate: 'BEIRUT',
      capacity: 60,
      title: loc('Volunteer induction — spring intake', 'تدريب تعريفي للمتطوعين — دفعة الربيع', 'Formation d’intégration — session de printemps'),
      summary: loc('Half-day induction covering safeguarding, data protection and field conduct. Required before any placement.', 'تدريب نصف يوم يشمل الحماية وحماية البيانات والسلوك الميداني. إلزامي قبل أي انتداب.', 'Demi-journée sur la sauvegarde, la protection des données et la conduite sur le terrain. Obligatoire avant toute affectation.'),
      body: html('Every volunteer completes this induction before their first placement, without exception. It covers our safeguarding policy and reporting line, data protection when handling beneficiary information, and what is expected of you in a community that is not your own.'),
      venueName: loc('HDA training room', 'قاعة التدريب', 'Salle de formation de l’ADH'),
      address: loc('Badaro, Beirut', 'بدارو، بيروت', 'Badaro, Beyrouth'),
    },
    {
      slug: 'iftar-fundraiser-beirut',
      kind: 'FUNDRAISER',
      startAt: daysFromNow(48),
      governorate: 'BEIRUT',
      capacity: 200,
      price: 75,
      title: loc('Community iftar and fundraiser', 'إفطار مجتمعي وحملة تمويل', 'Iftar communautaire et collecte de fonds'),
      summary: loc('An evening in support of the food security programme, catered by the Aley community kitchen.', 'أمسية لدعم برنامج الأمن الغذائي، يقدّم طعامها مطبخ عاليه المجتمعي.', 'Une soirée au profit du programme alimentaire, préparée par la cuisine communautaire d’Aley.'),
      body: html('The meal is cooked and served by the women who run our Aley community kitchen, using produce from farms within thirty kilometres. Every ticket funds roughly sixty meals.'),
      venueName: loc('Beirut Souks terrace', 'شرفة أسواق بيروت', 'Terrasse des Souks de Beyrouth'),
      address: loc('Beirut Central District', 'وسط بيروت التجاري', 'Centre-ville de Beyrouth'),
    },
    {
      slug: 'akkar-community-forum-past',
      kind: 'FORUM',
      startAt: daysAgo(45),
      governorate: 'AKKAR',
      title: loc('Akkar community forum', 'المنتدى المجتمعي في عكار', 'Forum communautaire de l’Akkar'),
      summary: loc('Village committees reviewed the winter response and set priorities for the next cycle.', 'راجعت اللجان القروية الاستجابة الشتوية وحدّدت أولويات الدورة المقبلة.', 'Les comités villageois ont évalué la réponse hivernale et fixé les priorités du prochain cycle.'),
      body: html('Representatives from all eighteen villages met in Halba to review what the winter response got right and wrong. The change to village-level distribution points came out of this forum last year.'),
      venueName: loc('Halba municipal hall', 'قاعة بلدية حلبا', 'Salle municipale de Halba'),
      address: loc('Halba, Akkar', 'حلبا، عكار', 'Halba, Akkar'),
    },
  ]

  for (const event of events) {
    await prisma.event.upsert({
      where: { slug: event.slug },
      create: { ...event, status: 'PUBLISHED' },
      update: event,
    })
  }

  // --- Albums ---
  const albums = [
    { slug: 'akkar-winter-2024', order: 1, featured: true, takenOn: daysAgo(30), title: loc('Akkar, winter', 'عكار في الشتاء', 'Akkar, l’hiver'), description: loc('Distribution days across eighteen villages, photographed with the consent of everyone pictured.', 'أيام التوزيع في ثماني عشرة قرية، مصوّرة بموافقة كل من يظهر فيها.', 'Journées de distribution dans dix-huit villages, photographiées avec le consentement des personnes.'), location: loc('Akkar Governorate', 'محافظة عكار', 'Gouvernorat d’Akkar') },
    { slug: 'learning-centre-bourj-hammoud', order: 2, featured: true, takenOn: daysAgo(75), title: loc('The learning centre', 'مركز التعلّم', 'Le centre d’apprentissage'), description: loc('A morning shift in Bourj Hammoud.', 'فترة صباحية في برج حمود.', 'Un service du matin à Bourj Hammoud.'), location: loc('Bourj Hammoud, Beirut', 'برج حمود، بيروت', 'Bourj Hammoud, Beyrouth') },
    { slug: 'community-kitchens', order: 3, takenOn: daysAgo(120), title: loc('The kitchens', 'المطابخ', 'Les cuisines'), description: loc('Aley, Chouf and Metn — 1,800 meals a day.', 'عاليه والشوف والمتن — ١٨٠٠ وجبة يومياً.', 'Aley, Chouf et Metn — 1 800 repas par jour.'), location: loc('Mount Lebanon', 'جبل لبنان', 'Mont-Liban') },
  ]

  for (const album of albums) {
    await prisma.album.upsert({
      where: { slug: album.slug },
      create: { ...album, status: 'PUBLISHED' },
      update: album,
    })
  }

  // --- Publications ---
  const resources = [
    { slug: 'annual-report-2024', kind: 'ANNUAL_REPORT', year: new Date().getFullYear() - 1, featured: true, order: 1, title: loc('Annual report', 'التقرير السنوي', 'Rapport annuel'), description: loc('Results, expenditure, governance and the things that did not work.', 'النتائج والنفقات والحوكمة والأمور التي لم تنجح.', 'Résultats, dépenses, gouvernance et ce qui n’a pas fonctionné.') },
    { slug: 'audited-financial-statements-2024', kind: 'FINANCIAL', year: new Date().getFullYear() - 1, order: 2, title: loc('Audited financial statements', 'البيانات المالية المدققة', 'États financiers audités'), description: loc('Prepared by Nassar & Partners, Chartered Accountants, Beirut.', 'أعدّها مكتب نصار وشركاه، محاسبون قانونيون، بيروت.', 'Établis par Nassar & Partners, experts-comptables, Beyrouth.') },
    { slug: 'safeguarding-policy', kind: 'POLICY', order: 3, title: loc('Safeguarding policy', 'سياسة الحماية', 'Politique de sauvegarde'), description: loc('Our zero-tolerance policy on exploitation and abuse, and how to report a concern.', 'سياسة عدم التسامح المطلق مع الاستغلال والإساءة، وكيفية الإبلاغ عن أي مخاوف.', 'Notre politique de tolérance zéro et la procédure de signalement.') },
    { slug: 'anti-fraud-and-whistleblowing-policy', kind: 'POLICY', order: 4, title: loc('Anti-fraud and whistleblowing policy', 'سياسة مكافحة الاحتيال والإبلاغ', 'Politique anti-fraude et alerte'), description: loc('How we prevent, detect and respond to fraud, and how to raise a concern anonymously.', 'كيف نمنع الاحتيال ونكشفه ونستجيب له، وكيفية الإبلاغ بشكل مجهول.', 'Prévention, détection et traitement de la fraude, et signalement anonyme.') },
    { slug: 'akkar-winter-needs-assessment', kind: 'RESEARCH', year: new Date().getFullYear(), order: 5, title: loc('Akkar winter needs assessment', 'تقييم الاحتياجات الشتوية في عكار', 'Évaluation des besoins hivernaux — Akkar'), description: loc('Household survey of 1,100 families across eighteen villages, with methodology and raw indicators.', 'مسح أسري شمل ١١٠٠ عائلة في ثماني عشرة قرية، مع المنهجية والمؤشرات الأولية.', 'Enquête auprès de 1 100 ménages dans dix-huit villages, méthodologie et indicateurs bruts inclus.') },
    { slug: 'media-kit', kind: 'MEDIA_KIT', order: 6, title: loc('Media kit', 'الملف الإعلامي', 'Kit média'), description: loc('Logos, approved photography, boilerplate text and press contacts.', 'الشعارات والصور المعتمدة والنصوص التعريفية وجهات الاتصال الصحفية.', 'Logos, photographies validées, texte de présentation et contacts presse.') },
  ]

  for (const resource of resources) {
    await prisma.resource.upsert({
      where: { slug: resource.slug },
      create: { ...resource, status: 'PUBLISHED' },
      update: resource,
    })
  }

  // --- Vacancies ---
  const jobs = [
    {
      slug: 'field-coordinator-akkar',
      department: 'Programmes',
      employment: 'FULL_TIME',
      workMode: 'ON_SITE',
      governorate: 'AKKAR',
      deadline: daysFromNow(21),
      salaryMin: 1400,
      salaryMax: 1800,
      featured: true,
      title: loc('Field Coordinator — Akkar', 'منسق ميداني — عكار', 'Coordinateur terrain — Akkar'),
      location: loc('Halba, Akkar', 'حلبا، عكار', 'Halba, Akkar'),
      description: html('You will run our Akkar operation day to day: assessment, distribution, the volunteer roster and the relationship with eighteen village committees.', 'This is a field role. You will spend most of your week in villages, not in an office, and you will be the person communities call when something goes wrong.'),
      responsibilities: '<ul><li>Plan and supervise distributions across eighteen villages</li><li>Manage a roster of 60 volunteers and three field officers</li><li>Conduct household assessments and post-distribution monitoring</li><li>Maintain relationships with municipal authorities and village committees</li><li>Report weekly against programme indicators</li></ul>',
      requirements: '<ul><li>Three years in humanitarian field coordination, ideally in northern Lebanon</li><li>Fluent Arabic; working English</li><li>Valid driving licence and willingness to travel daily</li><li>Demonstrated understanding of safeguarding in field settings</li></ul>',
      benefits: '<ul><li>Health insurance for you and your dependants</li><li>Transport allowance and field per diem</li><li>Twenty-two days of annual leave</li><li>A training budget you actually get to use</li></ul>',
    },
    {
      slug: 'monitoring-and-evaluation-officer',
      department: 'Programmes',
      employment: 'FULL_TIME',
      workMode: 'HYBRID',
      governorate: 'BEIRUT',
      deadline: daysFromNow(28),
      salaryMin: 1300,
      salaryMax: 1600,
      title: loc('Monitoring & Evaluation Officer', 'مسؤول الرصد والتقييم', 'Chargé·e de suivi et évaluation'),
      location: loc('Beirut, with regular field travel', 'بيروت مع سفر ميداني منتظم', 'Beyrouth, avec déplacements réguliers'),
      description: html('You will own the numbers this organisation publishes. That includes the ones that do not flatter us.', 'The role covers indicator design, data collection tooling, post-distribution monitoring and the analysis that feeds the annual report.'),
      requirements: '<ul><li>Two years in M&amp;E for a humanitarian or development organisation</li><li>Practical experience with mobile data collection (KoBo, ODK or similar)</li><li>Comfort with statistics and a willingness to argue with programme staff about them</li><li>Arabic and English</li></ul>',
      benefits: '<ul><li>Health insurance</li><li>Hybrid working, two days in the office</li><li>Twenty-two days of annual leave</li></ul>',
    },
    {
      slug: 'communications-officer-arabic',
      department: 'Communications',
      employment: 'PART_TIME',
      workMode: 'HYBRID',
      governorate: 'BEIRUT',
      deadline: daysFromNow(14),
      salaryMin: 700,
      salaryMax: 900,
      title: loc('Communications Officer (Arabic)', 'مسؤول تواصل (اللغة العربية)', 'Chargé·e de communication (arabe)'),
      location: loc('Beirut', 'بيروت', 'Beyrouth'),
      description: html('Three days a week producing Arabic-first content: field reporting, social media and the monthly newsletter.', 'We write in Arabic first and translate outward, not the other way round. This role is why.'),
      requirements: '<ul><li>Excellent written Arabic; strong English</li><li>Experience writing for a non-profit, newsroom or agency</li><li>Photography and basic video editing are an advantage</li><li>Ability to work sensitively with people in difficult circumstances</li></ul>',
    },
    {
      slug: 'psychosocial-support-consultant',
      department: 'Health',
      employment: 'CONSULTANCY',
      workMode: 'ON_SITE',
      governorate: 'SOUTH',
      deadline: daysFromNow(10),
      title: loc('Psychosocial Support Consultant', 'استشاري الدعم النفسي الاجتماعي', 'Consultant·e en soutien psychosocial'),
      location: loc('Tyre and Saida', 'صور وصيدا', 'Tyr et Saïda'),
      description: html('A six-month consultancy to design and supervise group psychosocial support in collective shelters.', 'Working in collective settings where privacy is not available is a distinct discipline. We are looking for someone who has done it, not someone who has read about it.'),
      requirements: '<ul><li>Clinical qualification in psychology, psychiatry or social work</li><li>Documented experience in emergency or displacement settings</li><li>Fluent Arabic</li><li>Available to be on site three days a week</li></ul>',
    },
  ]

  for (const job of jobs) {
    await prisma.job.upsert({
      where: { slug: job.slug },
      create: { ...job, status: 'PUBLISHED' },
      update: job,
    })
  }

  // --- FAQs ---
  const faqs = [
    { topic: 'DONATIONS', order: 1, question: loc('How much of my donation reaches programmes?', 'كم من تبرعي يصل إلى البرامج؟', 'Quelle part de mon don parvient aux programmes ?'), answer: html('92 cents of every dollar. Administration takes 5% and fundraising 3%. These figures come from the audited accounts, not from an internal estimate, and the full audit is published on our reports page.') },
    { topic: 'DONATIONS', order: 2, question: loc('Can I choose which programme my gift supports?', 'هل يمكنني اختيار البرنامج الذي يدعمه تبرعي؟', 'Puis-je choisir le programme que soutient mon don ?'), answer: html('Yes — the donation form lets you designate any of our six programmes. Undesignated gifts go where the need is greatest, which is usually where funding is hardest to raise.') },
    { topic: 'DONATIONS', order: 3, question: loc('Will I receive a receipt?', 'هل سأتلقى إيصالاً؟', 'Recevrai-je un reçu ?'), answer: html('A receipt is issued for every gift on request. Tick the box on the donation form or email give@humansduty.com with your reference number.') },
    { topic: 'GOVERNANCE', order: 1, question: loc('Who audits your accounts?', 'من يدقّق حساباتكم؟', 'Qui audite vos comptes ?'), answer: html('Nassar &amp; Partners, Chartered Accountants, in Beirut. They are appointed by the board’s finance committee and the appointment is reviewed every three years.') },
    { topic: 'GOVERNANCE', order: 2, question: loc('Are you politically or religiously affiliated?', 'هل لديكم انتماء سياسي أو ديني؟', 'Avez-vous une affiliation politique ou religieuse ?'), answer: html('No. We allocate aid by assessed need alone and we accept no funding conditional on political or sectarian targeting. Every institutional donor is published.') },
    { topic: 'GOVERNANCE', order: 3, question: loc('How do I report a concern about your staff or volunteers?', 'كيف أبلّغ عن مخاوف بشأن موظفيكم أو متطوعيكم؟', 'Comment signaler une préoccupation concernant votre personnel ?'), answer: html('Call the safeguarding line on +961 3 911 220 at any hour, or contact our external safeguarding adviser directly. Reports can be made anonymously and are handled outside the programme management chain.') },
    { topic: 'VOLUNTEERING', order: 1, question: loc('What does volunteering involve?', 'ماذا يتضمّن التطوع؟', 'Que suppose le bénévolat ?'), answer: html('A commitment of at least four hours a week for three months, a half-day induction covering safeguarding and data protection, and signing the same code of conduct our staff sign.') },
    { topic: 'VOLUNTEERING', order: 2, question: loc('Can I volunteer from abroad?', 'هل يمكنني التطوع من الخارج؟', 'Puis-je être bénévole depuis l’étranger ?'), answer: html('Yes, for translation, data, design and fundraising roles. Field placements require you to be in Lebanon and to attend the induction in person.') },
    { topic: 'PROGRAMS', order: 1, question: loc('How do you decide who receives assistance?', 'كيف تقرّرون من يتلقى المساعدة؟', 'Comment décidez-vous qui reçoit l’aide ?'), answer: html('Through household assessment against published vulnerability criteria — household composition, income, shelter condition, health status and displacement history. Assessments are conducted by field teams and verified on a sample basis by staff independent of the programme.') },
    { topic: 'GENERAL', order: 1, question: loc('Where do you work?', 'أين تعملون؟', 'Où intervenez-vous ?'), answer: html('In all eight Lebanese governorates. Our head office is in Beirut, with field offices in Zahle, Tripoli and Tyre and warehouses in Beirut, Zahle and Tyre.') },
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
        '<strong>How to report.</strong> Call +961 3 911 220 at any hour, or contact our external safeguarding adviser directly. Reports may be anonymous. They are handled outside the programme management chain so that no one investigates a colleague they report to.',
        '<strong>What happens next.</strong> Every report is acknowledged within 24 hours and assessed within five working days. Substantiated findings result in dismissal and, where a crime may have been committed, referral to the authorities.',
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
        'Complaints can be made in person at any field office, by phone on +961 1 371 420, by email to info@humansduty.com, or through the contact form on this site.',
        'We acknowledge every complaint within two working days and aim to resolve it within fifteen. If you are not satisfied with the outcome, you may escalate to the board’s chair, whose decision is final.',
        'Complaints about safeguarding follow a separate route and go directly to our external adviser.',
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
        'Human’s Duty Association was founded on the conviction that responding to a neighbour in need is not generosity but obligation. That conviction produces five commitments.',
        '<strong>We answer to the communities we serve first.</strong> Before donors, before the board, before the press. Where those interests conflict, this is the tie-breaker.',
        '<strong>We allocate by need alone.</strong> No sect, no nationality, no politics, no family name. We turn down funding that comes with targeting conditions attached, and we have.',
        '<strong>We publish what went wrong.</strong> Every annual report carries a section on failures — a missed deadline, a mis-stated figure, a programme that did not work. An organisation that only publishes its successes is not being audited by anyone.',
        '<strong>We build local capacity rather than replacing it.</strong> Our teams live in the communities they serve. Our aim in any programme is to become unnecessary.',
        '<strong>We keep our overheads visible.</strong> 92% of expenditure reaches programmes. When that number moves, we explain why.',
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

  console.log('  ✓ posts, events, albums, publications, vacancies, FAQs, pages')
}

// --- Engagement records ----------------------------------------------------

async function seedEngagement() {
  const announcementMessage = loc(
    'Winter appeal open — 2,400 families in Akkar still need fuel and insulation.',
    'حملة الشتاء مفتوحة — لا تزال ٢٤٠٠ عائلة في عكار بحاجة إلى المحروقات والعزل.',
    'Appel d’hiver ouvert — 2 400 familles de l’Akkar ont encore besoin de combustible et d’isolation.',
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
        endsAt: daysFromNow(45),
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
        { label: loc('Our story', 'قصتنا', 'Notre histoire'), href: '/about/story', description: loc('From a convoy in 2011 to eight governorates', 'من قافلة عام ٢٠١١ إلى ثماني محافظات', 'D’un convoi en 2011 à huit gouvernorats') },
        { label: loc('Our people', 'فريقنا', 'Notre équipe'), href: '/about/team', description: loc('Staff, board and field coordinators', 'الموظفون والمجلس والمنسقون', 'Personnel, conseil et coordinateurs') },
        { label: loc('Governance', 'الحوكمة', 'Gouvernance'), href: '/about/governance', description: loc('Registration, audit and policies', 'التسجيل والتدقيق والسياسات', 'Enregistrement, audit et politiques') },
        { label: loc('Partners & donors', 'الشركاء والمانحون', 'Partenaires et bailleurs'), href: '/about/partners', description: loc('Everyone who funds or delivers our work', 'كل من يموّل عملنا أو ينفّذه', 'Tous ceux qui financent ou mettent en œuvre') },
      ],
    },
    {
      label: loc('Our work', 'عملنا', 'Nos actions'),
      href: '/programs',
      location: 'HEADER',
      children: [
        { label: loc('All programmes', 'جميع البرامج', 'Tous les programmes'), href: '/programs', description: loc('Six programmes, one commitment', 'ستة برامج والتزام واحد', 'Six programmes, un engagement') },
        { label: loc('Projects', 'المشاريع', 'Projets'), href: '/projects', description: loc('Every intervention, with its budget and results', 'كل تدخّل بميزانيته ونتائجه', 'Chaque intervention, budget et résultats') },
        { label: loc('Impact', 'الأثر', 'Impact'), href: '/impact', description: loc('What we delivered and what it cost', 'ما قدّمناه وكم كلّف', 'Ce que nous avons livré et à quel coût') },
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
        { label: loc('Volunteer', 'التطوع', 'Bénévolat'), href: '/get-involved/volunteer', description: loc('Over 700 volunteers deliver our programmes', 'أكثر من ٧٠٠ متطوع ينفّذون برامجنا', 'Plus de 700 bénévoles portent nos programmes') },
        { label: loc('Careers', 'الوظائف', 'Carrières'), href: '/get-involved/careers', description: loc('Open positions and consultancies', 'شواغر واستشارات', 'Postes ouverts et consultances') },
        { label: loc('Partner with us', 'كن شريكاً', 'Devenir partenaire'), href: '/get-involved/partner', description: loc('Institutional, corporate and academic', 'مؤسسي وشركات وأكاديمي', 'Institutionnel, entreprise et académique') },
      ],
    },
    { label: loc('Contact', 'اتصل بنا', 'Contact'), href: '/contact', location: 'HEADER' },

    // Footer columns
    { label: loc('Emergency relief', 'الإغاثة الطارئة', 'Aide d’urgence'), href: '/programs/emergency-relief', location: 'FOOTER_PROGRAMS' },
    { label: loc('Food security', 'الأمن الغذائي', 'Sécurité alimentaire'), href: '/programs/food-security', location: 'FOOTER_PROGRAMS' },
    { label: loc('Education', 'التعليم', 'Éducation'), href: '/programs/education', location: 'FOOTER_PROGRAMS' },
    { label: loc('Health & wellbeing', 'الصحة والعافية', 'Santé'), href: '/programs/health', location: 'FOOTER_PROGRAMS' },
    { label: loc('Shelter', 'المأوى', 'Abri'), href: '/programs/shelter', location: 'FOOTER_PROGRAMS' },
    { label: loc('Livelihoods', 'سبل العيش', 'Moyens de subsistance'), href: '/programs/livelihoods', location: 'FOOTER_PROGRAMS' },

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
