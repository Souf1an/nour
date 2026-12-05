/**
 * NOUR catalogue source: categories, colours, sizes, pricing config and 24 products,
 * written by hand for readability. `src/data/index.ts` normalises it into the domain
 * model (centimes, variants, SKUs, image URLs).
 *
 * Prices are in whole MAD here. Product photos are Unsplash images (Unsplash License),
 * served from Unsplash's CDN through next/image.
 */

type L10n = { en: string; fr: string; ar: string };

export type SeedColor = { code: string; hex: string; name: L10n };
export type SeedImage = {
  /** Unsplash photo id (images.unsplash.com/<id>) */
  unsplash: string;
  photographer: string;
  page: string;
  /** Show this image only when this colour is selected (null = all colours). */
  color?: string;
};
export type SeedProduct = {
  slug: string;
  category: string;
  priceMad: number;
  compareAtMad?: number;
  featured?: boolean;
  colors: string[];
  sizes: string[];
  name: L10n;
  description: L10n;
  details: L10n;
  images: SeedImage[];
  /** Stock overrides: "color/size" → quantity (to create sold-out and low-stock states). */
  stock?: Record<string, number>;
};

// ── Reference data ─────────────────────────────────────────────────────────

export const sizes = ["XS", "S", "M", "L", "XL", "ONE"] as const;
const APPAREL = ["XS", "S", "M", "L", "XL"];
const ONE = ["ONE"];

export const colors: SeedColor[] = [
  { code: "white", hex: "#F7F5F0", name: { en: "White", fr: "Blanc", ar: "أبيض" } },
  { code: "ecru", hex: "#EFE8DA", name: { en: "Ecru", fr: "Écru", ar: "عاجي" } },
  { code: "cream", hex: "#F1E6D2", name: { en: "Cream", fr: "Crème", ar: "كريمي" } },
  { code: "oat", hex: "#CDBFA6", name: { en: "Oat", fr: "Avoine", ar: "شوفاني" } },
  { code: "sand", hex: "#D8C7A8", name: { en: "Sand", fr: "Sable", ar: "رملي" } },
  { code: "stone", hex: "#A8A296", name: { en: "Stone", fr: "Pierre", ar: "حجري" } },
  { code: "camel", hex: "#B08559", name: { en: "Camel", fr: "Camel", ar: "جملي" } },
  { code: "caramel", hex: "#A9693E", name: { en: "Caramel", fr: "Caramel", ar: "كراميل" } },
  { code: "tan", hex: "#A8714A", name: { en: "Tan", fr: "Havane", ar: "بني فاتح" } },
  { code: "tobacco", hex: "#6E5235", name: { en: "Tobacco", fr: "Tabac", ar: "تبغي" } },
  { code: "terracotta", hex: "#B5523B", name: { en: "Terracotta", fr: "Terracotta", ar: "طيني" } },
  { code: "blush", hex: "#C9A3A0", name: { en: "Blush", fr: "Rose poudré", ar: "وردي فاتح" } },
  { code: "sage", hex: "#A7B59C", name: { en: "Sage", fr: "Sauge", ar: "أخضر مريمي" } },
  { code: "sky", hex: "#A9BCD0", name: { en: "Sky", fr: "Ciel", ar: "سماوي" } },
  {
    code: "olive-stripe",
    hex: "#6B6A4B",
    name: { en: "Olive stripe", fr: "Rayure olive", ar: "مخطط زيتوني" },
  },
  { code: "charcoal", hex: "#4A4743", name: { en: "Charcoal", fr: "Anthracite", ar: "فحمي" } },
  { code: "ink", hex: "#1F2430", name: { en: "Ink", fr: "Encre", ar: "حبري" } },
];

