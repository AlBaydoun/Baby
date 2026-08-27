/**
 * The Bint Jbeil archive.
 *
 * Every photograph in `content/archive/` came from the association's own
 * records: the centre on Saf Al Hawa street while it was still standing, the
 * same walls after November 2024, and roughly fifteen years of courses,
 * workshops and public events held inside them.
 *
 * The alt text is deliberately descriptive rather than decorative. These
 * images are the only surviving record of a building that no longer exists,
 * and a screen-reader user deserves the same account of it that a sighted
 * visitor gets. Nothing here is inferred: where the date, the sponsor or the
 * subject of a photograph is not documented, the text says what is visible and
 * stops.
 */

export type Localized = { en: string; ar: string; fr: string }

export type ArchiveImage = {
  /** Filename inside `content/archive`. */
  file: string
  folder: string
  alt: Localized
  caption?: Localized
}

const l = (en: string, ar: string, fr: string): Localized => ({ en, ar, fr })

// --- The building ----------------------------------------------------------

export const BUILDING: ArchiveImage[] = [
  {
    file: 'centre-street-before.jpg',
    folder: 'centre',
    alt: l(
      'The Human’s Duty centre on Saf Al Hawa street in Bint Jbeil, a long two-storey building in pale stone with rows of tall windows, painted palm trees on the façade, course banners hung between them and potted plants along the low front wall.',
      'مركز واجب الإنسان في شارع صف الهوا ببنت جبيل، مبنى من طابقين بحجر فاتح تتوالى فيه النوافذ العالية، ونخيل مرسوم على الواجهة، ولافتات الدورات معلّقة بينها، وأصص النباتات على الجدار الأمامي المنخفض.',
      'Le centre Human’s Duty rue Saf Al Hawa à Bint Jbeil : un long bâtiment de deux étages en pierre claire, aux hautes fenêtres alignées, palmiers peints sur la façade, banderoles de cours suspendues et plantes en pot le long du muret.',
    ),
    caption: l(
      'The banners advertise the courses running that season: English, French, computing, accounting, nursing, hairdressing and nursery education.',
      'تعلن اللافتات عن دورات ذلك الموسم: الإنكليزية والفرنسية والكمبيوتر والمحاسبة والتمريض والتزيين وتربية الحضانة.',
      'Les banderoles annoncent les cours de la saison : anglais, français, informatique, comptabilité, soins infirmiers, coiffure et éducation préscolaire.',
    ),
  },
  {
    file: 'centre-street-after.jpg',
    folder: 'centre',
    alt: l(
      'The same stretch of Saf Al Hawa street after November 2024. The centre has collapsed into a mound of broken concrete and twisted reinforcement bar; the pine tree that stood in front of it is bare, the front wall is cracked open and a terracotta pot lies on its side in the rubble.',
      'المقطع نفسه من شارع صف الهوا بعد تشرين الثاني ٢٠٢٤. انهار المركز إلى ركام من الباطون المكسور وحديد التسليح الملتوي؛ الصنوبرة التي كانت أمامه صارت عارية، والجدار الأمامي متصدّع، وأصيص من الفخار ملقى على جنبه بين الأنقاض.',
      'La même portion de la rue Saf Al Hawa après novembre 2024. Le centre s’est effondré en un monticule de béton brisé et de ferraille tordue ; le pin qui se dressait devant est dénudé, le muret est éventré et un pot en terre cuite gît renversé dans les gravats.',
    ),
  },
  {
    file: 'centre-entrance-before.jpg',
    folder: 'centre',
    alt: l(
      'The entrance steps of the centre: a broad flight of stone stairs with an ornate wrought-iron handrail, terracotta pots of geraniums and shrubs on every landing, and enrolment banners taped to the wall beside the windows.',
      'درج مدخل المركز: سلالم حجرية عريضة بدرابزين حديد مزخرف، وأصص فخارية من الغرنوقي والشجيرات على كل مصطبة، ولافتات التسجيل ملصقة على الجدار قرب النوافذ.',
      'L’escalier d’entrée du centre : une large volée de marches en pierre à la rampe en fer forgé ouvragée, des pots de géraniums et d’arbustes sur chaque palier, et les banderoles d’inscription collées au mur près des fenêtres.',
    ),
    caption: l(
      'The banner on the wall reads “Lebanese Vocational Life School” and lists the subjects taught inside.',
      'تقول اللافتة على الجدار «مدرسة الحياة المهنية اللبنانية» وتعدّد الاختصاصات التي تُدرّس في الداخل.',
      'La banderole indique « École libanaise de la vie professionnelle » et énumère les matières enseignées à l’intérieur.',
    ),
  },
  {
    file: 'centre-entrance-after.jpg',
    folder: 'centre',
    alt: l(
      'The same entrance steps after the building came down. The stone stairs are still there under a layer of rubble; the wrought-iron handrail has been torn from its footings and lies bent across the treads, and the terracotta pots have been knocked over onto the low wall.',
      'درج المدخل نفسه بعد انهيار المبنى. السلالم الحجرية ما زالت في مكانها تحت طبقة من الركام؛ اقتُلع درابزين الحديد من قواعده وسقط ملتوياً على الدرجات، وانقلبت الأصص الفخارية على الجدار المنخفض.',
      'Le même escalier après l’effondrement du bâtiment. Les marches en pierre sont toujours là sous une couche de gravats ; la rampe en fer forgé, arrachée de ses scellements, gît tordue en travers des marches, et les pots en terre cuite ont été renversés sur le muret.',
    ),
  },
  {
    file: 'centre-corner-before.jpg',
    folder: 'centre',
    alt: l(
      'A cream-rendered building on the corner of the same street, three storeys with shuttered windows, red flower pots set into brackets along the retaining wall beside it and a flame tree in bloom at the near end.',
      'مبنى مقصور بلون كريمي عند زاوية الشارع نفسه، ثلاثة طوابق بنوافذ ذات مصاريع، وأصص زهور حمراء مثبّتة على حوامل بمحاذاة الجدار الساند، وشجرة لهب مزهرة عند طرفه القريب.',
      'Un immeuble crépi crème à l’angle de la même rue, trois étages aux fenêtres à volets, des pots de fleurs rouges fixés sur des supports le long du mur de soutènement et un flamboyant en fleur à l’extrémité proche.',
    ),
  },
  {
    file: 'centre-corner-after.jpg',
    folder: 'centre',
    alt: l(
      'The same corner after the strike: the building is gone, reduced to a slope of slabs and rubble spilling towards the road. The retaining wall on the left is still standing, the tree above it is dead, and the block behind has been gutted.',
      'الزاوية نفسها بعد القصف: اختفى المبنى وتحوّل إلى منحدر من البلاطات والركام ينسكب نحو الطريق. الجدار الساند إلى اليسار ما زال قائماً، والشجرة فوقه ميتة، والبناء خلفه فُرّغ من داخله.',
      'Le même angle après la frappe : l’immeuble a disparu, réduit à une pente de dalles et de gravats qui déborde vers la route. Le mur de soutènement à gauche tient encore, l’arbre au-dessus est mort et le bloc à l’arrière est éventré.',
    ),
  },
  {
    file: 'centre-north-side-before.jpg',
    folder: 'centre',
    alt: l(
      'The north side of the same corner building, photographed from the street below on a clear summer day, with a flame tree in front of it and a concrete stair running up to the upper floor.',
      'الجهة الشمالية من مبنى الزاوية نفسه، مصوّرة من الشارع الأدنى في يوم صيفي صافٍ، أمامها شجرة لهب ودرج باطوني يصعد إلى الطابق العلوي.',
      'Le côté nord du même immeuble d’angle, photographié depuis la rue en contrebas par une claire journée d’été, avec un flamboyant devant lui et un escalier en béton menant à l’étage.',
    ),
  },
  {
    file: 'centre-rubble-pine.jpg',
    folder: 'centre',
    alt: l(
      'Rubble where the centre stood, seen from the road: a collapsed floor slab resting on a wall of broken blockwork, a large terracotta pot lying smashed among the debris, and the trunk of the pine tree rising out of the middle of it.',
      'ركام في موضع المركز، من الطريق: بلاطة سقف منهارة مستندة إلى جدار من البلوك المكسور، وأصيص فخاري كبير محطّم بين الحطام، وجذع الصنوبرة ينهض من وسطه.',
      'Des gravats à l’emplacement du centre, vus de la route : une dalle effondrée reposant sur un mur de parpaings brisés, un grand pot en terre cuite fracassé parmi les décombres, et le tronc du pin qui s’élève au milieu.',
    ),
  },
  {
    file: 'centre-rubble-interior.jpg',
    folder: 'centre',
    alt: l(
      'A view out from inside the wreckage, framed by a broken floor slab overhead. A rug is draped over the debris in the foreground, household belongings are scattered through the concrete, and the houses of Bint Jbeil are visible on the hillside beyond.',
      'مشهد من داخل الحطام إلى الخارج، تؤطّره بلاطة سقف مكسورة في الأعلى. سجادة ملقاة فوق الركام في المقدمة، وأغراض منزلية متناثرة بين الباطون، وبيوت بنت جبيل تظهر على السفح في الخلفية.',
      'Une vue depuis l’intérieur des décombres, encadrée par une dalle brisée au-dessus. Un tapis est jeté sur les gravats au premier plan, des affaires domestiques sont éparpillées dans le béton, et les maisons de Bint Jbeil se découpent sur la colline au fond.',
    ),
  },
]

