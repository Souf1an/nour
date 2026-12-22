import type { Locale } from "@/i18n/locales";

/**
 * Long-form copy for the information pages (help topics and the story page). Kept as
 * typed content rather than in the message catalogues: it is prose, read in one place,
 * and translators work on it a page at a time.
 */
type Localized<T> = Record<Locale, T>;

export type InfoSection = { heading: string; paragraphs: string[] };
export type InfoPage = { title: string; intro: string; sections: InfoSection[] };

export const helpTopics = ["shipping", "returns", "size-guide", "materials", "contact"] as const;
export type HelpTopic = (typeof helpTopics)[number];

export const isHelpTopic = (value: string): value is HelpTopic =>
  (helpTopics as readonly string[]).includes(value);

export const helpPages: Record<HelpTopic, Localized<InfoPage>> = {
  shipping: {
    en: {
      title: "Shipping & delivery",
      intro:
        "Every order leaves our Casablanca studio within two working days, packed in recycled paper and cotton.",
      sections: [
        {
          heading: "Delivery times",
          paragraphs: [
            "Morocco: 2–4 working days with our courier partner, with a text message on the day of delivery.",
            "International: 5–10 working days, tracked from door to door. Duties and taxes may apply on arrival and are payable by the recipient.",
          ],
        },
        {
          heading: "Cash on delivery",
          paragraphs: [
            "Available for orders delivered in Morocco and paid in dirhams. Please have the exact amount ready: couriers carry little change.",
          ],
        },
        {
          heading: "Tracking",
          paragraphs: [
            "Your order page shows each step, from confirmation to delivery. Signed-in customers find all their orders in their account.",
          ],
        },
      ],
    },
    fr: {
      title: "Livraison",
      intro:
        "Chaque commande quitte notre atelier de Casablanca sous deux jours ouvrés, emballée dans du papier recyclé et du coton.",
      sections: [
        {
          heading: "Délais de livraison",
          paragraphs: [
            "Maroc : 2 à 4 jours ouvrés avec notre transporteur partenaire, avec un SMS le jour de la livraison.",
            "International : 5 à 10 jours ouvrés, suivi de bout en bout. Des droits et taxes peuvent s’appliquer à l’arrivée, à la charge du destinataire.",
          ],
        },
        {
          heading: "Paiement à la livraison",
          paragraphs: [
            "Disponible pour les commandes livrées au Maroc et réglées en dirhams. Merci de préparer l’appoint : les livreurs ont peu de monnaie.",
          ],
        },
        {
          heading: "Suivi",
          paragraphs: [
            "La page de votre commande affiche chaque étape, de la confirmation à la livraison. Une fois connecté, vous retrouvez toutes vos commandes dans votre compte.",
          ],
        },
      ],
    },
    ar: {
      title: "الشحن والتوصيل",
      intro:
        "تغادر كل طلبية مشغلنا في الدار البيضاء خلال يومي عمل، مغلّفة بورق مُعاد تدويره وقماش قطني.",
      sections: [
        {
          heading: "مدة التوصيل",
          paragraphs: [
            "المغرب: من 2 إلى 4 أيام عمل مع شريكنا في التوصيل، مع رسالة نصية يوم التسليم.",
            "خارج المغرب: من 5 إلى 10 أيام عمل مع تتبّع كامل. قد تُفرض رسوم جمركية وضرائب عند الوصول يتحمّلها المستلم.",
          ],
        },
        {
          heading: "الدفع عند الاستلام",
          paragraphs: [
            "متاح للطلبات المسلّمة داخل المغرب والمدفوعة بالدرهم. يُرجى تجهيز المبلغ المضبوط، فالمندوبون لا يحملون الكثير من الصرف.",
          ],
        },
        {
          heading: "تتبّع الطلب",
          paragraphs: [
            "تعرض صفحة طلبك كل مرحلة، من التأكيد إلى التسليم. وتجد جميع طلباتك في حسابك بعد تسجيل الدخول.",
          ],
        },
      ],
    },
  },
  returns: {
    en: {
      title: "Returns & exchanges",
      intro: "Changed your mind? You have 30 days from delivery to send it back, free of charge.",
      sections: [
        {
          heading: "How to return",
          paragraphs: [
            "Write to us with your order number and the pieces you are returning. We send a prepaid label within one working day.",
            "Pieces must be unworn, unwashed and with their labels attached.",
          ],
        },
        {
          heading: "Exchanges",
          paragraphs: [
            "Need another size? Tell us when you write and we will reserve it for you while your return travels back.",
          ],
        },
        {
          heading: "Refunds",
          paragraphs: [
            "Refunds go back to the original payment method within 5 working days of receiving your return. Cash-on-delivery orders are refunded by bank transfer.",
          ],
        },
      ],
    },
    fr: {
      title: "Retours et échanges",
      intro:
        "Vous avez changé d’avis ? Vous disposez de 30 jours après la livraison pour nous renvoyer un article, gratuitement.",
      sections: [
        {
          heading: "Comment retourner un article",
          paragraphs: [
            "Écrivez-nous en indiquant votre numéro de commande et les pièces concernées. Nous vous envoyons une étiquette prépayée sous un jour ouvré.",
            "Les pièces doivent être non portées, non lavées et avec leurs étiquettes.",
          ],
        },
        {
          heading: "Échanges",
          paragraphs: [
            "Besoin d’une autre taille ? Précisez-le dans votre message : nous la réservons pendant que votre retour nous parvient.",
          ],
        },
        {
          heading: "Remboursements",
          paragraphs: [
            "Le remboursement est effectué sur le moyen de paiement d’origine sous 5 jours ouvrés après réception du retour. Les commandes payées à la livraison sont remboursées par virement.",
          ],
        },
      ],
    },
    ar: {
      title: "الإرجاع والاستبدال",
      intro: "غيّرت رأيك؟ لديك 30 يومًا من تاريخ التسليم لإرجاع القطعة مجانًا.",
      sections: [
        {
          heading: "طريقة الإرجاع",
          paragraphs: [
            "راسلنا برقم طلبك والقطع التي تودّ إرجاعها، ونرسل لك ملصق شحن مدفوعًا مسبقًا خلال يوم عمل واحد.",
            "يجب أن تكون القطع غير ملبوسة وغير مغسولة، مع بطاقاتها الأصلية.",
          ],
        },
        {
          heading: "الاستبدال",
          paragraphs: ["تحتاج مقاسًا آخر؟ أخبرنا في رسالتك وسنحجزه لك ريثما تصلنا القطعة المُرجعة."],
        },
        {
          heading: "استرداد المبلغ",
          paragraphs: [
            "يُعاد المبلغ إلى وسيلة الدفع الأصلية خلال 5 أيام عمل من استلام المرتجع. أما الطلبات المدفوعة عند الاستلام فيُعاد مبلغها بتحويل بنكي.",
          ],
        },
      ],
    },
  },
  "size-guide": {
    en: {
      title: "Size guide",
      intro:
        "Our cuts are relaxed. Measure yourself over light clothing and, if you are between two sizes, size down for a closer fit.",
      sections: [
        {
          heading: "How to measure",
          paragraphs: [
            "Chest: around the fullest part, under the arms. Waist: around the narrowest part. Hips: around the fullest part, feet together. Inside leg: from the crotch to the ankle bone.",
          ],
        },
      ],
    },
    fr: {
      title: "Guide des tailles",
      intro:
        "Nos coupes sont amples. Mesurez-vous en vêtements légers et, si vous hésitez entre deux tailles, prenez la plus petite pour un tombé plus près du corps.",
      sections: [
        {
          heading: "Comment se mesurer",
          paragraphs: [
            "Poitrine : à l’endroit le plus fort, sous les bras. Taille : à l’endroit le plus fin. Hanches : à l’endroit le plus fort, pieds joints. Entrejambe : de l’entrejambe à la cheville.",
          ],
        },
      ],
    },
    ar: {
      title: "دليل المقاسات",
      intro:
        "قصّاتنا واسعة. خذ قياساتك فوق ملابس خفيفة، وإن كنت بين مقاسين فاختر الأصغر لقصّة أقرب إلى الجسم.",
      sections: [
        {
          heading: "طريقة القياس",
          paragraphs: [
            "الصدر: حول أعرض جزء تحت الإبطين. الخصر: حول أضيق جزء. الورك: حول أعرض جزء مع ضمّ القدمين. طول الساق الداخلي: من أعلى الفخذ إلى عظم الكاحل.",
          ],
        },
      ],
    },
  },
  materials: {
    en: {
      title: "Materials & care",
      intro:
        "We work with a short list of natural fibres, chosen for how they age. Cared for gently, they get better with time.",
      sections: [
        {
          heading: "Linen",
          paragraphs: [
            "European flax, garment-washed for softness. Machine wash cold, line dry and iron while slightly damp. Creases are part of its charm.",
          ],
        },
        {
          heading: "Wool & cashmere",
          paragraphs: [
            "Airing between wears does most of the work. Hand wash cold or dry clean, dry flat and fold, never hang, knitwear.",
          ],
        },
        {
          heading: "Cotton",
          paragraphs: [
            "Long-staple cotton that holds its shape. Wash at 30°C inside out, and reshape while damp.",
          ],
        },
      ],
    },
    fr: {
      title: "Matières et entretien",
      intro:
        "Nous travaillons une courte liste de fibres naturelles, choisies pour leur façon de vieillir. Entretenues avec douceur, elles s’embellissent avec le temps.",
      sections: [
        {
          heading: "Lin",
          paragraphs: [
            "Lin européen, lavé après confection pour plus de souplesse. Lavage en machine à froid, séchage à l’air libre, repassage légèrement humide. Les plis font partie de son charme.",
          ],
        },
        {
          heading: "Laine et cachemire",
          paragraphs: [
            "Les aérer entre deux ports suffit souvent. Lavage à la main à froid ou nettoyage à sec, séchage à plat ; pliez la maille, ne la suspendez jamais.",
          ],
        },
        {
          heading: "Coton",
          paragraphs: [
            "Coton à fibres longues qui garde sa tenue. Lavage à 30 °C sur l’envers, remettre en forme encore humide.",
          ],
        },
      ],
    },
    ar: {
      title: "الخامات والعناية",
      intro:
        "نعمل بقائمة قصيرة من الألياف الطبيعية اخترناها لطريقة تقدّمها في العمر. ومع العناية اللطيفة تزداد جمالًا بمرور الوقت.",
      sections: [
        {
          heading: "الكتان",
          paragraphs: [
            "كتان أوروبي مغسول بعد الخياطة ليصبح أكثر نعومة. يُغسل في الغسالة بماء بارد، ويُجفَّف في الهواء، ويُكوى وهو رطب قليلًا. التجاعيد جزء من سحره.",
          ],
        },
        {
          heading: "الصوف والكشمير",
          paragraphs: [
            "تهويتها بين مرة وأخرى تكفي غالبًا. تُغسل يدويًا بماء بارد أو تنظيفًا جافًا، وتُجفَّف مسطّحة؛ اطوِ القطع المحبوكة ولا تعلّقها أبدًا.",
          ],
        },
        {
          heading: "القطن",
          paragraphs: [
            "قطن طويل التيلة يحافظ على شكله. يُغسل على 30 درجة مقلوبًا، ويُعاد تشكيله وهو رطب.",
          ],
        },
      ],
    },
  },
  contact: {
    en: {
      title: "Contact",
      intro:
        "NOUR is a portfolio project, not a real store: the details below are illustrative and nobody will answer them.",
      sections: [
        {
          heading: "Client service",
          paragraphs: [
            "Monday to Saturday, 10:00–19:00 (Casablanca time). We answer every message within one working day.",
          ],
        },
        {
          heading: "The studio",
          paragraphs: ["Visits by appointment, Tuesday to Saturday."],
        },
      ],
    },
    fr: {
      title: "Contact",
      intro:
        "NOUR est un projet de portfolio, pas une vraie boutique : les coordonnées ci-dessous sont fictives et personne n’y répondra.",
      sections: [
        {
          heading: "Service client",
          paragraphs: [
            "Du lundi au samedi, de 10 h à 19 h (heure de Casablanca). Nous répondons à chaque message sous un jour ouvré.",
          ],
        },
        {
          heading: "L’atelier",
          paragraphs: ["Visites sur rendez-vous, du mardi au samedi."],
        },
      ],
    },
    ar: {
      title: "تواصل معنا",
      intro:
        "نور مشروع ضمن معرض أعمال وليس متجرًا حقيقيًا: بيانات التواصل أدناه توضيحية ولن يردّ عليها أحد.",
      sections: [
        {
          heading: "خدمة العملاء",
          paragraphs: [
            "من الاثنين إلى السبت، من 10:00 إلى 19:00 (بتوقيت الدار البيضاء). نردّ على كل رسالة خلال يوم عمل واحد.",
          ],
        },
        {
          heading: "المشغل",
          paragraphs: ["الزيارات بموعد مسبق، من الثلاثاء إلى السبت."],
        },
      ],
    },
  },
};

