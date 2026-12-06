import type { FastifyInstance } from 'fastify';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  staffApplicationIdSchema, staffApplicationQueueQuerySchema, staffApplicationTransitionSchema,
} from '../domain/staff-customer-applications.js';
import {
  getStaffApplication, listStaffApplicationQueue, transitionStaffApplication,
} from '../services/staff-customer-applications.js';

export async function staffCustomerApplicationRoutes(app: FastifyInstance) {
  app.get('/api/v1/admin/customer-applications', async (request, reply) => {
    await requirePermission(request, 'applications:read');
    const query = staffApplicationQueueQuerySchema.safeParse(request.query);
    if (!query.success) return reply.code(400).send({ error: 'Invalid application queue query', details: query.error.flatten() });
    return { data: await listStaffApplicationQueue(query.data.status, query.data.limit) };
  });

  app.get<{ Params: { applicationId: string } }>('/api/v1/admin/customer-applications/:applicationId', async (request, reply) => {
    await requirePermission(request, 'applications:read');
    const id = staffApplicationIdSchema.safeParse(request.params.applicationId);
    if (!id.success) return reply.code(400).send({ error: 'Invalid application identifier' });
    return { data: await getStaffApplication(id.data) };
  });

  app.post<{ Params: { applicationId: string } }>('/api/v1/admin/customer-applications/:applicationId/transitions', async (request, reply) => {
    const staffId = await requirePermission(request, 'applications:review');
    const id = staffApplicationIdSchema.safeParse(request.params.applicationId);
    if (!id.success) return reply.code(400).send({ error: 'Invalid application identifier' });
    const body = staffApplicationTransitionSchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'Invalid application transition', details: body.error.flatten() });
    return { data: await transitionStaffApplication(id.data, staffId, body.data.status, body.data.reason) };
  });
}