// --- Courses and workshops -------------------------------------------------

export const COURSES: ArchiveImage[] = [
  {
    file: 'class-session.jpg',
    folder: 'courses',
    alt: l(
      'A full classroom at the centre, young men and women in face masks seated at wooden desks with folders and notebooks in front of them.',
      'صف ممتلئ في المركز، شبان وشابات بكمامات يجلسون إلى مقاعد خشبية أمامهم ملفات ودفاتر.',
      'Une salle de classe pleine au centre : des jeunes gens masqués assis à des pupitres en bois, dossiers et cahiers devant eux.',
    ),
  },
  {
    file: 'unicef-training-session.jpg',
    folder: 'courses',
    alt: l(
      'A trainer standing with a laptop in front of a small group in a classroom, a whiteboard behind him and a UNICEF banner in the corner of the room.',
      'مدرّب يقف حاملاً حاسوباً محمولاً أمام مجموعة صغيرة في قاعة، خلفه لوح أبيض ولافتة اليونيسف في زاوية الغرفة.',
      'Un formateur debout, ordinateur portable en main, devant un petit groupe en salle de classe ; un tableau blanc derrière lui et une banderole UNICEF dans un angle de la pièce.',
    ),
  },
  {
    file: 'baking-workshop-dough.jpg',
    folder: 'courses',
    alt: l(
      'A woman in a headscarf and apron lifting a sheet of dough at a work table in the centre’s kitchen, a row of shaped pastries laid out in front of her.',
      'امرأة بحجاب ومريلة ترفع رقاقة عجين على طاولة العمل في مطبخ المركز، وأمامها صفّ من المعجّنات المشكّلة.',
      'Une femme en foulard et tablier soulève une feuille de pâte sur un plan de travail dans la cuisine du centre, une rangée de pâtisseries façonnées devant elle.',
    ),
  },
  {
    file: 'pastry-course-kitchen.jpg',
    folder: 'courses',
    alt: l(
      'Trainees in hairnets and masks gathered around a stainless-steel table in the centre’s kitchen while an instructor works a tray of pastries.',
      'متدرّبات بشباك شعر وكمامات يتحلّقن حول طاولة من الستانلس في مطبخ المركز بينما يعمل المدرّب على صينية معجّنات.',
      'Des stagiaires en charlottes et masques rassemblés autour d’une table en inox dans la cuisine du centre pendant qu’un formateur travaille une plaque de pâtisseries.',
    ),
  },
  {
    file: 'pastry-course-trays.jpg',
    folder: 'courses',
    alt: l(
      'Six trainees in hairnets, masks and gloves standing behind a work table in the kitchen with trays of freshly baked pastries in front of them.',
      'ست متدرّبات بشباك شعر وكمامات وقفازات يقفن خلف طاولة العمل في المطبخ وأمامهنّ صواني معجّنات طازجة.',
      'Six stagiaires en charlottes, masques et gants derrière un plan de travail dans la cuisine, des plaques de pâtisseries fraîchement cuites devant elles.',
    ),
  },
  {
    file: 'first-aid-training.jpg',
    folder: 'courses',
    alt: l(
      'A practical care session in progress: participants around a bed made up with a white sheet, one of them holding up a folded cloth while the group watches.',
      'حصة رعاية عملية جارية: مشاركات حول سرير مفروش بملاءة بيضاء، إحداهنّ ترفع قطعة قماش مطوية والمجموعة تتابع.',
      'Une séance de soins pratiques : des participantes autour d’un lit fait d’un drap blanc, l’une d’elles tenant un linge plié tandis que le groupe observe.',
    ),
  },
  {
    file: 'orientation-session.jpg',
    folder: 'courses',
    alt: l(
      'An orientation session in a bright classroom with the hills visible through the windows, a group of masked young people seated at tables and a man in a suit addressing them from the side.',
      'جلسة تعريفية في صف مضيء تظهر التلال من نوافذه، مجموعة من الشباب بكمامات يجلسون إلى الطاولات ورجل ببذلة يخاطبهم من الجانب.',
      'Une séance d’orientation dans une salle lumineuse ouvrant sur les collines : un groupe de jeunes masqués assis à des tables et un homme en costume qui s’adresse à eux depuis le côté.',
    ),
  },
  {
    file: 'sewing-workshop.jpg',
    folder: 'courses',
    alt: l(
      'The sewing workshop: three young women working at electric sewing machines with offcuts of fabric on the table and rails of finished clothing along the wall behind them.',
      'ورشة الخياطة: ثلاث شابات يعملن على ماكينات خياطة كهربائية وقصاصات القماش على الطاولة ورفوف الألبسة الجاهزة على الجدار خلفهنّ.',
      'L’atelier de couture : trois jeunes femmes travaillant sur des machines à coudre électriques, des chutes de tissu sur la table et des portants de vêtements finis contre le mur.',
    ),
  },
  {
    file: 'food-preserving-workshop.jpg',
    folder: 'courses',
    alt: l(
      'A food-preserving workshop held outdoors: participants in gloves and masks cutting red peppers into crates and buckets set out on the ground.',
      'ورشة لحفظ المونة في الهواء الطلق: مشاركات بقفازات وكمامات يقطّعن الفليفلة الحمراء في صناديق ودلاء موضوعة على الأرض.',
      'Un atelier de conserves en plein air : des participantes gantées et masquées découpent des poivrons rouges dans des cagettes et des seaux posés au sol.',
    ),
  },
  {
    file: 'crafts-workshop.jpg',
    folder: 'courses',
    alt: l(
      'A crafts class in a room with patterned wallpaper, a dozen young women seated close together around a long table working with their hands.',
      'صف حرف يدوية في غرفة بورق جدران منقوش، عشرات الشابات يجلسن متقاربات حول طاولة طويلة ويعملن بأيديهنّ.',
      'Un cours d’artisanat dans une salle au papier peint à motifs : une douzaine de jeunes femmes assises serrées autour d’une longue table, travaillant de leurs mains.',
    ),
  },
  {
    file: 'basketry-workshop.jpg',
    folder: 'courses',
    alt: l(
      'A basketry demonstration: an instructor seated at a desk facing a semicircle of participants, with bundles of woven cane and finished baskets on the floor beside him.',
      'عرض في صناعة السلال: مدرّب يجلس إلى طاولة أمام نصف دائرة من المشاركين، وإلى جانبه على الأرض حزم من القصب المضفور وسلال جاهزة.',
      'Une démonstration de vannerie : un formateur assis à un bureau face à un demi-cercle de participants, des bottes de rotin tressé et des paniers finis à ses pieds.',
    ),
  },
  {
    file: 'womens-workshop.jpg',
    folder: 'courses',
    alt: l(
      'A women’s workshop under tall arched windows, participants seated at tables in small groups with an organiser standing among them.',
      'ورشة نسائية تحت نوافذ مقوّسة عالية، مشاركات يجلسن إلى الطاولات في مجموعات صغيرة ومنظّم يقف بينهنّ.',
      'Un atelier féminin sous de hautes fenêtres en arc : des participantes assises par petits groupes autour des tables, un organisateur debout parmi elles.',
    ),
  },
  {
    file: 'gift-making-workshop.jpg',
    folder: 'courses',
    alt: l(
      'Young women around a table wrapping gifts in purple tissue and organza during a craft session at the centre.',
      'شابات حول طاولة يغلّفن الهدايا بورق بنفسجي وقماش أورغانزا خلال حصة أشغال يدوية في المركز.',
      'De jeunes femmes autour d’une table emballant des cadeaux dans du papier de soie et de l’organza violets lors d’un atelier créatif au centre.',
    ),
  },
  {
    file: 'nursing-cohort-hall.jpg',
    folder: 'courses',
    alt: l(
      'A cohort of nursing trainees in white uniforms and headscarves seated along the wall of a hall, waiting for a session to begin.',
      'فوج من متدرّبات التمريض بالزيّ الأبيض والحجاب يجلسن بمحاذاة جدار القاعة بانتظار بدء الجلسة.',
      'Une promotion d’élèves infirmières en uniforme blanc et foulard, assises le long du mur d’une salle, attendant le début d’une séance.',
    ),
  },
  {
    file: 'nursing-cohort-outdoors.jpg',
    folder: 'courses',
    alt: l(
      'A group photograph of nursing trainees in white uniforms with their instructors outside the centre, the hills of Bint Jbeil behind them.',
      'صورة جماعية لمتدرّبات التمريض بالزيّ الأبيض مع مدرّبيهنّ خارج المركز، وتلال بنت جبيل خلفهم.',
      'Photo de groupe des élèves infirmières en uniforme blanc avec leurs formateurs devant le centre, les collines de Bint Jbeil en arrière-plan.',
    ),
  },
  {
    file: 'nursing-students-visit.jpg',
    folder: 'courses',
    alt: l(
      'Nursing trainees and their instructors photographed together during a visit to a public institution, one of them holding a bouquet.',
      'متدرّبات التمريض ومدرّبوهنّ في صورة جماعية خلال زيارة إلى مؤسسة عامة، إحداهنّ تحمل باقة ورد.',
      'Des élèves infirmières et leurs formateurs photographiés ensemble lors d’une visite dans une institution publique, l’une d’elles tenant un bouquet.',
    ),
  },
  {
    file: 'saj-bread-workshop.jpg',
    folder: 'courses',
    alt: l(
      'A traditional bread workshop in the courtyard: a woman stretching markouk dough over a domed saj, with trays of dough and rounds of flatbread laid out on the ground beside her.',
      'ورشة خبز تقليدي في الباحة: امرأة تمدّ عجين المرقوق على صاج مقبّب، وإلى جانبها على الأرض صواني العجين وأرغفة الخبز.',
      'Un atelier de pain traditionnel dans la cour : une femme étire la pâte à markouk sur un saj bombé, des plateaux de pâte et des galettes posés au sol à côté d’elle.',
    ),
  },
  {
    file: 'young-mens-class.jpg',
    folder: 'courses',
    alt: l(
      'A classroom of young men seated at desks in a session at the centre, some listening, some talking among themselves.',
      'صف من الشبان يجلسون إلى المقاعد في حصة داخل المركز، بعضهم يصغي وبعضهم يتحدّث فيما بينهم.',
      'Une salle de classe de jeunes hommes assis à leurs pupitres pendant une session au centre, certains écoutant, d’autres discutant entre eux.',
    ),
  },
]

