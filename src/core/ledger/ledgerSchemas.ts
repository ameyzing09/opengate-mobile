import { z } from 'zod'

export const maintenanceBillStatusSchema = z.enum(['PENDING', 'PARTIAL', 'PAID', 'OVERDUE'])

export const societyExpenseCategorySchema = z.enum([
  'MAINTENANCE',
  'UTILITIES',
  'STAFF_SALARY',
  'VENDOR_AMC',
  'REPAIRS',
  'ADMIN',
  'OTHER',
])

export const expensePaymentModeSchema = z.enum(['BANK_TRANSFER', 'UPI', 'CHEQUE', 'CASH'])

export const maintenanceBillSchema = z.object({
  id: z.string().min(1),
  flatId: z.string().min(1),
  wing: z.string(),
  flatNumber: z.string(),
  billingPeriod: z.string(),
  amountPaise: z.number().int(),
  paidPaise: z.number().int(),
  dueDate: z.string(),
  status: maintenanceBillStatusSchema,
  paymentRef: z.string().nullable(),
  paidAt: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: z.string(),
})

export const societyExpenseSchema = z
  .object({
    id: z.string().min(1),
    title: z.string(),
    category: societyExpenseCategorySchema,
    vendorName: z.string(),
    amountPaise: z.number().int(),
    expenseDate: z.string(),
    paymentMode: expensePaymentModeSchema,
    referenceNumber: z.string().nullable(),
    hasReceipt: z.boolean(),
    createdAt: z.string(),
  })
  .strict()

export const nocSchema = z.object({
  id: z.string().min(1),
  nocNumber: z.string(),
  flatId: z.string().min(1),
  wing: z.string(),
  flatNumber: z.string(),
  purpose: z.string(),
  issuedAt: z.string(),
})

export const myFlatLedgerSchema = z.object({
  totalBilledPaise: z.number().int(),
  totalPaidPaise: z.number().int(),
  outstandingPaise: z.number().int(),
  bills: z.array(maintenanceBillSchema),
  nocs: z.array(nocSchema),
})

export const ledgerSummarySchema = z.object({
  totalCollectedPaise: z.number().int(),
  totalExpensesPaise: z.number().int(),
  netBalancePaise: z.number().int(),
})

export type MaintenanceBillStatus = z.infer<typeof maintenanceBillStatusSchema>
export type SocietyExpenseCategory = z.infer<typeof societyExpenseCategorySchema>
export type ExpensePaymentMode = z.infer<typeof expensePaymentModeSchema>
export type MaintenanceBill = z.infer<typeof maintenanceBillSchema>
export type SocietyExpense = z.infer<typeof societyExpenseSchema>
export type NocCertificate = z.infer<typeof nocSchema>
export type MyFlatLedger = z.infer<typeof myFlatLedgerSchema>
export type LedgerSummary = z.infer<typeof ledgerSummarySchema>

export type ExpenseListParams = {
  category?: SocietyExpenseCategory
  month?: string
}
