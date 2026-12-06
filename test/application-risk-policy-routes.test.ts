import type { FastifyRequest } from 'fastify';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  buildApplicationRiskPolicyRoutes,
  type ApplicationRiskPolicyRouteService,
} from '../src/routes/application-risk-policies.js';

const definition = {
  policyCode: 'consumer-credit-v1',
  title: 'Consumer credit advisory scorecard',
  description: 'An advisory scorecard requiring verified evidence and independent human review.',
  modelType: 'weighted_scorecard',
  criteria: [
    { code: 'verified_income', label: 'Verified income evidence', source: 'verified_income', weightBps: 6000, required: true },
    { code: 'repayment_history', label: 'Verified repayment history', source: 'repayment_history', weightBps: 4000, required: false },
  ],
  riskBandThresholds: { lowMaxScore: 2500, moderateMaxScore: 5000, highMaxScore: 7500 },
  decisionMode: 'advisory_only',
};

function makeApp() {
  const service = {
    list: vi.fn(async (code?: string) => [{ code }]),
    create: vi.fn(async (input: unknown, actor: string) => ({ id: 1, input, actor, status: 'draft' })),
    publish: vi.fn(async (id: number, actor: string) => ({ id, actor, status: 'published' })),
  } as unknown as ApplicationRiskPolicyRouteService;
  const authorize = vi.fn(async (_request: FastifyRequest, permission: string) => {
    if (permission === 'denied') throw Object.assign(new Error('Insufficient permission'), { statusCode: 403 });
    return 'risk-policy-staff';
  });
  const app = Fastify({ logger: false });
  app.register(buildApplicationRiskPolicyRoutes({ service, authorize }));
  return { app, service, authorize };
}

describe('application risk policy routes', () => {
  it('requires risk policy write permission for listing and drafting', async () => {
    const { app, service, authorize } = makeApp();
    await app.ready();
    const list = await app.inject({ method: 'GET', url: '/api/v1/admin/risk-policies?policyCode=consumer-credit-v1' });
    const create = await app.inject({ method: 'POST', url: '/api/v1/admin/risk-policies', payload: definition });
    expect(list.statusCode).toBe(200);
    expect(create.statusCode).toBe(201);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'risk_policies:write');
    expect(service.create).toHaveBeenCalledWith(expect.objectContaining({ decisionMode: 'advisory_only' }), 'risk-policy-staff');
    await app.close();
  });

  it('requires the separate publication permission', async () => {
    const { app, service, authorize } = makeApp();
    await app.ready();
    const response = await app.inject({ method: 'POST', url: '/api/v1/admin/risk-policies/42/publish' });
    expect(response.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'risk_policies:publish');
    expect(service.publish).toHaveBeenCalledWith(42, 'risk-policy-staff');
    await app.close();
  });

  it('rejects malformed policy definitions before service execution', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/risk-policies',
      payload: { ...definition, decisionMode: 'automatic_approval' },
    });
    expect(response.statusCode).toBe(400);
    expect(service.create).not.toHaveBeenCalled();
    await app.close();
  });
});
