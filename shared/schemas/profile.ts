import { z } from 'zod/v4'
import { optionalEmail, optionalText, requiredText } from './fields'

export const profileInputSchema = z.object({
  legalName: requiredText('Legal name'),
  addressLine1: requiredText('Address'),
  addressLine2: optionalText,
  city: requiredText('City'),
  postalCode: optionalText,
  country: requiredText('Country'),
  phone: optionalText,
  email: optionalEmail,
  // Without it the invoice is not a valid document, so it is required here and
  // not merely encouraged in the UI.
  taxId: requiredText('Tax ID'),
})

export const profileSchema = profileInputSchema.extend({
  updatedAt: z.string().datetime(),
})

// Letters and digits only: IBANs and SWIFT codes are written with spaces for
// readability, stored without them, and compared without them.
const compactCode = (max: number) =>
  z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s-]/g, '').toUpperCase())
    .pipe(z.string().max(max))

export const bankAccountInputSchema = z.object({
  label: requiredText('Label'),
  beneficiary: requiredText('Beneficiary'),
  bankName: requiredText('Bank name'),
  iban: compactCode(34).pipe(
    z.string().regex(/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/, 'Enter a valid IBAN.'),
  ),
  swift: compactCode(11).pipe(
    z.string().regex(/^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/, 'Enter a valid SWIFT/BIC code.'),
  ),
  isDefault: z.boolean().optional(),
})

export const bankAccountUpdateSchema = bankAccountInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update.')

export const bankAccountSchema = bankAccountInputSchema.extend({
  id: z.string().uuid(),
  isDefault: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export type ProfileInput = z.infer<typeof profileInputSchema>
export type Profile = z.infer<typeof profileSchema>
export type BankAccountInput = z.infer<typeof bankAccountInputSchema>
export type BankAccountUpdate = z.infer<typeof bankAccountUpdateSchema>
export type BankAccount = z.infer<typeof bankAccountSchema>
