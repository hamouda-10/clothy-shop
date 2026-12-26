export type SheetKey =
  | 'ga'
  | 'gb'
  | 'ba'
  | 'bb'
  | 'fa'
  | 'fb'
  | 'ka'
  | 'kb'
  | 'to'
  | 'bu';

export type CropBox = [number, number, number, number]; // [left, top, right, bottom]

export interface SheetDef {
  key: SheetKey;
  width: number;
  height: number;
  url: string;
  halfUrl?: string;
}

export const SHEETS: Record<SheetKey, SheetDef> = {
  ga: {
    key: 'ga',
    width: 3504,
    height: 2336,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_130948_bc466fe1-ce2e-430e-bf6e-50381327a43b.png&w=3504&q=85',
    halfUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_130948_bc466fe1-ce2e-430e-bf6e-50381327a43b.png&w=1752&q=85',
  },
  gb: {
    key: 'gb',
    width: 3504,
    height: 2336,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_130951_8ce94d2a-18ee-46af-b287-38478a7e0a47.png&w=3504&q=85',
    halfUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_130951_8ce94d2a-18ee-46af-b287-38478a7e0a47.png&w=1752&q=85',
  },
  ba: {
    key: 'ba',
    width: 3504,
    height: 2336,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_131118_991d8284-5a8b-425d-b3de-e01161e9d6a3.png&w=3504&q=85',
    halfUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_131118_991d8284-5a8b-425d-b3de-e01161e9d6a3.png&w=1752&q=85',
  },
  bb: {
    key: 'bb',
    width: 3504,
    height: 2336,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_131121_da210fad-d671-484e-a3e2-4f6f6b40cdf6.png&w=3504&q=85',
    halfUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_131121_da210fad-d671-484e-a3e2-4f6f6b40cdf6.png&w=1752&q=85',
  },
  fa: {
    key: 'fa',
    width: 2048,
    height: 1360,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_130943_493674f4-44d7-4a74-9681-2cf6f90a336c.png&w=2048&q=85',
  },
  fb: {
    key: 'fb',
    width: 2048,
    height: 1360,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_130945_2fe530c0-6270-422e-b44b-fc133544ac65.png&w=2048&q=85',
  },
  ka: {
    key: 'ka',
    width: 2048,
    height: 1360,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_131106_caf99e42-7b0a-4b59-a16f-b3921929965c.png&w=2048&q=85',
  },
  kb: {
    key: 'kb',
    width: 2048,
    height: 1360,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_131114_7cec8160-de6c-4427-887c-ced10275c8ca.png&w=2048&q=85',
  },
  to: {
    key: 'to',
    width: 2048,
    height: 1360,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_130958_05ee5ac8-a91c-4e8d-8da1-49886d208b35.png&w=2048&q=85',
  },
  bu: {
    key: 'bu',
    width: 2048,
    height: 1360,
    url: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261225_131128_9b5c56dd-1939-4ae5-b02c-48a090535321.png&w=2048&q=85',
  },
};

export const TOTE_BOXES: Record<'tote' | 'woodHanger' | 'clipHanger', CropBox> = {
  tote: [72, 16, 976, 1324],
  woodHanger: [1092, 128, 1976, 660],
  clipHanger: [1124, 820, 1944, 1240],
};

export type HangerClip =
  | { type: 'neck'; left: number; right: number; sideLow: number; centre: number }
  | { type: 'flat'; y: number }
  | { type: 'polygon'; points: Array<[number, number]> };

export type GarmentCategory =
  | 'معاطف'
  | 'قمصان'
  | 'بناطيل'
  | 'سالوبيت'
  | 'مرايل'
  | 'سترات'
  | 'تريكو';

export interface Garment {
  id: number; // 1..12
  slug: string;
  name: string;
  category: GarmentCategory;
  price: number; // Egyptian Pound (EGP)
  colorName: string;
  colorHex: string;
  composition: string;
  sizes: string[];
  defaultSize: string;
  materialLines: [string, string];
  textLines: [string, string];
  shortText: string;
  railHeight: number; // in u
  isTall: boolean;
  isTrouser: boolean;
  frontSheet: 'ga' | 'gb';
  backSheet: 'ba' | 'bb';
  frontBox: CropBox;
  backBox: CropBox;
  bunchBox: CropBox;
  clip: HangerClip;
  inStock: number;
  isFeatured?: boolean;
}

