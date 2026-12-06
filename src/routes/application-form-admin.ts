import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { applicationFormDraftSchema } from '../domain/application-form.js';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  activateApplicationForm,
  createApplicationFormDraft,
  listApplicationFormVersions,
} from '../services/application-form-admin.js';

export async function applicationFormAdminRoutes(app: FastifyInstance) {
  app.get('/api/v1/admin/application-forms', async (request, reply) => {
    await requirePermission(request, 'application_forms:write');
    const query = z.object({ code: z.string().regex(/^[a-z][a-z0-9-]{1,79}$/).optional() }).safeParse(request.query);
    if (!query.success) return reply.code(400).send({ error: 'Invalid application form query' });
    return { data: await listApplicationFormVersions(query.data.code) };
  });

  app.post('/api/v1/admin/application-forms', async (request, reply) => {
    const actorId = await requirePermission(request, 'application_forms:write');
    const parsed = applicationFormDraftSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid application form definition', details: parsed.error.flatten() });
    return reply.code(201).send({ data: await createApplicationFormDraft(parsed.data, actorId) });
  });

  app.post<{ Params: { formId: string } }>('/api/v1/admin/application-forms/:formId/activate', async (request, reply) => {
    const actorId = await requirePermission(request, 'application_forms:publish');
    if (!/^[1-9]\\d*$/.test(request.params.formId)) return reply.code(400).send({ error: 'Invalid application form identifier' });
    const formId = Number(request.params.formId);
    if (!Number.isSafeInteger(formId)) return reply.code(400).send({ error: 'Invalid application form identifier' });
    return { data: await activateApplicationForm(formId, actorId) };
  });
}