/** Illustrative contact details (example.com domain, unassigned number range). */
export const contactDetails = {
  email: "hello@nour.example.com",
  phone: "+212 522 000 000",
  address: ["12 Rue de la Liberté", "20000 Casablanca"],
  country: { en: "Morocco", fr: "Maroc", ar: "المغرب" } satisfies Localized<string>,
};

export const aboutPage: Localized<InfoPage> = {
  en: {
    title: "Our story",
    intro:
      "NOUR means light. The house began with a simple idea: clothes for the long Moroccan summer and the grey Parisian winter, made from the same honest fibres.",
    sections: [
      {
        heading: "Between two cities",
        paragraphs: [
          "We design in Casablanca and source in Europe: linen from Normandy and Belgium, wool from Biella, cotton from Portugal. Each collection is small, and nothing is made to be thrown away.",
        ],
      },
      {
        heading: "Fewer, better pieces",
        paragraphs: [
          "Relaxed cuts, quiet colours, details you notice on the second look. We would rather you wear one of our coats for ten years than buy a new one every season.",
        ],
      },
      {
        heading: "A note on this site",
        paragraphs: [
          "NOUR is a fictional brand built as a portfolio project. Products, reviews and orders are demo data, and no payment is ever taken.",
        ],
      },
    ],
  },
  fr: {
    title: "Notre histoire",
    intro:
      "NOUR signifie lumière. La maison est née d’une idée simple : des vêtements pour le long été marocain comme pour l’hiver gris de Paris, dans les mêmes fibres honnêtes.",
    sections: [
      {
        heading: "Entre deux villes",
        paragraphs: [
          "Nous dessinons à Casablanca et nous nous fournissons en Europe : lin de Normandie et de Belgique, laine de Biella, coton du Portugal. Chaque collection est courte, et rien n’est fait pour être jeté.",
        ],
      },
      {
        heading: "Moins, mais mieux",
        paragraphs: [
          "Des coupes amples, des couleurs calmes, des détails qui se remarquent au second regard. Nous préférons que vous portiez un de nos manteaux dix ans plutôt que d’en acheter un nouveau chaque saison.",
        ],
      },
      {
        heading: "À propos de ce site",
        paragraphs: [
          "NOUR est une marque fictive créée pour un projet de portfolio. Produits, avis et commandes sont des données de démonstration, et aucun paiement n’est jamais encaissé.",
        ],
      },
    ],
  },
  ar: {
    title: "قصتنا",
    intro:
      "نور تعني الضوء. وُلدت الدار من فكرة بسيطة: ملابس لصيف المغرب الطويل ولشتاء باريس الرمادي، من الألياف الصادقة نفسها.",
    sections: [
      {
        heading: "بين مدينتين",
        paragraphs: [
          "نصمّم في الدار البيضاء ونختار خاماتنا من أوروبا: كتان من نورماندي وبلجيكا، وصوف من بييلا، وقطن من البرتغال. كل مجموعة صغيرة، ولا شيء يُصنع ليُرمى.",
        ],
      },
      {
        heading: "قطع أقل، وأفضل",
        paragraphs: [
          "قصّات واسعة وألوان هادئة وتفاصيل تلاحظها في النظرة الثانية. نفضّل أن ترتدي أحد معاطفنا عشر سنوات على أن تشتري معطفًا جديدًا كل موسم.",
        ],
      },
      {
        heading: "ملاحظة حول هذا الموقع",
        paragraphs: [
          "نور علامة تجارية خيالية أُنشئت ضمن مشروع معرض أعمال. المنتجات والتقييمات والطلبات بيانات تجريبية، ولا يُقتطع أي مبلغ أبدًا.",
        ],
      },
    ],
  },
};

