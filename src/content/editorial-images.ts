import type messages from "@/messages/en.json";

/**
 * Editorial (campaign) imagery for the home page.
 *
 * All photos are from Unsplash under the Unsplash License (free to use, no attribution
 * required, though we credit photographers anyway: see docs/IMAGE_CREDITS.md).
 * For now they're served from Unsplash's CDN through next/image. Phase 2 copies them
 * into Supabase Storage alongside the product images.
 */

export type EditorialImage = {
  src: string;
  /** Key under `home.images` in the message files (localized alt text). Typed, so a
   *  missing translation fails typecheck. */
  altKey: keyof (typeof messages)["home"]["images"];
  photographer: string;
  unsplashPage: string;
  /** CSS object-position, tuned so each crop keeps its subject on mobile and desktop. */
  focus?: string;
};

// Request a capped size from Unsplash's CDN: originals can be 20+ MB, which makes the
// Next image optimizer time out fetching them. next/image then resizes from this.
const unsplash = (id: string) =>
  `https://images.unsplash.com/${id}?w=2000&q=80&auto=format&fit=max`;

export const editorialImages = {
  hero: {
    src: unsplash("photo-1481754100984-dbae571fe45b"),
    altKey: "hero",
    photographer: "Martino Pietropoli",
    unsplashPage: "https://unsplash.com/photos/woman-walking-with-shadow-pirWeToS2mA",
    // The figure sits right of centre: keep her in frame on narrow portrait crops.
    focus: "72% 60%",
  },
  spreadLarge: {
    src: unsplash("photo-1778438752586-90011d7945fa"),
    altKey: "spreadLarge",
    photographer: "nor fdsa",
    unsplashPage: "https://unsplash.com/photos/person-walking-down-a-sunlit-hallway-kImifYlDLYA",
  },
  spreadSmall: {
    src: unsplash("photo-1682421938316-4b186e25174c"),
    altKey: "spreadSmall",
    photographer: "Saad Ahmad",
    unsplashPage: "https://unsplash.com/photos/a-shadow-of-a-plant-on-a-curtain-3VSa5sbvdpc",
  },
  outerwear: {
    src: unsplash("photo-1618333453296-9e35280fd6b1"),
    altKey: "outerwear",
    photographer: "The AW Creative Digital Marketing",
    unsplashPage:
      "https://unsplash.com/photos/woman-in-brown-coat-standing-on-sidewalk-during-daytime-0gS2Ia5a-Pw",
  },
  knitwear: {
    src: unsplash("photo-1773747310674-b42a55d72003"),
    altKey: "knitwear",
    photographer: "Yuliia Pakhomova",
    unsplashPage:
      "https://unsplash.com/photos/a-cream-colored-fuzzy-sweater-hanging-on-a-hanger-nU5cyclcWuA",
  },
  shirts: {
    src: unsplash("photo-1793263145472-eab42964c52c"),
    altKey: "shirts",
    photographer: "Margo Evardson",
    unsplashPage: "https://unsplash.com/photos/woman-in-white-shirt-during-golden-hour-p0szCewNk80",
  },
  trousers: {
    src: unsplash("photo-1728507523256-47e4caeed925"),
    altKey: "trousers",
    photographer: "Good Faces",
    unsplashPage:
      "https://unsplash.com/photos/a-woman-standing-in-front-of-a-brown-wall-8an7-XfzBDA",
  },
  accessories: {
    src: unsplash("photo-1786872814428-1f0d8d685217"),
    altKey: "accessories",
    photographer: "Volodymyr Kozhevnikov",
    unsplashPage: "https://unsplash.com/photos/beige-leather-bag-with-coral-FYWNzQnXgsk",
  },
} satisfies Record<string, EditorialImage>;
