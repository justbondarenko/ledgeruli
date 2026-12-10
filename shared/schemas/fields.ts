import { z } from 'zod/v4'

/**
 * The text fields party details are made of. Shared so the issuer and a client
 * agree on what "an address line" is — they end up side by side on the same
 * printed document.
 */
export const requiredText = (label: string) =>
  z.string().trim().min(1, `${label} is required.`).max(200, `${label} is too long.`)

/** Blank and absent both mean "not provided", and the column stores NULL. */
export const optionalText = z
  .string()
  .trim()
  .max(200)
  .nullish()
  .transform((value) => value || null)

export const optionalEmail = optionalText.refine(
  (value) => value === null || z.email().safeParse(value).success,
  'Enter a valid email address.',
)