export const categories: { slug: string; name: L10n; description: L10n }[] = [
  {
    slug: "outerwear",
    name: { en: "Outerwear", fr: "Manteaux & vestes", ar: "معاطف وسترات" },
    description: {
      en: "Coats and jackets in wool, cotton gabardine and bouclé, cut to layer.",
      fr: "Manteaux et vestes en laine, gabardine de coton et bouclette, coupés pour se superposer.",
      ar: "معاطف وسترات من الصوف وغبردين القطن والبوكليه، مفصّلة لتُلبس فوق طبقات.",
    },
  },
  {
    slug: "knitwear",
    name: { en: "Knitwear", fr: "Maille", ar: "تريكو" },
    description: {
      en: "Rib, cable and fine-gauge knits in merino, cashmere blends and cotton.",
      fr: "Côtes, torsades et mailles fines en mérinos, cachemire mélangé et coton.",
      ar: "تريكو مضلّع ومجدول ورفيع من صوف الميرينو ومزيج الكشمير والقطن.",
    },
  },
  {
    slug: "shirts",
    name: { en: "Shirts", fr: "Chemises", ar: "قمصان" },
    description: {
      en: "Washed linen and crisp cotton shirts, from oversized to band-collar.",
      fr: "Chemises en lin lavé et coton net, de l’oversize au col officier.",
      ar: "قمصان من الكتان المغسول والقطن الناعم، من القَصّة الواسعة إلى الياقة المستديرة.",
    },
  },
  {
    slug: "trousers",
    name: { en: "Trousers", fr: "Pantalons", ar: "سراويل" },
    description: {
      en: "Relaxed linen, pleated wool and tailored cuts with an easy line.",
      fr: "Lin décontracté, laine à pinces et coupes tailleur à la ligne souple.",
      ar: "كتان مريح وصوف بثنيات وقَصّات مفصّلة بخطوط انسيابية.",
    },
  },
  {
    slug: "accessories",
    name: { en: "Accessories", fr: "Accessoires", ar: "إكسسوارات" },
    description: {
      en: "Vegetable-tanned leather pieces made in small workshops in Fès.",
      fr: "Pièces en cuir tanné végétal, fabriquées dans de petits ateliers à Fès.",
      ar: "قطع من الجلد المدبوغ نباتياً، مصنوعة في ورشات صغيرة بفاس.",
    },
  },
];

/** Units of each currency per 1 MAD; rounding in minor units (100 = whole units). */
export const exchangeRates = [
  { currency: "MAD", rate: 1, rounding: 100, stripe_charge_currency: "MAD" },
  { currency: "EUR", rate: 0.0925, rounding: 100, stripe_charge_currency: "EUR" },
  { currency: "USD", rate: 0.1005, rounding: 100, stripe_charge_currency: "USD" },
] as const;

export const shippingZones = [
  {
    code: "MA",
    name: { en: "Morocco", fr: "Maroc", ar: "المغرب" },
    countries: ["MA"],
    rateMad: 35,
    freeOverMad: 1000,
    cod_enabled: true,
    position: 0,
  },
  {
    code: "INTL",
    name: { en: "International", fr: "International", ar: "دولي" },
    countries: [], // fallback for every other country
    rateMad: 150,
    freeOverMad: 3000,
    cod_enabled: false,
    position: 1,
  },
];

// ── Copy helpers ───────────────────────────────────────────────────────────

const care = {
  linen: {
    en: "100% linen, garment-washed for softness. Machine wash cold, line dry, warm iron.",
    fr: "100 % lin, lavé en pièce pour plus de douceur. Lavage à froid, séchage à l’air libre, repassage tiède.",
    ar: "100٪ كتان، مغسول بعد الخياطة لمزيد من النعومة. غسيل بالماء البارد، تجفيف بالهواء، كيّ بحرارة متوسطة.",
  },
  wool: {
    en: "Wool blend, fully lined. Dry clean only. Store on a wide hanger.",
    fr: "Laine mélangée, entièrement doublée. Nettoyage à sec uniquement. À ranger sur un cintre large.",
    ar: "مزيج صوف، مبطّن بالكامل. تنظيف جاف فقط. يُحفظ على علّاقة عريضة.",
  },
  knit: {
    en: "Hand wash cold or use a wool cycle. Dry flat, never hang.",
    fr: "Lavage à la main à froid ou programme laine. Sécher à plat, ne jamais suspendre.",
    ar: "غسيل يدوي بالماء البارد أو ببرنامج الصوف. يُجفّف مسطحاً ولا يُعلّق.",
  },
  cotton: {
    en: "100% organic cotton. Machine wash at 30°C, iron on medium heat.",
    fr: "100 % coton biologique. Lavage en machine à 30 °C, repassage à température moyenne.",
    ar: "100٪ قطن عضوي. غسيل آلي على 30 درجة، كيّ بحرارة متوسطة.",
  },
  leather: {
    en: "Vegetable-tanned leather, made in Fès. Wipe clean; condition twice a year.",
    fr: "Cuir tanné végétal, fabriqué à Fès. Nettoyer avec un chiffon ; nourrir deux fois par an.",
    ar: "جلد مدبوغ نباتياً، صُنع في فاس. يُمسح بقطعة قماش ويُرطّب مرتين في السنة.",
  },
} satisfies Record<string, L10n>;

const img = (unsplash: string, photographer: string, page: string, color?: string): SeedImage => ({
  unsplash,
  photographer,
  page: `https://unsplash.com/photos/${page}`,
  color,
});

// ── Products ───────────────────────────────────────────────────────────────

