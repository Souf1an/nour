/** Body measurements (cm) behind the size guide. Ranges are inclusive. */
export const sizeGuide = {
  tops: {
    columns: ["chest", "waist"] as const,
    rows: [
      { size: "XS", chest: "82–86", waist: "64–68" },
      { size: "S", chest: "86–90", waist: "68–72" },
      { size: "M", chest: "90–96", waist: "72–78" },
      { size: "L", chest: "96–102", waist: "78–84" },
      { size: "XL", chest: "102–108", waist: "84–90" },
    ],
  },
  bottoms: {
    columns: ["waist", "hips", "inseam"] as const,
    rows: [
      { size: "XS", waist: "62–66", hips: "88–92", inseam: "76" },
      { size: "S", waist: "66–70", hips: "92–96", inseam: "77" },
      { size: "M", waist: "70–76", hips: "96–102", inseam: "78" },
      { size: "L", waist: "76–82", hips: "102–108", inseam: "79" },
      { size: "XL", waist: "82–88", hips: "108–114", inseam: "80" },
    ],
  },
} as const;

export type SizeGuideKind = keyof typeof sizeGuide;

/** Which table a category uses; accessories are one size. */
export const sizeGuideFor = (category: string): SizeGuideKind | null =>
  category === "trousers" ? "bottoms" : category === "accessories" ? null : "tops";