// --- Community life --------------------------------------------------------

export const COMMUNITY: ArchiveImage[] = [
  {
    file: 'students-on-the-steps.jpg',
    folder: 'community',
    alt: l(
      'A group of students crowded together on the centre’s stone entrance steps, arms raised and smiling, with an older man in a suit seated at the front of the group.',
      'مجموعة من الطلاب متجمّعين على درج المدخل الحجري للمركز، أيديهم مرفوعة ووجوههم مبتسمة، ورجل مسنّ ببذلة يجلس في مقدمة المجموعة.',
      'Un groupe d’étudiants massés sur l’escalier en pierre du centre, bras levés et sourires aux lèvres, un homme âgé en costume assis devant eux.',
    ),
    caption: l(
      'The same steps that appear, buried under rubble, in the photographs taken after November 2024.',
      'الدرج نفسه الذي يظهر مطموراً بالركام في الصور الملتقطة بعد تشرين الثاني ٢٠٢٤.',
      'Le même escalier que l’on retrouve, enseveli sous les gravats, sur les photographies prises après novembre 2024.',
    ),
  },
  {
    file: 'certificate-ceremony.jpg',
    folder: 'community',
    alt: l(
      'A certificate ceremony: a row of women holding their framed certificates up to the camera, standing with the course director.',
      'حفل توزيع شهادات: صفّ من النساء يرفعن شهاداتهنّ نحو الكاميرا، ويقفن إلى جانب مدير الدورة.',
      'Une remise de certificats : une rangée de femmes brandissant leurs diplômes vers l’objectif, aux côtés du directeur de la formation.',
    ),
  },
  {
    file: 'graduation-celebration.jpg',
    folder: 'community',
    alt: l(
      'A graduation celebration with cakes laid out on a table, graduates applauding around them and an older man cutting the first slice.',
      'احتفال تخرّج والكاتوهات مصفوفة على الطاولة، الخرّيجون يصفّقون حولها ورجل مسنّ يقطع أول قطعة.',
      'Une fête de remise de diplômes : des gâteaux disposés sur une table, les diplômés applaudissant autour et un homme âgé coupant la première part.',
    ),
  },
  {
    file: 'training-cohort-group.jpg',
    folder: 'community',
    alt: l(
      'A large group photograph of a training cohort — around thirty women and young people wearing name badges — taken in the centre’s main hall.',
      'صورة جماعية كبيرة لفوج تدريبي — نحو ثلاثين امرأة وشاباً يحملون بطاقات أسماء — التُقطت في القاعة الرئيسية للمركز.',
      'Photo de groupe d’une promotion de formation — une trentaine de femmes et de jeunes portant des badges — prise dans la grande salle du centre.',
    ),
  },
  {
    file: 'theatre-performance.jpg',
    folder: 'community',
    alt: l(
      'A theatre performance on the centre’s stage, a dozen actors in traditional Lebanese costume lined up in front of a painted stone-wall backdrop, with the audience seated below.',
      'عرض مسرحي على خشبة المركز، عشرات الممثلين بالأزياء اللبنانية التقليدية يصطفّون أمام خلفية مرسومة على شكل جدار حجري، والجمهور يجلس في الأسفل.',
      'Une représentation théâtrale sur la scène du centre : une douzaine d’acteurs en costume libanais traditionnel alignés devant un décor de mur de pierre peint, le public assis en contrebas.',
    ),
  },
  {
    file: 'awareness-lecture.jpg',
    folder: 'community',
    alt: l(
      'A speaker addressing a seated audience at an awareness session, a projected slide bearing the Lebanese cedar on the screen behind her.',
      'متحدّثة تخاطب جمهوراً جالساً في جلسة توعية، وخلفها على الشاشة شريحة معروضة تحمل الأرزة اللبنانية.',
      'Une intervenante s’adressant à un public assis lors d’une séance de sensibilisation, une diapositive à l’effigie du cèdre libanais projetée derrière elle.',
    ),
  },
  {
    file: 'sports-club-appeal.jpg',
    folder: 'community',
    alt: l(
      'A man speaking from a lectern in front of a projected slide carrying the crest of the Lebanese Sports Club of Bint Jbeil and an appeal made jointly with the town’s educational institutions.',
      'رجل يتحدّث من على المنبر أمام شريحة معروضة تحمل شعار النادي اللبناني الرياضي في بنت جبيل ونداءً مشتركاً مع المؤسسات التربوية في البلدة.',
      'Un homme s’exprimant depuis un pupitre devant une diapositive portant l’emblème du Club sportif libanais de Bint Jbeil et un appel lancé conjointement avec les établissements éducatifs de la ville.',
    ),
    caption: l(
      'Human’s Duty grew out of the Lebanese Sports Club, which had been running youth activities in the town since 2004.',
      'نشأ «واجب الإنسان» من رحم النادي اللبناني الرياضي الذي كان ينظّم أنشطة الشباب في البلدة منذ عام ٢٠٠٤.',
      'Human’s Duty est né du Club sportif libanais, qui animait des activités pour les jeunes de la ville depuis 2004.',
    ),
  },
  {
    file: 'public-assembly.jpg',
    folder: 'community',
    alt: l(
      'A public assembly in a packed hall, a long table of speakers at the front and the audience filling the room to the back wall.',
      'اجتماع عام في قاعة مكتظّة، طاولة طويلة للمتحدّثين في المقدمة والجمهور يملأ الغرفة حتى الجدار الخلفي.',
      'Une assemblée publique dans une salle comble : une longue table d’intervenants au premier plan et le public occupant la salle jusqu’au fond.',
    ),
  },
  {
    file: 'community-lecture-hall.jpg',
    folder: 'community',
    alt: l(
      'A community lecture: rows of seated men filling a hall, with a speaker standing at the front beside a projection screen.',
      'محاضرة مجتمعية: صفوف من الرجال الجالسين تملأ القاعة، ومحاضر يقف في المقدمة إلى جانب شاشة العرض.',
      'Une conférence communautaire : des rangées d’hommes assis remplissent la salle, un orateur debout au premier plan près d’un écran de projection.',
    ),
  },
  {
    file: 'heritage-day-bint-jbeil.jpg',
    folder: 'community',
    alt: l(
      'Heritage Day in Bint Jbeil: neighbours seated in the shade of an old stone wall under a banner and two Lebanese flags.',
      'يوم التراث في بنت جبيل: الجيران يجلسون في ظلّ جدار حجري قديم تحت لافتة وعلمين لبنانيين.',
      'La Journée du patrimoine à Bint Jbeil : des voisins assis à l’ombre d’un vieux mur de pierre, sous une banderole et deux drapeaux libanais.',
    ),
  },
  {
    file: 'civic-ceremony.jpg',
    folder: 'community',
    alt: l(
      'A civic ceremony at the centre, officials in suits presenting an embroidered gift while a crowd looks on from the doorway.',
      'مراسم رسمية في المركز، مسؤولون ببذلات يقدّمون هدية مطرّزة بينما يتابع الحضور من عند المدخل.',
      'Une cérémonie officielle au centre : des responsables en costume remettent un présent brodé tandis qu’une foule observe depuis l’entrée.',
    ),
  },
  {
    file: 'sports-awards-ceremony.jpg',
    folder: 'community',
    alt: l(
      'An awards ceremony of the sports club: athletes wearing their medals lined up with officials and trophies on the table in front of them.',
      'حفل جوائز للنادي الرياضي: رياضيون يضعون ميدالياتهم يصطفّون مع المسؤولين والكؤوس على الطاولة أمامهم.',
      'Une remise de prix du club sportif : des athlètes portant leurs médailles alignés avec les responsables, les trophées posés sur la table devant eux.',
    ),
  },
  {
    file: 'strength-competition.jpg',
    folder: 'community',
    alt: l(
      'A strength competition held outdoors, a competitor pressing a concrete cylinder overhead while another waits his turn.',
      'مسابقة قوة في الهواء الطلق، متبارٍ يرفع أسطوانة باطونية فوق رأسه بينما ينتظر آخر دوره.',
      'Un concours de force en plein air : un compétiteur soulève un cylindre de béton au-dessus de sa tête pendant qu’un autre attend son tour.',
    ),
  },
  {
    file: 'youth-volunteer-day.jpg',
    folder: 'community',
    alt: l(
      'A youth volunteer day on the hillside outside town, a group of young men working together on a length of pipe among the olive trees.',
      'يوم تطوّعي شبابي على السفح خارج البلدة، مجموعة من الشبان يعملون معاً على أنبوب بين أشجار الزيتون.',
      'Une journée de volontariat des jeunes sur la colline à l’extérieur de la ville : un groupe de jeunes hommes travaillant ensemble sur une conduite parmi les oliviers.',
    ),
  },
  {
    file: 'childrens-day.jpg',
    folder: 'community',
    alt: l(
      'A children’s day at the centre: dozens of children and teenagers holding gift bags, gathered in the hall in front of the projection screen and the club’s trophy cabinet.',
      'يوم للأطفال في المركز: عشرات الأطفال واليافعين يحملون أكياس الهدايا، مجتمعين في القاعة أمام شاشة العرض وخزانة كؤوس النادي.',
      'Une journée des enfants au centre : des dizaines d’enfants et d’adolescents tenant des sacs-cadeaux, réunis dans la salle devant l’écran de projection et la vitrine à trophées du club.',
    ),
  },
]

export const LOGO: ArchiveImage = {
  file: 'humans-duty-logo.png',
  folder: 'brand',
  alt: l(
    'The Human’s Duty logo: an open green hand held inside a broken blue circle.',
    'شعار «واجب الإنسان»: كفّ خضراء مفتوحة داخل دائرة زرقاء مفتوحة.',
    'Le logo Human’s Duty : une main verte ouverte à l’intérieur d’un cercle bleu ouvert.',
  ),
}

export const ALL_IMAGES: ArchiveImage[] = [LOGO, ...BUILDING, ...COURSES, ...COMMUNITY]
