import { z } from 'zod'

export function wrappedListSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    data: z.array(itemSchema),
    version: z.string().optional(),
  })
}