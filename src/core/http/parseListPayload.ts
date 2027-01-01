import { z } from 'zod'
import { wrappedListSchema } from '@/core/http/wrappedListSchema'

const paginatedItemsSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    page: z.number().optional(),
    limit: z.number().optional(),
    total: z.number().optional(),
  })

export function parseListPayload<T extends z.ZodType>(
  itemSchema: T,
  raw: unknown,
): z.infer<T>[] {
  const wrapped = wrappedListSchema(itemSchema).safeParse(raw)
  if (wrapped.success) {
    return wrapped.data.data
  }
  const paged = paginatedItemsSchema(itemSchema).safeParse(raw)
  if (paged.success) {
    return paged.data.items
  }
  return wrappedListSchema(itemSchema).parse(raw).data
}
