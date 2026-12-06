import type { FastifyInstance } from 'fastify';
import { applicationWorkflowDefinitionDraftSchema, type ApplicationWorkflowDefinitionDraft } from '../domain/application-workflow.js';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  activateApplicationWorkflow,
  createApplicationWorkflowDraft,
  listApplicationWorkflowVersions,
} from '../services/application-workflow-admin.js';

export type ApplicationWorkflowAdminRouteService = {
  list: typeof listApplicationWorkflowVersions;
  create: typeof createApplicationWorkflowDraft;
  activate: typeof activateApplicationWorkflow;
};

export type ApplicationWorkflowAdminRouteOptions = {
  service?: ApplicationWorkflowAdminRouteService;
  authorize?: typeof requirePermission;
};

export function buildApplicationWorkflowAdminRoutes(options: ApplicationWorkflowAdminRouteOptions = {}) {
  const service = options.service ?? {
    list: listApplicationWorkflowVersions,
    create: createApplicationWorkflowDraft,
    activate: activateApplicationWorkflow,
  };
  const authorize = options.authorize ?? requirePermission;

  return async function applicationWorkflowAdminRoutes(app: FastifyInstance) {
    app.get('/api/v1/admin/application-workflows', async (request, reply) => {
      await authorize(request, 'application_workflows:write');
      return { data: await service.list() };
    });

    app.post('/api/v1/admin/application-workflows', async (request, reply) => {
      const actorId = await authorize(request, 'application_workflows:write');
      const parsed = applicationWorkflowDefinitionDraftSchema.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid application workflow definition', details: parsed.error.flatten() });
      return reply.code(201).send({ data: await service.create(parsed.data as ApplicationWorkflowDefinitionDraft, actorId) });
    });

    app.post<{ Params: { workflowId: string } }>('/api/v1/admin/application-workflows/:workflowId/activate', async (request, reply) => {
      const actorId = await authorize(request, 'application_workflows:publish');
      if (!/^[1-9]\\d*$/.test(request.params.workflowId)) return reply.code(400).send({ error: 'Invalid workflow identifier' });
      const workflowId = Number(request.params.workflowId);
      if (!Number.isSafeInteger(workflowId)) return reply.code(400).send({ error: 'Invalid workflow identifier' });
      return { data: await service.activate(workflowId, actorId) };
    });
  };
}

export const applicationWorkflowAdminRoutes = buildApplicationWorkflowAdminRoutes();
