import { z } from 'zod'

export const pollOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  sortOrder: z.number(),
  voteCount: z.number(),
})

export const pollSchema = z.object({
  id: z.string().min(1),
  question: z.string(),
  description: z.string().optional(),
  closesAt: z.string(),
  createdAt: z.string(),
  isClosed: z.boolean(),
  totalVotes: z.number(),
  myFlatVotedOptionId: z.string().nullable(),
  options: z.array(pollOptionSchema),
})

export type Poll = z.infer<typeof pollSchema>
export type PollOption = z.infer<typeof pollOptionSchema>
