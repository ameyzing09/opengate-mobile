import { z } from 'zod'
import { wrappedListSchema } from '@/core/http/wrappedListSchema'

export function parseWrappedList<T extends z.ZodType>(
  itemSchema: T,
  raw: unknown,
): z.infer<T>[] {
  const envelope = wrappedListSchema(itemSchema)
  const wrapped = envelope.safeParse(raw)
  if (wrapped.success) {
    return wrapped.data.data
  }
  return z.array(itemSchema).parse(raw)
}