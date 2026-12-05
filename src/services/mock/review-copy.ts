import type { Locale } from "@/domain/types";

/**
 * Sample review copy for the demo order history. Product-agnostic on purpose, so any
 * line can draw from it. Reviews are user-generated: each stays in the language its
 * author wrote it in.
 */
type Copy = { title: string; body: string };

export const reviewCopy: Record<Locale, { high: Copy[]; mid: Copy[]; low: Copy[] }> = {
  en: {
    high: [
      {
        title: "Better in person",
        body: "The fabric is even nicer than in the photos. Fits true to size and the finishing is lovely.",
      },
      {
        title: "Wearing it constantly",
        body: "Bought it for a trip and haven't taken it off since. Washes well and keeps its shape.",
      },
      {
        title: "Quiet quality",
        body: "Simple, well cut and clearly made to last. Delivery was quick and the packaging was beautiful.",
      },
      {
        title: "Perfect colour",
        body: "The colour is warm and goes with everything I own. I'm tempted to order a second one.",
      },
      {
        title: "Lovely piece",
        body: "Soft from the first wear, relaxed without looking sloppy. Exactly what I was looking for.",
      },
    ],
    mid: [
      {
        title: "Nice, runs a little large",
        body: "Good quality and a beautiful colour, but I'd size down next time. The exchange was easy.",
      },
      {
        title: "Good, not perfect",
        body: "Lovely fabric. It creases more than I expected, but that's part of the charm I suppose.",
      },
    ],
    low: [
      {
        title: "Not for me",
        body: "Well made, but the cut didn't suit me. Returning it, which was straightforward.",
      },
    ],
  },
  fr: {
    high: [
      {
        title: "Encore plus beau en vrai",
        body: "La matière est superbe, la coupe tombe parfaitement. Taille normalement, je recommande.",
      },
      {
        title: "Je ne le quitte plus",
        body: "Acheté pour les vacances, je le porte tous les jours depuis. Il tient très bien au lavage.",
      },
      {
        title: "Qualité discrète",
        body: "Simple, bien coupé, des finitions soignées. Livraison rapide et emballage très soigné.",
      },
      {
        title: "Couleur parfaite",
        body: "Un ton chaud qui se marie avec toute ma garde-robe. Je vais sûrement en commander un deuxième.",
      },
    ],
    mid: [
      {
        title: "Bien, mais taille grand",
        body: "Belle qualité et jolie couleur, mais je prendrais une taille en dessous. Échange facile.",
      },
      {
        title: "Joli, quelques réserves",
        body: "Belle matière, mais elle se froisse plus que prévu. Cela dit, ça fait partie du charme du lin.",
      },
    ],
    low: [
      {
        title: "Pas pour moi",
        body: "Bien fait, mais la coupe ne me va pas. Retour simple et remboursement rapide.",
      },
    ],
  },
  ar: {
    high: [
      {
        title: "أجمل من الصور",
        body: "القماش رائع والقَصّة مضبوطة تماماً. المقاس مطابق، وأنصح به بشدة.",
      },
      {
        title: "لا أستغني عنه",
        body: "اشتريته للسفر وأصبحت أرتديه كل يوم. يحافظ على شكله بعد الغسيل.",
      },
      {
        title: "جودة هادئة",
        body: "تصميم بسيط وتشطيب متقن. التوصيل كان سريعاً والتغليف أنيقاً جداً.",
      },
      {
        title: "لون مثالي",
        body: "لون دافئ يتناسق مع كل ملابسي. سأطلب قطعة ثانية بالتأكيد.",
      },
    ],
    mid: [
      {
        title: "جميل لكن المقاس كبير قليلاً",
        body: "الجودة ممتازة واللون جميل، لكن أنصح باختيار مقاس أصغر. الاستبدال كان سهلاً.",
      },
    ],
    low: [
      {
        title: "لم يناسبني",
        body: "القطعة متقنة الصنع لكن القَصّة لم تناسبني. الإرجاع كان سهلاً وسريعاً.",
      },
    ],
  },
};
