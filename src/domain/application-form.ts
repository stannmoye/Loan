import { z } from 'zod';

const fieldBase = {
  code: z.string().regex(/^[a-z][a-z0-9_]{1,63}$/),
  label: z.string().trim().min(2).max(160),
  required: z.boolean(),
};

const formFieldSchema = z.discriminatedUnion('type', [
  z.object({ ...fieldBase, type: z.literal('text'), maxLength: z.number().int().min(1).max(2000).default(200) }).strict(),
  z.object({ ...fieldBase, type: z.literal('textarea'), maxLength: z.number().int().min(1).max(4000).default(2000) }).strict(),
  z.object({ ...fieldBase, type: z.literal('select'), options: z.array(z.string().trim().min(1).max(120)).min(1).max(30) }).strict(),
  z.object({ ...fieldBase, type: z.literal('boolean') }).strict(),
]);

const applicationFormDefinitionBaseSchema = z.object({
  code: z.string().regex(/^[a-z][a-z0-9-]{1,79}$/),
  version: z.number().int().positive(),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000),
  fields: z.array(formFieldSchema).min(1).max(30),
}).strict();

function requireUniqueFieldCodes(
  form: { fields: Array<{ code: string }> },
  context: z.RefinementCtx,
) {
  const codes = form.fields.map((field) => field.code);
  if (new Set(codes).size !== codes.length) {
    context.addIssue({ code: 'custom', path: ['fields'], message: 'Form field codes must be unique' });
  }
}

export const applicationFormDefinitionSchema = applicationFormDefinitionBaseSchema.superRefine(requireUniqueFieldCodes);
export const applicationFormDraftSchema = applicationFormDefinitionBaseSchema
  .omit({ version: true })
  .superRefine(requireUniqueFieldCodes);

export type ApplicationFormDefinition = z.infer<typeof applicationFormDefinitionSchema>;
export type ApplicationFormDraftInput = z.infer<typeof applicationFormDraftSchema>;

export function validateApplicationFormAnswers(definition: unknown, answers: unknown): { success: true; data: Record<string, unknown> } | { success: false; errors: string[] } {
  const parsedDefinition = applicationFormDefinitionSchema.safeParse(definition);
  if (!parsedDefinition.success) return { success: false, errors: ['The stored application form definition is invalid'] };
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { success: false, errors: ['Form answers must be an object'] };
  }
  const values = answers as Record<string, unknown>;
  const allowed = new Set(parsedDefinition.data.fields.map((field) => field.code));
  const unknownFields = Object.keys(values).filter((key) => !allowed.has(key));
  if (unknownFields.length) return { success: false, errors: ['Unknown form fields: ' + unknownFields.join(', ')] };
  const errors: string[] = [];
  const normalized: Record<string, unknown> = {};
  for (const field of parsedDefinition.data.fields) {
    const value = values[field.code];
    if (value === undefined || value === null || value === '') {
      if (field.required) errors.push(field.label + ' is required');
      continue;
    }
    if (field.type === 'text' || field.type === 'textarea') {
      if (typeof value !== 'string' || value.trim().length > field.maxLength || value.trim().length === 0) {
        errors.push(field.label + ' must be valid text of at most ' + field.maxLength + ' characters');
      } else {
        normalized[field.code] = value.trim();
      }
    } else if (field.type === 'select') {
      if (typeof value !== 'string' || !field.options.includes(value)) errors.push(field.label + ' has an unsupported selection');
      else normalized[field.code] = value;
    } else if (typeof value !== 'boolean') {
      errors.push(field.label + ' must be true or false');
    } else {
      normalized[field.code] = value;
    }
  }
  return errors.length ? { success: false, errors } : { success: true, data: normalized };
}
