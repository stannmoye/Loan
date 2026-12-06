import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { riskPolicyDefinitionSchema, riskPolicyIdSchema } from '../domain/application-risk-policy.js';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  createApplicationRiskPolicyDraft,
  listApplicationRiskPolicyVersions,
  publishApplicationRiskPolicy,
} from '../services/application-risk-policies.js';

export type ApplicationRiskPolicyRouteService = {
  list: typeof listApplicationRiskPolicyVersions;
  create: typeof createApplicationRiskPolicyDraft;
  publish: typeof publishApplicationRiskPolicy;
};

export type ApplicationRiskPolicyRouteOptions = {
  service?: ApplicationRiskPolicyRouteService;
  authorize?: typeof requirePermission;
};

export function buildApplicationRiskPolicyRoutes(options: ApplicationRiskPolicyRouteOptions = {}) {
  const service = options.service ?? {
    list: listApplicationRiskPolicyVersions,
    create: createApplicationRiskPolicyDraft,
    publish: publishApplicationRiskPolicy,
  };
  const authorize = options.authorize ?? requirePermission;

  return async function applicationRiskPolicyRoutes(app: FastifyInstance) {
    app.get('/api/v1/admin/risk-policies', async (request, reply) => {
      await authorize(request, 'risk_policies:write');
      const parsed = z.object({ policyCode: z.string().regex(/^[a-z][a-z0-9_-]{1,79}$/).optional() }).strict().safeParse(request.query);
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid risk policy query' });
      return { data: await service.list(parsed.data.policyCode) };
    });

    app.post('/api/v1/admin/risk-policies', async (request, reply) => {
      const actorId = await authorize(request, 'risk_policies:write');
      const parsed = riskPolicyDefinitionSchema.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid advisory risk policy definition', details: parsed.error.flatten() });
      return reply.code(201).send({ data: await service.create(parsed.data, actorId) });
    });

    app.post<{ Params: { policyId: string } }>('/api/v1/admin/risk-policies/:policyId/publish', async (request, reply) => {
      const actorId = await authorize(request, 'risk_policies:publish');
      const parsed = riskPolicyIdSchema.safeParse(request.params.policyId);
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid risk policy identifier' });
      return { data: await service.publish(parsed.data, actorId) };
    });
  };
}

export const applicationRiskPolicyRoutes = buildApplicationRiskPolicyRoutes();
