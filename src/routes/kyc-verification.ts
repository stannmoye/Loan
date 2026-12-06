import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { createKycCaseSchema, transitionKycCaseSchema, kycCaseStatuses } from '../domain/kyc-verification.js';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  getKycVerificationCase,
  listKycVerificationCases,
  openKycVerificationCase,
  transitionKycVerificationCase,
} from '../services/kyc-verification.js';

export const kycVerificationRoutes = async (app: FastifyInstance) => {
  app.get('/api/v1/admin/verification-cases', async (request, reply) => {
    await requirePermission(request, 'verification:review');
    const query = z.object({
      limit: z.coerce.number().int().min(1).max(100).default(50),
      status: z.enum(kycCaseStatuses).optional(),
    }).safeParse(request.query);
    if (!query.success) return reply.code(400).send({ error: 'Invalid verification queue query' });
    return { data: await listKycVerificationCases(query.data.limit, query.data.status) };
  });

  app.post('/api/v1/admin/verification-cases', async (request, reply) => {
    const actorId = await requirePermission(request, 'verification:review');
    const body = createKycCaseSchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'Invalid verification case', details: body.error.flatten() });
    const data = await openKycVerificationCase(body.data.applicationId, actorId, body.data.reason);
    return reply.code(201).send({ data });
  });

  app.get<{ Params: { caseId: string } }>('/api/v1/admin/verification-cases/:caseId', async (request, reply) => {
    await requirePermission(request, 'verification:review');
    const id = z.string().uuid().safeParse(request.params.caseId);
    if (!id.success) return reply.code(400).send({ error: 'Invalid verification case identifier' });
    return { data: await getKycVerificationCase(id.data) };
  });

  app.post<{ Params: { caseId: string } }>('/api/v1/admin/verification-cases/:caseId/transition', async (request, reply) => {
    const actorId = await requirePermission(request, 'verification:review');
    const id = z.string().uuid().safeParse(request.params.caseId);
    const body = transitionKycCaseSchema.safeParse(request.body);
    if (!id.success) return reply.code(400).send({ error: 'Invalid verification case identifier' });
    if (!body.success) return reply.code(400).send({ error: 'Invalid verification case transition', details: body.error.flatten() });
    return { data: await transitionKycVerificationCase(id.data, actorId, body.data.toStatus, body.data.reason) };
  });
};
