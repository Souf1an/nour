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
  city: { en: "Casablanca", fr: "Casablanca", ar: "الدار البيضاء" } satisfies Localized<string>,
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
