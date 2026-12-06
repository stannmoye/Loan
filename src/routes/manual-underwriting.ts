import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  openUnderwritingCaseSchema,
  transitionUnderwritingCaseSchema,
  underwritingRecommendationSchema,
  underwritingCaseStatuses,
} from '../domain/manual-underwriting.js';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  getManualUnderwritingCase,
  listManualUnderwritingCases,
  openManualUnderwritingCase,
  recordManualUnderwritingRecommendation,
  transitionManualUnderwritingCase,
} from '../services/manual-underwriting.js';

export type ManualUnderwritingRouteService = {
  list: typeof listManualUnderwritingCases;
  get: typeof getManualUnderwritingCase;
  open: typeof openManualUnderwritingCase;
  transition: typeof transitionManualUnderwritingCase;
  recommend: typeof recordManualUnderwritingRecommendation;
};
export type ManualUnderwritingRouteOptions = {
  service?: ManualUnderwritingRouteService;
  authorize?: typeof requirePermission;
};

export function buildManualUnderwritingRoutes(options: ManualUnderwritingRouteOptions = {}) {
  const service = options.service ?? {
    list: listManualUnderwritingCases,
    get: getManualUnderwritingCase,
    open: openManualUnderwritingCase,
    transition: transitionManualUnderwritingCase,
    recommend: recordManualUnderwritingRecommendation,
  };
  const authorize = options.authorize ?? requirePermission;

  return async (app: FastifyInstance) => {
    app.get('/api/v1/admin/underwriting-cases', async (request, reply) => {
      await authorize(request, 'underwriting:review');
      const query = z.object({
        limit: z.coerce.number().int().min(1).max(100).default(50),
        status: z.enum(underwritingCaseStatuses).optional(),
      }).safeParse(request.query);
      if (!query.success) return reply.code(400).send({ error: 'Invalid underwriting queue query' });
      return { data: await service.list(query.data.limit, query.data.status) };
    });

    app.post('/api/v1/admin/underwriting-cases', async (request, reply) => {
      const actorId = await authorize(request, 'underwriting:review');
      const body = openUnderwritingCaseSchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send({ error: 'Invalid underwriting case', details: body.error.flatten() });
      const data = await service.open(body.data.applicationId, actorId, body.data.reason);
      return reply.code(201).send({ data });
    });

    app.get<{ Params: { caseId: string } }>('/api/v1/admin/underwriting-cases/:caseId', async (request, reply) => {
      await authorize(request, 'underwriting:review');
      const id = z.string().uuid().safeParse(request.params.caseId);
      if (!id.success) return reply.code(400).send({ error: 'Invalid underwriting case identifier' });
      return { data: await service.get(id.data) };
    });

    app.post<{ Params: { caseId: string } }>('/api/v1/admin/underwriting-cases/:caseId/transition', async (request, reply) => {
      const actorId = await authorize(request, 'underwriting:review');
      const id = z.string().uuid().safeParse(request.params.caseId);
      const body = transitionUnderwritingCaseSchema.safeParse(request.body);
      if (!id.success) return reply.code(400).send({ error: 'Invalid underwriting case identifier' });
      if (!body.success) return reply.code(400).send({ error: 'Invalid underwriting transition', details: body.error.flatten() });
      return { data: await service.transition(id.data, actorId, body.data.toStatus, body.data.reason) };
    });

    app.post<{ Params: { caseId: string } }>('/api/v1/admin/underwriting-cases/:caseId/recommendations', async (request, reply) => {
      const actorId = await authorize(request, 'underwriting:review');
      const id = z.string().uuid().safeParse(request.params.caseId);
      const body = underwritingRecommendationSchema.safeParse(request.body);
      if (!id.success) return reply.code(400).send({ error: 'Invalid underwriting case identifier' });
      if (!body.success) return reply.code(400).send({ error: 'Invalid underwriting recommendation', details: body.error.flatten() });
      return reply.code(201).send({ data: await service.recommend(id.data, actorId, body.data) });
    });
  };
}

export const manualUnderwritingRoutes = buildManualUnderwritingRoutes();