export const products: SeedProduct[] = [
  // Outerwear ───────────────────────────────────────────────────────────────
  {
    slug: "belted-wool-wrap-coat",
    category: "outerwear",
    priceMad: 3490,
    featured: true,
    colors: ["camel"],
    sizes: ["XS", "S", "M", "L"],
    name: {
      en: "Belted wool wrap coat",
      fr: "Manteau portefeuille ceinturé en laine",
      ar: "معطف صوفي ملفوف بحزام",
    },
    description: {
      en: "A long wrap coat in brushed wool with dropped shoulders and a self-tie belt. Wear it open over knitwear or cinched at the waist.",
      fr: "Un long manteau portefeuille en laine brossée, épaules tombantes et ceinture à nouer. À porter ouvert sur une maille ou serré à la taille.",
      ar: "معطف طويل ملفوف من الصوف المُمشّط بأكتاف منسدلة وحزام للربط. يُلبس مفتوحاً فوق التريكو أو مشدوداً عند الخصر.",
    },
    details: care.wool,
    images: [
      img(
        "photo-1539533113208-f6df8cc8b543",
        "Bundo Kim",
        "woman-wearing-brown-single-breasted-coat-standing-in-front-of-gray-brick-wall-zkHv9pvrE9U",
      ),
      img(
        "photo-1539533018447-63fcce2678e3",
        "Bundo Kim",
        "woman-wearing-brown-notched-lapel-coat-AhBR8UGvsGU",
      ),
    ],
  },
  {
    slug: "tailored-wool-overcoat",
    category: "outerwear",
    priceMad: 3890,
    colors: ["camel"],
    sizes: APPAREL,
    name: { en: "Tailored wool overcoat", fr: "Pardessus tailleur en laine", ar: "معطف صوفي مفصّل" },
    description: {
      en: "A single-breasted overcoat with a notched lapel and a clean, straight line. Long enough to cover tailoring, light enough for Casablanca winters.",
      fr: "Un pardessus droit à revers crantés et à la ligne nette. Assez long pour couvrir un costume, assez léger pour l’hiver casablancais.",
      ar: "معطف بصف أزرار واحد وياقة مشقوقة وخط مستقيم أنيق. طويل بما يكفي ليغطي البدلة، وخفيف بما يناسب شتاء الدار البيضاء.",
    },
    details: care.wool,
    images: [
      img(
        "photo-1619603364904-c0498317e145",
        "Taras Chernus",
        "man-in-brown-coat-and-black-pants-iIjResyhhW0",
      ),
      img("photo-1669575903350-9a349b411810", "Tamara Harhai", "a-person-in-a-suit-A5nuQ2Lvg40"),
    ],
    stock: { "camel/XL": 0 },
  },
  {
    slug: "double-breasted-cotton-trench",
    category: "outerwear",
    priceMad: 2990,
    colors: ["ecru"],
    sizes: APPAREL,
    name: {
      en: "Double-breasted cotton trench",
      fr: "Trench croisé en coton",
      ar: "معطف ترنش قطني بصفّين",
    },
    description: {
      en: "Our take on the classic trench in water-repellent cotton gabardine, with storm flaps, a belted waist and horn buttons.",
      fr: "Notre version du trench classique en gabardine de coton déperlante, avec rabats tempête, taille ceinturée et boutons en corne.",
      ar: "نسختنا من الترنش الكلاسيكي من غبردين القطن المقاوم للماء، مع لسان واقٍ وحزام عند الخصر وأزرار من القرن.",
    },
    details: care.cotton,
    images: [
      img(
        "photo-1737508945707-ebdccee97cc5",
        "GlassesShop",
        "a-man-in-a-trench-coat-is-walking-down-the-street-rlqU2nuEbJQ",
      ),
      img(
        "photo-1737508945718-f693ea374914",
        "GlassesShop",
        "a-man-in-a-trench-coat-standing-on-a-street-corner-u3o3O67mrJo",
      ),
    ],
  },
  {
    slug: "relaxed-wool-coat",
    category: "outerwear",
    priceMad: 3290,
    compareAtMad: 3890,
    colors: ["sand"],
    sizes: ["XS", "S", "M", "L"],
    name: { en: "Relaxed wool coat", fr: "Manteau ample en laine", ar: "معطف صوفي واسع" },
    description: {
      en: "An easy, collarless-feeling coat with a soft shoulder and deep patch pockets. Cut generously to sit over chunky knits.",
      fr: "Un manteau décontracté à l’épaule souple et aux grandes poches plaquées. Coupé généreusement pour se porter sur une grosse maille.",
      ar: "معطف مريح بكتف ناعم وجيوب واسعة مُلصقة. مفصّل بسخاء ليُلبس فوق التريكو السميك.",
    },
    details: care.wool,
    images: [
      img(
        "photo-1781454230007-7c4beb40d34b",
        "Margo Evardson",
        "blonde-woman-in-beige-coat-stands-by-hazy-water-FPjFcX8ZCa4",
      ),
      img(
        "photo-1637102146291-c408b298e22b",
        "Ali Karimiboroujeni",
        "a-woman-in-a-trench-coat-standing-in-front-of-a-building-8hM1BpobpUI",
      ),
    ],
    stock: { "sand/XS": 2, "sand/L": 1 },
  },
  {
    slug: "teddy-cocoon-coat",
    category: "outerwear",
    priceMad: 2790,
    colors: ["caramel", "cream"],
    sizes: ["XS", "S", "M", "L"],
    name: {
      en: "Teddy cocoon coat",
      fr: "Manteau cocon en bouclette",
      ar: "معطف شرنقي من البوكليه",
    },
    description: {
      en: "A rounded cocoon shape in plush wool-blend teddy, with a wide collar to turn up against the wind.",
      fr: "Une silhouette cocon arrondie en bouclette de laine mélangée, avec un large col à relever contre le vent.",
      ar: "قَصّة شرنقية مستديرة من بوكليه الصوف الممزوج الناعم، بياقة عريضة تُرفع في وجه الريح.",
    },
    details: care.wool,
    images: [
      img(
        "photo-1700942925598-2e86c7ee9fb8",
        "Amirhosein Jahangir",
        "a-woman-wearing-a-coat-and-scarf-standing-in-front-of-a-brick-wall-TAcrgxSbn_k",
        "caramel",
      ),
      img(
        "photo-1632149933606-fa45623682ee",
        "Reza Delkhosh",
        "a-woman-kneeling-down-holding-a-purse-Ms5iR0egFOM",
        "cream",
      ),
    ],
    // The cream colourway is sold out: exercises the out-of-stock state.
    stock: { "cream/XS": 0, "cream/S": 0, "cream/M": 0, "cream/L": 0 },
  },

  // Knitwear ────────────────────────────────────────────────────────────────
  {
    slug: "chunky-rib-sweater",
    category: "knitwear",
    priceMad: 1290,
    featured: true,
    colors: ["ecru"],
    sizes: APPAREL,
    name: { en: "Chunky rib sweater", fr: "Pull grosse côte", ar: "كنزة مضلّعة سميكة" },
    description: {
      en: "A heavyweight rib knit in a wool and alpaca blend, with a slightly cropped body and long, slouchy sleeves.",
      fr: "Une grosse maille côtelée en laine et alpaga, au corps légèrement court et aux longues manches souples.",
      ar: "تريكو مضلّع ثقيل من مزيج الصوف والألباكا، بجسم قصير قليلاً وأكمام طويلة منسدلة.",
    },
    details: care.knit,
    images: [
      img(
        "photo-1574201635302-388dd92a4c3f",
        "Valna Studio",
        "person-wearing-grey-knit-sweater-mU88MlEFcoU",
      ),
      img(
        "photo-1772615492602-bd4828382a43",
        "Kateryna Hliznitsova",
        "woman-in-a-cozy-cream-sweater-with-jewelry-Zma9-Fq-e6w",
      ),
    ],
  },
  {
    slug: "merino-button-cardigan",
    category: "knitwear",
    priceMad: 1190,
    colors: ["oat"],
    sizes: APPAREL,
    name: {
      en: "Merino button cardigan",
      fr: "Cardigan boutonné en mérinos",
      ar: "كارديغان ميرينو بأزرار",
    },
    description: {
      en: "A fine-gauge merino cardigan with a V-neck, ribbed trims and natural corozo buttons. Light enough to layer year-round.",
      fr: "Un cardigan en mérinos fin, col V, finitions côtelées et boutons en corozo naturel. Assez léger pour toute l’année.",
      ar: "كارديغان من صوف الميرينو الرفيع بياقة على شكل V وحواف مضلّعة وأزرار طبيعية. خفيف بما يكفي لكل الفصول.",
    },
    details: care.knit,
    images: [
      img(
        "photo-1683315565563-f72590773805",
        "Priscilla Luna Riguera",
        "a-pair-of-sunglasses-and-a-sweater-on-a-white-surface-PbzOBFz8Ulc",
      ),
      img(
        "photo-1670080567777-04915fff4c15",
        "Nataliya Melnychuk",
        "a-close-up-of-a-snake-hfsCK8rG5gk",
      ),
    ],
    stock: { "oat/XL": 0, "oat/XS": 3 },
  },
  {
    slug: "fisherman-rib-sweater",
    category: "knitwear",
    priceMad: 1090,
    colors: ["caramel", "ecru"],
    sizes: APPAREL,
    name: { en: "Fisherman rib sweater", fr: "Pull marin côtelé", ar: "كنزة صيّاد مضلّعة" },
    description: {
      en: "A relaxed crew-neck in a fisherman rib, knitted from undyed cotton and wool for a soft, structured hand.",
      fr: "Un col rond décontracté en côte anglaise, tricoté en coton et laine non teints pour une main souple et structurée.",
      ar: "كنزة بياقة دائرية مريحة بنسج الصيّادين المضلّع، محاكة من قطن وصوف غير مصبوغين لملمس ناعم ومتماسك.",
    },
    details: care.knit,
    images: [
      img(
        "photo-1670080589800-6416c8ce8a14",
        "Nataliya Melnychuk",
        "a-brown-towel-on-a-white-surface-E2o_fY_9KWs",
        "caramel",
      ),
      img(
        "photo-1670080946016-d9b4445ff8b6",
        "Nataliya Melnychuk",
        "a-close-up-of-a-white-towel-yqrcRMGPnKw",
        "ecru",
      ),
    ],
  },
  {
    slug: "cashmere-blend-crewneck",
    category: "knitwear",
    priceMad: 1690,
    colors: ["stone"],
    sizes: APPAREL,
    name: {
      en: "Cashmere-blend crewneck",
      fr: "Pull col rond en cachemire mélangé",
      ar: "كنزة بياقة دائرية من مزيج الكشمير",
    },
    description: {
      en: "Our softest knit: a classic crewneck in a cashmere and merino blend, with a close, clean fit.",
      fr: "Notre maille la plus douce : un col rond classique en cachemire et mérinos, à la coupe ajustée et nette.",
      ar: "أنعم تريكو لدينا: كنزة كلاسيكية بياقة دائرية من مزيج الكشمير والميرينو، بقَصّة ملائمة وأنيقة.",
    },
    details: care.knit,
    images: [
      img(
        "photo-1601379327928-bedfaf9da2d0",
        "Tijana Drndarski",
        "white-and-brown-knit-textile-Ds4TsdS095U",
      ),
      img(
        "photo-1633943934209-31b7f3775fee",
        "Kateryna Hliznitsova",
        "a-stack-of-folded-sweaters-sitting-on-top-of-a-table-5MtJ_fsAR2s",
      ),
    ],
  },
  {
    slug: "cropped-knit-tee",
    category: "knitwear",
    priceMad: 690,
    colors: ["oat"],
    sizes: ["XS", "S", "M", "L"],
    name: { en: "Cropped knit tee", fr: "T-shirt court en maille", ar: "تيشيرت تريكو قصير" },
    description: {
      en: "A short-sleeved knit in cotton and linen, cropped to sit at the waist of high-rise trousers.",
      fr: "Une maille à manches courtes en coton et lin, coupée courte pour tomber à la taille d’un pantalon taille haute.",
      ar: "تريكو بأكمام قصيرة من القطن والكتان، قصير ليصل إلى خصر السراويل العالية.",
    },
    details: care.knit,
    images: [
      img(
        "photo-1631541911232-72bc7448820a",
        "Toa Heftiba",
        "white-and-brown-wooden-wall-mounted-shelf-mAxyjlOwdFk",
      ),
      img(
        "photo-1633008004504-f5378d2f7da5",
        "Katsia Jazwinska",
        "a-stack-of-folded-towels-with-a-plant-on-top-ckzwCSStEUU",
      ),
    ],
    stock: { "oat/XS": 1, "oat/S": 2, "oat/M": 2, "oat/L": 1 },
  },

  // Shirts ──────────────────────────────────────────────────────────────────
  {
    slug: "short-sleeve-linen-shirt",
    category: "shirts",
    priceMad: 690,
    colors: ["white", "sky"],
    sizes: APPAREL,
    name: {
      en: "Short-sleeve linen shirt",
      fr: "Chemise en lin à manches courtes",
      ar: "قميص كتان بأكمام قصيرة",
    },
    description: {
      en: "A boxy, band-collar shirt in washed linen with a single chest pocket. Made for long summers.",
      fr: "Une chemise carrée à col officier en lin lavé, avec une poche poitrine. Faite pour les longs étés.",
      ar: "قميص مربّع القَصّة بياقة مستديرة من الكتان المغسول وجيب صدر واحد. صُنع للصيف الطويل.",
    },
    details: care.linen,
    images: [
      img(
        "photo-1713881587420-113c1c43e28a",
        "tian dayong",
        "a-white-shirt-hanging-on-a-clothes-line-S4f4apZd-hA",
        "white",
      ),
      img(
        "photo-1713881842156-3d9ef36418cc",
        "tian dayong",
        "a-blue-shirt-hanging-on-a-clothes-line-SI7Hmk8MXQU",
        "sky",
      ),
    ],
  },
  {
    slug: "oversized-linen-shirt",
    category: "shirts",
    priceMad: 890,
    featured: true,
    colors: ["white"],
    sizes: ["XS", "S", "M", "L"],
    name: { en: "Oversized linen shirt", fr: "Chemise oversize en lin", ar: "قميص كتان واسع" },
    description: {
      en: "A long, generous shirt in heavyweight linen with a curved hem. Tuck it in, knot it, or wear it as a light jacket.",
      fr: "Une chemise longue et ample en lin épais, à l’ourlet arrondi. À rentrer, nouer ou porter comme une veste légère.",
      ar: "قميص طويل وواسع من الكتان السميك بحافة مقوّسة. يُدسّ في السروال أو يُعقد أو يُلبس كسترة خفيفة.",
    },
    details: care.linen,
    images: [
      img(
        "photo-1776633733518-d81137214dc9",
        "Margo Evardson",
        "woman-in-white-shirt-standing-against-gray-wall-EfhtWVXOhUw",
      ),
      img(
        "photo-1776633733431-3437e108ec29",
        "Margo Evardson",
        "woman-in-white-shirt-against-gray-wall-4vXy06iLTO8",
      ),
    ],
  },
  {
    slug: "striped-cotton-shirt",
    category: "shirts",
    priceMad: 790,
    colors: ["olive-stripe"],
    sizes: APPAREL,
    name: { en: "Striped cotton shirt", fr: "Chemise rayée en coton", ar: "قميص قطني مخطط" },
    description: {
      en: "A relaxed button-down in yarn-dyed cotton poplin with an olive and ecru stripe.",
      fr: "Une chemise boutonnée décontractée en popeline de coton teinte en fil, rayée olive et écru.",
      ar: "قميص مريح بأزرار من بوبلين القطن المصبوغ الخيوط، بخطوط زيتونية وعاجية.",
    },
    details: care.cotton,
    images: [
      img(
        "photo-1791631064348-0337580f80d1",
        "Arlind Photography",
        "person-in-striped-shirt-with-watch-v3v44H2SPQ8",
      ),
      img(
        "photo-1791631064425-0e7e04aa9a95",
        "Arlind Photography",
        "man-in-striped-shirt-with-watch-a6xsSPY66rY",
      ),
    ],
  },
  {
    slug: "grandad-collar-linen-shirt",
    category: "shirts",
    priceMad: 850,
    colors: ["white"],
    sizes: ["XS", "S", "M", "L"],
    name: {
      en: "Grandad-collar linen shirt",
      fr: "Chemise en lin col tunisien",
      ar: "قميص كتان بياقة تونسية",
    },
    description: {
      en: "A collarless linen shirt with a short placket and rolled sleeves, light enough for the coast.",
      fr: "Une chemise en lin sans col, à patte courte et manches retroussées, assez légère pour le bord de mer.",
      ar: "قميص كتان بلا ياقة بفتحة أزرار قصيرة وأكمام مطوية، خفيف بما يناسب الساحل.",
    },
    details: care.linen,
    images: [
      img(
        "photo-1776633734216-26b0dbcf61d1",
        "Margo Evardson",
        "woman-in-white-shirt-by-the-ocean-5ObmjcAoXOI",
      ),
      img(
        "photo-1793263145472-eab42964c52c",
        "Margo Evardson",
        "woman-in-white-shirt-during-golden-hour-p0szCewNk80",
      ),
    ],
    stock: { "white/L": 0 },
  },
  {
    slug: "linen-overshirt",
    category: "shirts",
    priceMad: 1190,
    colors: ["sand"],
    sizes: APPAREL,
    name: { en: "Linen overshirt", fr: "Surchemise en lin", ar: "قميص علوي من الكتان" },
    description: {
      en: "A structured overshirt in double-weave linen, with two flap pockets. Somewhere between a shirt and a jacket.",
      fr: "Une surchemise structurée en lin double tissage, avec deux poches à rabat. Entre la chemise et la veste.",
      ar: "قميص علوي متماسك من الكتان المزدوج النسج، بجيبين بغطاء. شيء بين القميص والسترة.",
    },
    details: care.linen,
    images: [
      img(
        "photo-1627686011747-74adda3d2343",
        "Ricardo Morales",
        "man-in-white-dress-shirt-standing-near-green-plants-during-daytime-D_Y-BuWJvjw",
      ),
      img("photo-1665201462900-809f7773ff5f", "Tony Rocket", "a-close-up-of-a-bug-aNVXG47VCao"),
    ],
  },

  // Trousers ────────────────────────────────────────────────────────────────
  {
    slug: "drawstring-linen-trousers",
    category: "trousers",
    priceMad: 790,
    featured: true,
    colors: ["sand", "sage", "blush", "tobacco", "terracotta"],
    sizes: APPAREL,
    name: {
      en: "Drawstring linen trousers",
      fr: "Pantalon en lin à cordon",
      ar: "سروال كتان برباط",
    },
    description: {
      en: "Our bestseller: relaxed, cropped trousers in washed linen with an elasticated drawstring waist and side pockets. Five colours.",
      fr: "Notre best-seller : un pantalon ample et court en lin lavé, taille élastique à cordon et poches latérales. Cinq coloris.",
      ar: "الأكثر مبيعاً لدينا: سروال مريح قصير من الكتان المغسول بخصر مطاطي برباط وجيوب جانبية. بخمسة ألوان.",
    },
    details: care.linen,
    images: [
      img(
        "photo-1789110853687-71692f0e86be",
        "engin akyurt",
        "woman-in-white-shirt-and-trousers-Ok9zDSlE2bI",
        "sand",
      ),
      img(
        "photo-1789110520410-4fce7246f844",
        "engin akyurt",
        "person-wearing-light-green-cropped-trousers-3WDPbgyV1ec",
        "sage",
      ),
      img(
        "photo-1789110520406-ebee1a8b4f23",
        "engin akyurt",
        "mauve-cropped-pants-with-drawstring-waist-NvPnm0uvvkE",
        "blush",
      ),
      img(
        "photo-1789110520148-bb52ba37759b",
        "engin akyurt",
        "brown-linen-trousers-with-drawstring-waist-bFCroqT-RO8",
        "tobacco",
      ),
      img(
        "photo-1789110854331-6d3cabfef781",
        "engin akyurt",
        "person-wearing-red-linen-trousers-rTG-AwMj08o",
        "terracotta",
      ),
    ],
    stock: { "terracotta/XS": 0, "terracotta/S": 1, "blush/XL": 0 },
  },
  {
    slug: "wide-leg-linen-trousers",
    category: "trousers",
    priceMad: 950,
    colors: ["white"],
    sizes: APPAREL,
    name: {
      en: "Wide-leg linen trousers",
      fr: "Pantalon large en lin",
      ar: "سروال كتان واسع الساقين",
    },
    description: {
      en: "High-rise, full-length trousers with a wide leg and pressed front creases. Fluid in linen, sharp in silhouette.",
      fr: "Pantalon taille haute, pleine longueur, jambe large et plis marqués. Fluide en lin, net en silhouette.",
      ar: "سروال بخصر عالٍ وطول كامل وساقين واسعتين وكسرات أمامية. انسيابي بالكتان وحادّ في الخط.",
    },
    details: care.linen,
    images: [
      img(
        "photo-1774005906344-57048d3f5856",
        "Margo Evardson",
        "woman-in-white-top-and-linen-pants-by-plant-QpvMdWqFe1s",
      ),
      img(
        "photo-1774005906384-0e96e046f614",
        "Margo Evardson",
        "a-young-woman-in-white-shirt-stands-by-a-plant-HHkqFY_P_V4",
      ),
    ],
  },
  {
    slug: "high-waist-tailored-trousers",
    category: "trousers",
    priceMad: 1150,
    colors: ["ink"],
    sizes: ["XS", "S", "M", "L"],
    name: {
      en: "High-waist tailored trousers",
      fr: "Pantalon tailleur taille haute",
      ar: "سروال مفصّل بخصر عالٍ",
    },
    description: {
      en: "Tailored trousers in a fluid wool-viscose twill, with a high waist, slant pockets and a straight leg.",
      fr: "Pantalon tailleur en sergé fluide laine-viscose, taille haute, poches italiennes et jambe droite.",
      ar: "سروال مفصّل من قماش تويل انسيابي من الصوف والفسكوز، بخصر عالٍ وجيوب مائلة وساق مستقيمة.",
    },
    details: care.wool,
    images: [
      img(
        "photo-1768289222386-93b3e854cf31",
        "IMANA",
        "woman-in-navy-blue-pants-with-hand-in-pocket-0Co8788ZtOc",
      ),
    ],
    stock: { "ink/XS": 2 },
  },
  {
    slug: "relaxed-cotton-trousers",
    category: "trousers",
    priceMad: 890,
    colors: ["white"],
    sizes: APPAREL,
    name: {
      en: "Relaxed cotton trousers",
      fr: "Pantalon décontracté en coton",
      ar: "سروال قطني مريح",
    },
    description: {
      en: "Easy pull-on trousers in brushed cotton twill with a soft, straight leg. A warm-weather staple.",
      fr: "Un pantalon facile à enfiler en sergé de coton brossé, à la jambe droite et souple. Un essentiel des beaux jours.",
      ar: "سروال سهل الارتداء من تويل القطن المُمشّط بساق مستقيمة ناعمة. قطعة أساسية للأيام الدافئة.",
    },
    details: care.cotton,
    images: [
      img(
        "photo-1783853828862-18c5631eb4e6",
        "Zulfugar Karimov",
        "woman-in-white-clothing-and-hat-standing-near-a-fountain-ejqLADn6aOI",
      ),
      img(
        "photo-1784048089767-b38297b3b50d",
        "Zulfugar Karimov",
        "woman-wearing-white-outfit-and-straw-hat-in-a-garden-Rfbj-MvwxAw",
      ),
    ],
  },
  {
    slug: "pleated-wool-trousers",
    category: "trousers",
    priceMad: 1250,
    compareAtMad: 1450,
    colors: ["stone"],
    sizes: APPAREL,
    name: {
      en: "Pleated wool trousers",
      fr: "Pantalon à pinces en laine",
      ar: "سروال صوفي بثنيات",
    },
    description: {
      en: "Double-pleated trousers in a light tropical wool, with a relaxed thigh and a gently tapered leg.",
      fr: "Pantalon à double pince en laine tropicale légère, ample aux cuisses et légèrement fuselé.",
      ar: "سروال بثنيتين من الصوف الاستوائي الخفيف، واسع عند الفخذ ومستدقّ قليلاً نحو الأسفل.",
    },
    details: care.wool,
    images: [
      img(
        "photo-1793083873575-633401e4f815",
        "Ramy Mamdouh",
        "man-in-striped-shirt-looking-up-P1m1GbHo-uE",
      ),
      img(
        "photo-1779400204601-8e0f6a2d38ed",
        "ola szkolda",
        "a-young-woman-sits-on-the-floor-in-gray-clothing-6lK9SFf3KP4",
      ),
    ],
  },

  // Accessories ─────────────────────────────────────────────────────────────
  {
    slug: "leather-shoulder-bag",
    category: "accessories",
    priceMad: 1890,
    featured: true,
    colors: ["cream", "tan"],
    sizes: ONE,
    name: { en: "Leather shoulder bag", fr: "Sac porté épaule en cuir", ar: "حقيبة كتف جلدية" },
    description: {
      en: "A soft barrel bag in vegetable-tanned leather with an adjustable strap. Fits a phone, keys and a paperback.",
      fr: "Un sac polochon souple en cuir tanné végétal, bandoulière réglable. Contient un téléphone, des clés et un livre de poche.",
      ar: "حقيبة أسطوانية ناعمة من الجلد المدبوغ نباتياً بحزام قابل للتعديل. تتسع لهاتف ومفاتيح وكتاب جيب.",
    },
    details: care.leather,
    images: [
      img(
        "photo-1786872814428-1f0d8d685217",
        "Volodymyr Kozhevnikov",
        "beige-leather-bag-with-coral-FYWNzQnXgsk",
        "cream",
      ),
      img(
        "photo-1635865933730-e5817b5680cd",
        "AROMATEEC",
        "a-brown-purse-sitting-on-top-of-a-stack-of-folded-papers-kFbAaH8WpL4",
        "tan",
      ),
    ],
    stock: { "tan/ONE": 3 },
  },
  {
    slug: "leather-pouch",
    category: "accessories",
    priceMad: 590,
    colors: ["cream"],
    sizes: ONE,
    name: { en: "Leather zip pouch", fr: "Pochette zippée en cuir", ar: "محفظة جلدية بسحّاب" },
    description: {
      en: "A slim zip pouch in smooth leather, sized for cards, cash and a lipstick.",
      fr: "Une pochette fine zippée en cuir lisse, pour cartes, billets et un rouge à lèvres.",
      ar: "محفظة رفيعة بسحّاب من الجلد الأملس، بحجم يناسب البطاقات والنقود وأحمر الشفاه.",
    },
    details: care.leather,
    images: [
      img(
        "photo-1789110854823-381c81e48b4b",
        "engin akyurt",
        "woman-holding-beige-wallet-in-red-Zg2pTZ5PGY4",
      ),
    ],
  },
  {
    slug: "leather-belt",
    category: "accessories",
    priceMad: 490,
    colors: ["tan"],
    sizes: ONE,
    name: { en: "Leather belt", fr: "Ceinture en cuir", ar: "حزام جلدي" },
    description: {
      en: "A 3 cm belt in full-grain leather with a brushed brass buckle. It darkens and softens with wear.",
      fr: "Une ceinture de 3 cm en cuir pleine fleur à boucle en laiton brossé. Elle fonce et s’assouplit avec le temps.",
      ar: "حزام بعرض 3 سم من الجلد الطبيعي الكامل بإبزيم من النحاس المصقول. يغمق لونه ويلين مع الاستعمال.",
    },
    details: care.leather,
    images: [
      img(
        "photo-1623393807193-e095f7944161",
        "Gabrielle Henderson",
        "a-hand-holding-a-baby-nUKN8Zat5dA",
      ),
    ],
  },
  {
    slug: "wrap-leather-cuff",
    category: "accessories",
    priceMad: 350,
    colors: ["cream"],
    sizes: ONE,
    name: { en: "Wrap leather cuff", fr: "Bracelet double tour en cuir", ar: "سوار جلدي ملفوف" },
    description: {
      en: "A double-wrap bracelet in soft leather with gold-tone hardware. One size, adjustable.",
      fr: "Un bracelet double tour en cuir souple, finitions dorées. Taille unique, réglable.",
      ar: "سوار يُلفّ مرتين من الجلد الناعم بقطع معدنية ذهبية اللون. مقاس واحد قابل للتعديل.",
    },
    details: care.leather,
    images: [
      img(
        "photo-1601281866896-1576541e77a1",
        "Genesis Warner",
        "gold-and-silver-bracelet-on-white-surface-wYfQ92hOLiE",
      ),
    ],
  },
];