export const GARMENTS: Garment[] = [
  {
    id: 1,
    slug: 'chore-coat',
    name: 'معطف العمل الزيتوني',
    category: 'معاطف',
    price: 4850,
    colorName: 'زيتوني داكن',
    colorHex: '#595f48',
    composition: '١٠٠٪ قطن كانفاس ثقيل',
    sizes: ['XS', 'S', 'M', 'L'],
    defaultSize: 'M',
    materialLines: ['كانفاس قطني زيتوني بقصّة واسعة', 'ثلاثة جيوب خارجية وأزرار قرن'],
    textLines: ['معطف متين لصباحات الريّ الرطبة', 'قماشه يزداد نعومة وجمالاً مع كل استخدام.'],
    shortText: 'كانفاس قطني متين، قصّة مريحة وجيوب عملية.',
    railHeight: 252,
    isTall: false,
    isTrouser: false,
    frontSheet: 'ga',
    backSheet: 'ba',
    frontBox: [196, 44, 972, 1080],
    backBox: [192, 28, 968, 1080],
    bunchBox: [12, 124, 504, 420],
    clip: { type: 'neck', left: 191, right: 268, sideLow: 108, centre: 92 },
    inStock: 14,
    isFeatured: true,
  },
  {
    id: 2,
    slug: 'clay-overshirt',
    name: 'قميص الطمي الثقيل',
    category: 'قمصان',
    price: 2450,
    colorName: 'طمي فخّاري',
    colorHex: '#a35d42',
    composition: '١٠٠٪ قطن تويل مصقول',
    sizes: ['S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    materialLines: ['تويل قطني ناعم بقصّة مستقيمة', 'جيب صدر عميق وحافة سفلية منحنية'],
    textLines: ['طبقة خفيفة مريحة لأمسيات الحديقة المعتدلة', 'مصبوغ بلون أواني الفخّار الدافئة.'],
    shortText: 'تويل قطني ناعم بقصّة مستقيمة وحافة منحنية.',
    railHeight: 252,
    isTall: false,
    isTrouser: false,
    frontSheet: 'ga',
    backSheet: 'ba',
    frontBox: [1388, 44, 2112, 1080],
    backBox: [1376, 28, 2124, 1092],
    bunchBox: [520, 120, 1016, 416],
    clip: { type: 'neck', left: 191, right: 270, sideLow: 117, centre: 96 },
    inStock: 19,
  },
  {
    id: 3,
    slug: 'allotment-dungaree',
    name: 'سالوبيت المزرعة الدنيم',
    category: 'سالوبيت',
    price: 3950,
    colorName: 'دنيم مغسول',
    colorHex: '#4b5f78',
    composition: '١٠٠٪ دنيم قطني مغسول',
    sizes: ['XS', 'S', 'M', 'L'],
    defaultSize: 'M',
    materialLines: ['دنيم تويل مغسول بقصّة واسعة', 'جيوب أدوات متعددة وأحزمة قابلة للتعديل'],
    textLines: ['سالوبيت صُمم خصيصاً للعمل اليومي في الأرض', 'من دنيم قوي يلين ويريح الحركة مع الوقت.'],
    shortText: 'دنيم مغسول مريح مزوّد بجيوب أدوات عملية.',
    railHeight: 405,
    isTall: true,
    isTrouser: false,
    frontSheet: 'ga',
    backSheet: 'ba',
    frontBox: [2736, 20, 3104, 1128],
    backBox: [2728, 12, 3112, 1132],
    bunchBox: [1032, 124, 1528, 416],
    clip: {
      type: 'polygon',
      points: [
        [88, 167],
        [121, 152],
        [152, 230],
        [183, 300],
        [273, 300],
        [300, 235],
        [333, 152],
        [367, 165],
        [362, 215],
        [330, 300],
        [460, 300],
        [460, 1385],
        [0, 1385],
        [0, 300],
        [122, 300],
        [98, 215],
      ],
    },
    inStock: 9,
    isFeatured: true,
  },
  {
    id: 4,
    slug: 'bench-apron',
    name: 'مريلة المشتل القماشية',
    category: 'مرايل',
    price: 1450,
    colorName: 'كريمي طبيعي',
    colorHex: '#d9d2c5',
    composition: 'كانفاس قطني ثقيل وحزام جلد',
    sizes: ['ONE', 'TALL'],
    defaultSize: 'ONE',
    materialLines: ['كانفاس كريمي سميك بحزام كتف جلدي', 'جيبان عميقان وأربطة خصر طويلة'],
    textLines: ['مريلة طويلة لأعمال التشتيل والتقليم', 'تتسع بسهولة لخيوط الربط ومجرفة اليد.'],
    shortText: 'كانفاس ثقيل بحزام جلدي وجيبين عميقين.',
    railHeight: 330,
    isTall: true,
    isTrouser: false,
    frontSheet: 'ga',
    backSheet: 'ba',
    frontBox: [360, 1200, 812, 2296],
    backBox: [352, 1196, 816, 2300],
    bunchBox: [1544, 120, 2036, 428],
    clip: {
      type: 'polygon',
      points: [
        [0, 300],
        [20, 270],
        [60, 225],
        [135, 232],
        [140, 200],
        [175, 138],
        [181, 165],
        [163, 268],
        [306, 268],
        [306, 225],
        [287, 140],
        [318, 185],
        [342, 270],
        [460, 300],
        [460, 1116],
        [0, 1116],
      ],
    },
    inStock: 26,
  },
  {
    id: 5,
    slug: 'striped-shirt',
    name: 'قميص الصوبة المقلّم',
    category: 'قمصان',
    price: 1850,
    colorName: 'أبيض وخطوط نيلي',
    colorHex: '#6c8094',
    composition: '١٠٠٪ قطن بوبلين مسامي',
    sizes: ['XS', 'S', 'M', 'L'],
    defaultSize: 'S',
    materialLines: ['بوبلين قطني مقلّم بقصّة منسدلة', 'ياقة بأزرار وجيب أمامي أنيق'],
    textLines: ['قميص خفيف ومهوّى لأجواء الصوب الدافئة', 'مصمم بطول عملي يظل ثابتاً أثناء العمل.'],
    shortText: 'بوبلين قطني بارد يتيح حرية حركة كاملة.',
    railHeight: 257,
    isTall: false,
    isTrouser: false,
    frontSheet: 'ga',
    backSheet: 'ba',
    frontBox: [1388, 1204, 2116, 2276],
    backBox: [1384, 1196, 2116, 2284],
    bunchBox: [12, 560, 504, 852],
    clip: { type: 'neck', left: 187, right: 271, sideLow: 118, centre: 90 },
    inStock: 22,
  },
  {
    id: 6,
    slug: 'moss-trouser',
    name: 'بنطلون الطحلب الواسع',
    category: 'بناطيل',
    price: 2950,
    colorName: 'أخضر طحلبي',
    colorHex: '#4f5d4e',
    composition: '١٠٠٪ قطن دريل كثيف',
    sizes: ['34', '36', '38', '40'],
    defaultSize: '38',
    materialLines: ['دريل قطني كثيف بساق واسعة مريحة', 'كسرات أمامية مزدوجة وجيوب جانبية'],
    textLines: ['بنطلون واسع ينثني معك بانسيابية تامة', 'مصمم بكسرات خصر لتسهيل الجلوس والانحناء.'],
    shortText: 'دريل قطني كثيف بكسرات وساق واسعة.',
    railHeight: 345,
    isTall: true,
    isTrouser: true,
    frontSheet: 'ga',
    backSheet: 'ba',
    frontBox: [2664, 1180, 3176, 2296],
    backBox: [2656, 1176, 3184, 2300],
    bunchBox: [524, 588, 1012, 856],
    clip: { type: 'flat', y: 113 },
    inStock: 16,
  },
  {
    id: 7,
    slug: 'quilted-vest',
    name: 'سترة مبطّنة خفيفة',
    category: 'سترات',
    price: 2650,
    colorName: 'زيتي فاتح',
    colorHex: '#6c7356',
    composition: 'قطن خارجي وحشو صوف خفيف',
    sizes: ['XS', 'S', 'M', 'L'],
    defaultSize: 'S',
    materialLines: ['قطن مبطّن بنقشة معينات وحشو دافئ', 'حواف كوردروي متينة وجيبان أماميان'],
    textLines: ['طبقة دافئة تترك الذراعين حرتين تماماً', 'مثالية للحفر والتقليب في الصباحات الباردة.'],
    shortText: 'قطن مبطّن خفيف يجمع الدفء وحرية الحركة.',
    railHeight: 232,
    isTall: false,
    isTrouser: false,
    frontSheet: 'gb',
    backSheet: 'bb',
    frontBox: [392, 20, 1020, 1056],
    backBox: [388, 20, 1020, 1056],
    bunchBox: [1032, 556, 1524, 852],
    clip: { type: 'neck', left: 165, right: 297, sideLow: 150, centre: 116 },
    inStock: 11,
  },
  {
    id: 8,
    slug: 'cream-jumper',
    name: 'بلوفر الصوف الخام',
    category: 'تريكو',
    price: 2400,
    colorName: 'أبيض صوف خام',
    colorHex: '#e3dcd1',
    composition: '١٠٠٪ صوف حملان طبيعي',
    sizes: ['S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    materialLines: ['صوف حملان غير مصبوغ بقصّة مريحة', 'ياقة وأكمام وحافة سفلية مضلّعة'],
    textLines: ['بلوفر ناعم بلونه الطبيعي الأصلي', 'منسوج بسماكة مثالية لبرودة الفجر.'],
    shortText: 'صوف خام طبيعي بقصّة مريحة وأطراف مضلّعة.',
    railHeight: 254,
    isTall: false,
    isTrouser: false,
    frontSheet: 'gb',
    backSheet: 'bb',
    frontBox: [1360, 20, 2136, 1072],
    backBox: [1360, 20, 2144, 1068],
    bunchBox: [1544, 572, 2040, 852],
    clip: { type: 'neck', left: 183, right: 280, sideLow: 117, centre: 93 },
    inStock: 18,
  },
  {
    id: 9,
    slug: 'canvas-trouser',
    name: 'بنطلون الكانفاس المتين',
    category: 'بناطيل',
    price: 3150,
    colorName: 'رملي كاكي',
    colorHex: '#9d9079',
    composition: '١٠٠٪ قطن كانفاس ثقيل',
    sizes: ['34', '36', '38', '40'],
    defaultSize: '38',
    materialLines: ['كانفاس قطني صلب بساق واسعة', 'كسرات أمامية وطول مناسب للثني'],
    textLines: ['بنطلون قوي يتحمّل أحواض التربة والطين', 'مصمم بطول عملي يمكنك ثنيه مرتين بسهولة.'],
    shortText: 'كانفاس قطني قوي بقصّة مريحة وساق واسعة.',
    railHeight: 340,
    isTall: true,
    isTrouser: true,
    frontSheet: 'gb',
    backSheet: 'bb',
    frontBox: [2540, 28, 3068, 1120],
    backBox: [2532, 20, 3072, 1124],
    bunchBox: [12, 1020, 504, 1280],
    clip: { type: 'flat', y: 121 },
    inStock: 12,
  },
  {
    id: 10,
    slug: 'field-jacket',
    name: 'جاكيت الحقل المشمّع',
    category: 'معاطف',
    price: 5450,
    colorName: 'كحلي مشمّع',
    colorHex: '#253140',
    composition: 'قطن مشمّع مقاوم للماء',
    sizes: ['S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    materialLines: ['قطن كحلي مشمّع بياقة كوردروي', 'أربعة جيوب بغطاء وأساور عاصفة'],
    textLines: ['جاكيت مشمّع للأيام الممطرة طوال الموسم', 'يكتسب طابعاً وأناقة أكثر مع مرور السنين.'],
    shortText: 'قطن كحلي مشمّع بأربعة جيوب وياقة كوردروي.',
    railHeight: 264,
    isTall: false,
    isTrouser: false,
    frontSheet: 'gb',
    backSheet: 'bb',
    frontBox: [232, 1156, 1152, 2244],
    backBox: [236, 1148, 1156, 2244],
    bunchBox: [524, 988, 1016, 1280],
    clip: { type: 'neck', left: 203, right: 266, sideLow: 92, centre: 78 },
    inStock: 8,
    isFeatured: true,
  },
  {
    id: 11,
    slug: 'ochre-cardigan',
    name: 'كارديجان المغرة المحبوك',
    category: 'تريكو',
    price: 3350,
    colorName: 'أصفر مغرة',
    colorHex: '#b9883a',
    composition: '١٠٠٪ صوف حملان سميك',
    sizes: ['XS', 'S', 'M', 'L'],
    defaultSize: 'M',
    materialLines: ['حياكة مضلّعة سميكة بقصّة مريحة', 'جيبان أماميان وأزرار قرن طبيعي'],
    textLines: ['كارديجان دافئ لساعات الغروب الأخيرة', 'مجهّز بجيوب عميقة تتسع لأكياس البذور.'],
    shortText: 'صوف حملان سميك محبوك بجيبين أماميين.',
    railHeight: 260,
    isTall: false,
    isTrouser: false,
    frontSheet: 'gb',
    backSheet: 'bb',
    frontBox: [1336, 1156, 2160, 2232],
    backBox: [1328, 1148, 2168, 2232],
    bunchBox: [1032, 996, 1528, 1280],
    clip: { type: 'neck', left: 183, right: 276, sideLow: 118, centre: 92 },
    inStock: 10,
  },
  {
    id: 12,
    slug: 'kneeler-trouser',
    name: 'بنطلون الركبة المدعّم',
    category: 'بناطيل',
    price: 3050,
    colorName: 'فحمي مولسكين',
    colorHex: '#35383c',
    composition: 'قطن مولسكين ثقيل',
    sizes: ['30', '32', '34', '36'],
    defaultSize: '32',
    materialLines: ['مولسكين فحمي بقصّة مستقيمة متينة', 'جيوب خارجية وركب مزدوجة الحماية'],
    textLines: ['بنطلون شديد التحمّل بركبتين مزدوجتين', 'صُنع خصيصاً لساعات العمل الطويلة على الأرض.'],
    shortText: 'مولسكين فحمي مستقيم بركبتين مزدوجتين.',
    railHeight: 350,
    isTall: true,
    isTrouser: true,
    frontSheet: 'gb',
    backSheet: 'bb',
    frontBox: [2544, 1156, 3068, 2296],
    backBox: [2540, 1148, 3072, 2296],
    bunchBox: [1544, 1028, 2036, 1284],
    clip: { type: 'flat', y: 119 },
    inStock: 15,
  },
];

export const GARMENT_BY_ID: Record<number, Garment> = Object.fromEntries(
  GARMENTS.map((g) => [g.id, g])
);

export const CATEGORIES: Array<'الكل' | GarmentCategory> = [
  'الكل',
  'معاطف',
  'قمصان',
  'بناطيل',
  'تريكو',
  'سالوبيت',
  'مرايل',
  'سترات',
];

export interface Look {
  id: number;
  title: string;
  caption: string;
  pieceIds: number[];
  frontSheet: 'fa' | 'fb';
  backSheet: 'ka' | 'kb';
  frontBox: CropBox;
  frontBodyCentreX: number;
  backBox: CropBox;
  backBodyCentreX: number;
  alt: string;
}

export const LOOKS: Look[] = [
  {
    id: 1,
    title: 'إطلالة الصباح الأولى',
    caption: 'ثلاث قطع · على العارضة',
    pieceIds: [1, 5, 9],
    frontSheet: 'fa',
    backSheet: 'ka',
    frontBox: [72, 40, 632, 1320],
    frontBodyCentreX: 405,
    backBox: [140, 32, 720, 1332],
    backBodyCentreX: 372,
    alt: 'امرأة ترتدي معطف العمل وقميصاً مقلماً وبنطلون كانفاس وتحمل رشاش ماء',
  },
  {
    id: 2,
    title: 'إطلالة التشتيل اليومي',
    caption: 'قطعتان · على العارض',
    pieceIds: [2, 4],
    frontSheet: 'fa',
    backSheet: 'ka',
    frontBox: [1412, 52, 1916, 1316],
    frontBodyCentreX: 1650,
    backBox: [1384, 32, 1892, 1332],
    backBodyCentreX: 1652,
    alt: 'رجل يرتدي قميص الطمي ومريلة المشتل ويحمل مجرفة يدوية',
  },
  {
    id: 3,
    title: 'إطلالة موسم الحصاد',
    caption: 'ثلاث قطع · على العارضة',
    pieceIds: [7, 8, 6],
    frontSheet: 'fb',
    backSheet: 'kb',
    frontBox: [48, 20, 608, 1340],
    frontBodyCentreX: 398,
    backBox: [132, 16, 668, 1340],
    backBodyCentreX: 356,
    alt: 'امرأة ترتدي السترة المبطنة وبلوفر الصوف الخام وبنطلون الطحلب وتحمل سلة',
  },
  {
    id: 4,
    title: 'إطلالة الأيام الممطرة',
    caption: 'ثلاث قطع · على العارض',
    pieceIds: [10, 8, 12],
    frontSheet: 'fb',
    backSheet: 'kb',
    frontBox: [752, 8, 1272, 1340],
    frontBodyCentreX: 1030,
    backBox: [744, 8, 1284, 1340],
    backBodyCentreX: 1000,
    alt: 'رجل يرتدي جاكيت الحقل المشمع وبلوفر الصوف الخام وبنطلون الركبة المدعم مع شوكة حديقة',
  },
  {
    id: 5,
    title: 'إطلالة غروب المشتل',
    caption: 'ثلاث قطع · على العارضة',
    pieceIds: [11, 5, 6],
    frontSheet: 'fb',
    backSheet: 'kb',
    frontBox: [1440, 32, 1928, 1340],
    frontBodyCentreX: 1675,
    backBox: [1412, 28, 1916, 1340],
    backBodyCentreX: 1676,
    alt: 'امرأة ترتدي كارديجان المغرة وقميصاً مقلماً وبنطلون الطحلب وتحمل أصيص أعشاب',
  },
  {
    id: 6,
    title: 'إطلالة الشتلات الجديدة',
    caption: 'قطعتان · على العارض',
    pieceIds: [3, 8],
    frontSheet: 'fa',
    backSheet: 'ka',
    frontBox: [796, 40, 1248, 1316],
    frontBodyCentreX: 1024,
    backBox: [784, 28, 1240, 1332],
    backBodyCentreX: 1012,
    alt: 'رجل يرتدي سالوبيت المزرعة الدنيم وبلوفر الصوف الخام ويحمل شتلات زراعية',
  },
];

export interface Governorate {
  id: string;
  name: string;
  shippingFee: number; // EGP
  eta: string;
}

export const GOVERNORATES: Governorate[] = [
  { id: 'cairo', name: 'القاهرة الكبرى', shippingFee: 65, eta: '١ – ٢ يوم عمل' },
  { id: 'giza', name: 'الجيزة', shippingFee: 65, eta: '١ – ٢ يوم عمل' },
  { id: 'alex', name: 'الإسكندرية', shippingFee: 85, eta: '٢ – ٣ أيام عمل' },
  { id: 'delta', name: 'الدلتا والقناة', shippingFee: 95, eta: '٢ – ٤ أيام عمل' },
  { id: 'upper', name: 'صعيد مصر', shippingFee: 115, eta: '٣ – ٥ أيام عمل' },
  { id: 'redsea', name: 'الساحل والبحر الأحمر', shippingFee: 125, eta: '٣ – ٥ أيام عمل' },
];

export const FREE_SHIPPING_THRESHOLD = 6000;
export const COD_FEE = 50;

export type PaymentMethodId = 'cod' | 'instapay' | 'wallet' | 'card' | 'fawry';

export interface PaymentMethodDef {
  id: PaymentMethodId;
  label: string;
  shortDesc: string;
  extraFee?: number;
}

export const PAYMENT_METHODS: PaymentMethodDef[] = [
  {
    id: 'cod',
    label: 'الدفع عند الاستلام',
    shortDesc: 'ادفع نقداً للمندوب عند وصول الطلب ومعاينته',
    extraFee: COD_FEE,
  },
  {
    id: 'instapay',
    label: 'إنستاباي (InstaPay)',
    shortDesc: 'تحويل فوري بالجنيه المصري إلى حساب المتجر بدون عمولة',
  },
  {
    id: 'wallet',
    label: 'المحافظ الإلكترونية',
    shortDesc: 'فودافون كاش، أورانج كاش، اتصالات كاش أو WE Pay',
  },
  {
    id: 'card',
    label: 'بطاقة بنكية أو ميزة',
    shortDesc: 'فيزا، ماستركارد أو بطاقة ميزة المحلية',
  },
  {
    id: 'fawry',
    label: 'فوري (Fawry Pay)',
    shortDesc: 'احصل على كود دفع فوري صالح لمدة ٢٤ ساعة بأي منفذ',
  },
];

export const INITIAL_CART_ITEMS: Array<{ garmentId: number; size: string; qty: number }> = [
  { garmentId: 1, size: 'M', qty: 1 },
  { garmentId: 4, size: 'ONE', qty: 1 },
  { garmentId: 5, size: 'S', qty: 1 },
  { garmentId: 9, size: '38', qty: 1 },
];
