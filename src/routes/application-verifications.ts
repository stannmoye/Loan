import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { applicationIdSchema } from '../domain/customer-loan-application.js';
import {
  createVerificationCaseSchema,
  verificationQueueQuerySchema,
  verificationReviewSchema,
} from '../domain/application-verification.js';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  createApplicationVerificationCase,
  getApplicationVerificationCase,
  listApplicationVerificationCases,
  reviewApplicationVerificationCase,
  runApplicationVerificationProviderCheck,
} from '../services/application-verification.js';
import type { VerificationProvider } from '../domain/application-verification.js';

export type ApplicationVerificationRouteService = {
  create: typeof createApplicationVerificationCase;
  list: typeof listApplicationVerificationCases;
  get: typeof getApplicationVerificationCase;
  providerCheck: typeof runApplicationVerificationProviderCheck;
  review: typeof reviewApplicationVerificationCase;
};

export type ApplicationVerificationRouteOptions = {
  service?: ApplicationVerificationRouteService;
  authorize?: typeof requirePermission;
  provider?: VerificationProvider;
};

export function buildApplicationVerificationRoutes(options: ApplicationVerificationRouteOptions = {}) {
  const service = options.service ?? {
    create: createApplicationVerificationCase,
    list: listApplicationVerificationCases,
    get: getApplicationVerificationCase,
    providerCheck: runApplicationVerificationProviderCheck,
    review: reviewApplicationVerificationCase,
  };
  const authorize = options.authorize ?? requirePermission;

  return async function applicationVerificationRoutes(app: FastifyInstance) {
    app.get('/api/v1/admin/verifications', async (request, reply) => {
      await authorize(request, 'applications:review');
      const parsed = verificationQueueQuerySchema.safeParse(request.query);
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid verification queue query' });
      return { data: await service.list(parsed.data) };
    });

    app.post<{ Params: { applicationId: string } }>('/api/v1/admin/applications/:applicationId/verifications', async (request, reply) => {
      const actorId = await authorize(request, 'applications:review');
      const applicationId = applicationIdSchema.safeParse(request.params.applicationId);
      const body = createVerificationCaseSchema.safeParse(request.body);
      if (!applicationId.success) return reply.code(400).send({ error: 'Invalid application identifier' });
      if (!body.success) return reply.code(400).send({ error: 'Invalid verification case', details: body.error.flatten() });
      return reply.code(201).send({ data: await service.create(applicationId.data, actorId, body.data) });
    });

    app.get<{ Params: { caseId: string } }>('/api/v1/admin/verifications/:caseId', async (request, reply) => {
      await authorize(request, 'applications:review');
      const caseId = z.string().uuid().safeParse(request.params.caseId);
      if (!caseId.success) return reply.code(400).send({ error: 'Invalid verification case identifier' });
      return { data: await service.get(caseId.data) };
    });

    app.post<{ Params: { caseId: string } }>('/api/v1/admin/verifications/:caseId/provider-check', async (request, reply) => {
      const actorId = await authorize(request, 'verification:provider_check');
      const caseId = z.string().uuid().safeParse(request.params.caseId);
      if (!caseId.success) return reply.code(400).send({ error: 'Invalid verification case identifier' });
      return { data: await service.providerCheck(caseId.data, actorId, options.provider) };
    });

    app.post<{ Params: { caseId: string } }>('/api/v1/admin/verifications/:caseId/review', async (request, reply) => {
      const actorId = await authorize(request, 'verification:decide');
      const caseId = z.string().uuid().safeParse(request.params.caseId);
      const body = verificationReviewSchema.safeParse(request.body);
      if (!caseId.success) return reply.code(400).send({ error: 'Invalid verification case identifier' });
      if (!body.success) return reply.code(400).send({ error: 'Invalid verification review', details: body.error.flatten() });
      return { data: await service.review(caseId.data, actorId, body.data) };
    });
  };
}

export const applicationVerificationRoutes = buildApplicationVerificationRoutes();
