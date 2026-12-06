import type { FastifyInstance } from 'fastify';
import {
  staffApplicationDocumentRequestSchema,
} from '../domain/application-documents.js';
import { requirePermission as verifyStaffPermission } from '../plugins/admin-auth.js';
import {
  staffApplicationIdSchema, staffApplicationQueueQuerySchema, staffApplicationTransitionSchema,
} from '../domain/staff-customer-applications.js';
import {
  getStaffApplication, listStaffApplicationQueue, requestStaffApplicationDocument, transitionStaffApplication,
} from '../services/staff-customer-applications.js';

export type StaffApplicationRouteService = {
  list: typeof listStaffApplicationQueue;
  get: typeof getStaffApplication;
  transition: typeof transitionStaffApplication;
  requestDocument: typeof requestStaffApplicationDocument;
};

export type StaffApplicationRouteOptions = {
  service?: StaffApplicationRouteService;
  requirePermission?: typeof verifyStaffPermission;
};

function routeService(): StaffApplicationRouteService {
  return {
    list: listStaffApplicationQueue,
    get: getStaffApplication,
    transition: transitionStaffApplication,
    requestDocument: requestStaffApplicationDocument,
  };
}

export function buildStaffCustomerApplicationRoutes(options: StaffApplicationRouteOptions = {}) {
  const service = options.service ?? routeService();
  const authorize = options.requirePermission ?? verifyStaffPermission;

  return async function staffCustomerApplicationRoutes(app: FastifyInstance) {
    app.get('/api/v1/admin/customer-applications', async (request, reply) => {
      await authorize(request, 'applications:read');
      const query = staffApplicationQueueQuerySchema.safeParse(request.query);
      if (!query.success) return reply.code(400).send({ error: 'Invalid application queue query', details: query.error.flatten() });
      return { data: await service.list(query.data.status, query.data.limit) };
    });

    app.get<{ Params: { applicationId: string } }>('/api/v1/admin/customer-applications/:applicationId', async (request, reply) => {
      await authorize(request, 'applications:read');
      const id = staffApplicationIdSchema.safeParse(request.params.applicationId);
      if (!id.success) return reply.code(400).send({ error: 'Invalid application identifier' });
      return { data: await service.get(id.data) };
    });

    app.post<{ Params: { applicationId: string } }>('/api/v1/admin/customer-applications/:applicationId/transitions', async (request, reply) => {
      const staffId = await authorize(request, 'applications:review');
      const id = staffApplicationIdSchema.safeParse(request.params.applicationId);
      if (!id.success) return reply.code(400).send({ error: 'Invalid application identifier' });
      const body = staffApplicationTransitionSchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send({ error: 'Invalid application transition', details: body.error.flatten() });
      return { data: await service.transition(id.data, staffId, body.data.status, body.data.reason) };
    });

    app.post<{ Params: { applicationId: string } }>('/api/v1/admin/customer-applications/:applicationId/document-requests', async (request, reply) => {
      const staffId = await authorize(request, 'applications:review');
      const id = staffApplicationIdSchema.safeParse(request.params.applicationId);
      if (!id.success) return reply.code(400).send({ error: 'Invalid application identifier' });
      const body = staffApplicationDocumentRequestSchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send({ error: 'Invalid document request', details: body.error.flatten() });
      return reply.code(201).send({ data: await service.requestDocument(id.data, staffId, body.data) });
    });
  };
}

export const staffCustomerApplicationRoutes = buildStaffCustomerApplicationRoutes();
