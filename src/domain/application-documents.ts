import { z } from 'zod';

export const staffApplicationDocumentRequestSchema = z.object({
  documentType: z.string().trim().regex(/^[a-z][a-z0-9_]{1,63}$/),
  title: z.string().trim().min(3).max(120),
  instructions: z.string().trim().min(10).max(2000),
}).strict();

export type StaffApplicationDocumentRequest = z.infer<typeof staffApplicationDocumentRequestSchema>;
