/** Input validation for every API call. The server is the authority. */
import { z } from "zod";
import { locales } from "@/i18n/locales";
import { currencies } from "@/lib/currency";
import { ApiError } from "./errors";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined);

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const signUpSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  password: z.string().min(8).max(72),
  locale: z.enum(locales),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(72),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  locale: z.enum(locales),
});

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s().-]{6,32}$/),
  line1: z.string().trim().min(3).max(200),
  line2: optionalText(200),
  city: z.string().trim().min(2).max(100),
  region: optionalText(100),
  postalCode: optionalText(20),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/),
});

export const addressSchema = shippingAddressSchema.extend({ label: optionalText(40) });

export const checkoutSchema = z.object({
  email: emailSchema,
  address: shippingAddressSchema,
  currency: z.enum(currencies),
  locale: z.enum(locales),
  payment: z.discriminatedUnion("method", [
    z.object({ method: z.literal("cod") }),
    z.object({
      method: z.literal("card"),
      name: z.string().trim().min(2).max(120),
      number: z.string().max(32),
      expiry: z.string().max(7),
      cvc: z.string().max(4),
    }),
  ]),
});

export const reviewSchema = z.object({
  productSlug: z.string().min(1),
  rating: z.int().min(1).max(5),
  title: optionalText(80),
  body: z.string().trim().min(10).max(2000),
  locale: z.enum(locales),
});

export const rateSchema = z.object({
  currency: z.enum(currencies),
  rate: z.number().positive().max(1000),
  rounding: z.int().positive().max(10_000),
});

export const orderStatusSchema = z.object({
  number: z.string().min(1).max(20),
  status: z.enum(["pending", "paid", "shipped", "delivered", "cancelled"]),
  note: optionalText(200),
});

export const stockSchema = z.object({
  variantId: z.string().min(1),
  stock: z.int().min(0).max(9999),
});

export const moderationSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["approved", "rejected"]),
});

/** Ids, slugs and order numbers. */
export const keySchema = z.string().min(1).max(200);

export const demoRoleSchema = z.enum(["customer", "admin"]);

export type SignUpInput = z.input<typeof signUpSchema>;
export type SignInInput = z.input<typeof signInSchema>;
export type ProfileInput = z.input<typeof profileSchema>;
export type AddressInput = z.input<typeof addressSchema>;
export type CheckoutInput = z.input<typeof checkoutSchema>;
export type ReviewInput = z.input<typeof reviewSchema>;
export type RateInput = z.input<typeof rateSchema>;

/** Validate input or throw a `validation` ApiError listing the failing fields. */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  throw new ApiError("validation", "Invalid input", {
    fields: result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      code: issue.code,
    })),
  });
}