/** Must match what the server really does: see src/server/privacy.ts and context.ts. */
export const privacyPage: Localized<InfoPage> = {
  en: {
    title: "Privacy",
    intro:
      "NOUR is a portfolio project, not a real shop. It does keep what you type into it, so please use made-up details. This page says what is stored, for how long, and how to remove it.",
    sections: [
      {
        heading: "What is stored",
        paragraphs: [
          "With an account: your name, email, preferred language, saved addresses, bag, wishlist, orders and reviews. Your password is stored only as a one-way hash, so nobody can read it.",
          "As a guest: your bag, and the email, name, phone and address of any order you place.",
          "Payments are simulated. Only the brand and last four digits of the test card are kept with the order.",
        ],
      },
      {
        heading: "What it is used for",
        paragraphs: [
          "Only to make the store work: keeping your bag, showing your orders and letting the store’s administrator manage them. Nothing is sold, no email is sent, and there is no advertising or analytics.",
          "If you write a review, your name appears next to it once it is approved.",
        ],
      },
      {
        heading: "How long it is kept",
        paragraphs: [
          "Accounts are kept until you delete them. Guest bags and the personal details of guest orders are removed automatically after 90 days.",
          "The demo accounts open a private copy of the store that is deleted after 24 hours.",
        ],
      },
      {
        heading: "Deleting your account",
        paragraphs: [
          "Sign in, open your account and choose “Delete my account”. Your profile, addresses, bag, wishlist and reviews are erased at once, and orders that haven’t shipped are cancelled.",
          "Past orders stay in the store’s figures without your name, email, phone, address or card digits. Copies in database backups disappear within a day.",
        ],
      },
      {
        heading: "Cookies",
        paragraphs: [
          "Five cookies, all needed for features you use: one keeps you signed in (30 days), one remembers a guest’s bag and orders (90 days), one opens your demo copy (1 day), and two remember your currency and language (1 year).",
        ],
      },
      {
        heading: "Where it is stored",
        paragraphs: [
          "The site runs on Vercel and its database on Neon, both in Frankfurt, Germany. Like any web host, Vercel may briefly log technical details such as your IP address. To limit abuse, the store also keeps a scrambled form of it for about a day.",
        ],
      },
    ],
  },
  fr: {
    title: "Confidentialité",
    intro:
      "NOUR est un projet de portfolio, pas une vraie boutique. Le site conserve pourtant ce que vous y saisissez : utilisez donc des informations fictives. Cette page explique ce qui est enregistré, pendant combien de temps, et comment le supprimer.",
    sections: [
      {
        heading: "Ce qui est enregistré",
        paragraphs: [
          "Avec un compte : votre nom, votre e-mail, votre langue, vos adresses, votre panier, vos favoris, vos commandes et vos avis. Votre mot de passe n’est conservé que sous forme d’empreinte irréversible : personne ne peut le lire.",
          "En tant qu’invité : votre panier, ainsi que l’e-mail, le nom, le téléphone et l’adresse des commandes que vous passez.",
          "Les paiements sont simulés. Seuls la marque et les quatre derniers chiffres de la carte de test sont conservés avec la commande.",
        ],
      },
      {
        heading: "À quoi cela sert",
        paragraphs: [
          "Uniquement à faire fonctionner la boutique : garder votre panier, afficher vos commandes et permettre à l’administrateur de les gérer. Rien n’est vendu, aucun e-mail n’est envoyé, et il n’y a ni publicité ni mesure d’audience.",
          "Si vous écrivez un avis, votre nom apparaît à côté une fois l’avis approuvé.",
        ],
      },
      {
        heading: "Durée de conservation",
        paragraphs: [
          "Les comptes sont conservés jusqu’à ce que vous les supprimiez. Les paniers d’invités et les données personnelles de leurs commandes sont supprimés automatiquement après 90 jours.",
          "Les comptes démo ouvrent une copie privée de la boutique, supprimée après 24 heures.",
        ],
      },
      {
        heading: "Supprimer votre compte",
        paragraphs: [
          "Connectez-vous, ouvrez votre compte et choisissez « Supprimer mon compte ». Votre profil, vos adresses, votre panier, vos favoris et vos avis sont effacés aussitôt, et les commandes non expédiées sont annulées.",
          "Les commandes passées restent dans les chiffres de la boutique, sans votre nom, e-mail, téléphone, adresse ni chiffres de carte. Les copies présentes dans les sauvegardes disparaissent en moins d’un jour.",
        ],
      },
      {
        heading: "Cookies",
        paragraphs: [
          "Cinq cookies, tous nécessaires aux fonctions que vous utilisez : un pour rester connecté (30 jours), un pour le panier et les commandes d’un invité (90 jours), un pour votre copie de démonstration (1 jour), et deux pour votre devise et votre langue (1 an).",
        ],
      },
      {
        heading: "Lieu de stockage",
        paragraphs: [
          "Le site est hébergé par Vercel et sa base de données par Neon, tous deux à Francfort, en Allemagne. Comme tout hébergeur, Vercel peut consigner brièvement des données techniques telles que votre adresse IP. Pour limiter les abus, la boutique en garde aussi une forme brouillée pendant environ un jour.",
        ],
      },
    ],
  },
  ar: {
    title: "الخصوصية",
    intro:
      "نور مشروع لمعرض أعمال وليس متجرًا حقيقيًا، لكنه يحتفظ بما تكتبه فيه، لذا يُرجى استخدام بيانات وهمية. توضح هذه الصفحة ما يُحفظ، ومدة حفظه، وكيفية حذفه.",
    sections: [
      {
        heading: "ما الذي يُحفظ",
        paragraphs: [
          "عند إنشاء حساب: اسمك وبريدك الإلكتروني ولغتك المفضلة وعناوينك وسلتك ومفضلتك وطلباتك وتقييماتك. تُحفظ كلمة المرور كبصمة مشفرة باتجاه واحد فقط، فلا يمكن لأحد قراءتها.",
          "عند التسوق كزائر: سلتك، والبريد الإلكتروني والاسم والهاتف والعنوان في كل طلب تقدمه.",
          "عمليات الدفع محاكاة. لا يُحفظ مع الطلب سوى نوع بطاقة الاختبار وآخر أربعة أرقام منها.",
        ],
      },
      {
        heading: "فيمَ تُستخدم",
        paragraphs: [
          "لتشغيل المتجر فقط: حفظ سلتك وعرض طلباتك وتمكين مدير المتجر من إدارتها. لا يُباع أي شيء، ولا تُرسل أي رسائل بريدية، ولا توجد إعلانات أو أدوات تحليل.",
          "إذا كتبت تقييمًا، يظهر اسمك بجانبه بعد الموافقة عليه.",
        ],
      },
      {
        heading: "مدة الحفظ",
        paragraphs: [
          "تُحفظ الحسابات إلى أن تحذفها. أما سلال الزوار والبيانات الشخصية في طلباتهم فتُحذف تلقائيًا بعد 90 يومًا.",
          "تفتح الحسابات التجريبية نسخة خاصة من المتجر تُحذف بعد 24 ساعة.",
        ],
      },
      {
        heading: "حذف حسابك",
        paragraphs: [
          "سجّل الدخول وافتح حسابك واختر «حذف حسابي». يُمحى ملفك وعناوينك وسلتك ومفضلتك وتقييماتك فورًا، وتُلغى الطلبات التي لم تُشحن بعد.",
          "تبقى الطلبات السابقة ضمن أرقام المتجر دون اسمك أو بريدك أو هاتفك أو عنوانك أو أرقام بطاقتك. وتختفي النسخ الموجودة في النسخ الاحتياطية خلال يوم.",
        ],
      },
      {
        heading: "ملفات تعريف الارتباط",
        paragraphs: [
          "خمسة ملفات، كلها ضرورية للميزات التي تستخدمها: واحد يبقيك مسجلًا (30 يومًا)، وواحد يتذكر سلة الزائر وطلباته (90 يومًا)، وواحد يفتح نسختك التجريبية (يوم واحد)، واثنان يتذكران العملة واللغة (سنة واحدة).",
        ],
      },
      {
        heading: "مكان الحفظ",
        paragraphs: [
          "يستضيف Vercel الموقع وتستضيف Neon قاعدة بياناته، وكلاهما في فرانكفورت بألمانيا. وكأي مستضيف، قد يسجل Vercel مؤقتًا بيانات تقنية مثل عنوان IP. وللحد من إساءة الاستخدام، يحتفظ المتجر أيضًا بصيغة مموهة منه لمدة يوم تقريبًا.",
        ],
      },
    ],
  },
};
