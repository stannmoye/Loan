import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { applicationFormDraftSchema, type ApplicationFormDraftInput } from '../domain/application-form.js';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  activateApplicationForm,
  createApplicationFormDraft,
  listApplicationFormVersions,
} from '../services/application-form-admin.js';

export type ApplicationFormAdminRouteService = {
  list: typeof listApplicationFormVersions;
  create: typeof createApplicationFormDraft;
  activate: typeof activateApplicationForm;
};

export type ApplicationFormAdminRouteOptions = {
  service?: ApplicationFormAdminRouteService;
  authorize?: typeof requirePermission;
};

export function buildApplicationFormAdminRoutes(options: ApplicationFormAdminRouteOptions = {}) {
  const service = options.service ?? {
    list: listApplicationFormVersions,
    create: createApplicationFormDraft,
    activate: activateApplicationForm,
  };
  const authorize = options.authorize ?? requirePermission;

  return async function applicationFormAdminRoutes(app: FastifyInstance) {
    app.get('/api/v1/admin/application-forms', async (request, reply) => {
      await authorize(request, 'application_forms:write');
      const query = z.object({ code: z.string().regex(/^[a-z][a-z0-9-]{1,79}$/).optional() }).safeParse(request.query);
      if (!query.success) return reply.code(400).send({ error: 'Invalid application form query' });
      return { data: await service.list(query.data.code) };
    });

    app.post('/api/v1/admin/application-forms', async (request, reply) => {
      const actorId = await authorize(request, 'application_forms:write');
      const parsed = applicationFormDraftSchema.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid application form definition', details: parsed.error.flatten() });
      return reply.code(201).send({ data: await service.create(parsed.data as ApplicationFormDraftInput, actorId) });
    });

    app.post<{ Params: { formId: string } }>('/api/v1/admin/application-forms/:formId/activate', async (request, reply) => {
      const actorId = await authorize(request, 'application_forms:publish');
      if (!/^[1-9]\\d*$/.test(request.params.formId)) return reply.code(400).send({ error: 'Invalid application form identifier' });
      const formId = Number(request.params.formId);
      if (!Number.isSafeInteger(formId)) return reply.code(400).send({ error: 'Invalid application form identifier' });
      return { data: await service.activate(formId, actorId) };
    });
  };
}

export const applicationFormAdminRoutes = buildApplicationFormAdminRoutes();
