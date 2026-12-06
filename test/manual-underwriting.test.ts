import type { FastifyRequest } from 'fastify';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { validateUnderwritingCaseTransition } from '../src/domain/manual-underwriting.js';
import { buildManualUnderwritingRoutes, type ManualUnderwritingRouteService } from '../src/routes/manual-underwriting.js';

const applicationId = 'a48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
const caseId = 'b48d7f98-4da7-4550-a1a3-38c32ed5b4e6';

function makeApp() {
  const service = {
    list: vi.fn(async () => []),
    get: vi.fn(async (id: string) => ({ id, status: 'pending' })),
    open: vi.fn(async (id: string, actor: string, reason: string) => ({ applicationId: id, actor, reason })),
    transition: vi.fn(async (id: string, actor: string, toStatus: string, reason: string) => ({ id, actor, toStatus, reason })),
    recommend: vi.fn(async (id: string, actor: string, input: unknown) => ({ id, actor, input })),
  } as unknown as ManualUnderwritingRouteService;
  const authorize = vi.fn(async (_request: FastifyRequest, permission: string) => {
    if (permission !== 'underwriting:review') throw Object.assign(new Error('Insufficient permission'), { statusCode: 403 });
    return 'independent-reviewer';
  });
  const app = Fastify({ logger: false });
  app.register(buildManualUnderwritingRoutes({ service, authorize }));
  return { app, service, authorize };
}

describe('manual underwriting review controls', () => {
  it('allows only bounded case transitions and keeps closed cases terminal', () => {
    expect(validateUnderwritingCaseTransition('pending', 'in_review')).toBe(true);
    expect(validateUnderwritingCaseTransition('in_review', 'needs_information')).toBe(true);
    expect(validateUnderwritingCaseTransition('escalated', 'closed_no_recommendation')).toBe(true);
    expect(validateUnderwritingCaseTransition('closed_no_recommendation', 'in_review')).toBe(false);
  });

  it('requires the dedicated underwriting permission', async () => {
    const { app, authorize, service } = makeApp();
    await app.ready();
    const response = await app.inject({ method: 'GET', url: '/api/v1/admin/underwriting-cases' });
    expect(response.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'underwriting:review');
    expect(service.list).toHaveBeenCalledWith(50, undefined);
    await app.close();
  });

  it('validates case opening and nonbinding recommendation payloads', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const invalidOpen = await app.inject({ method: 'POST', url: '/api/v1/admin/underwriting-cases', payload: { applicationId: 'bad', reason: 'ok' } });
    expect(invalidOpen.statusCode).toBe(400);
    expect(service.open).not.toHaveBeenCalled();
    const validOpen = await app.inject({ method: 'POST', url: '/api/v1/admin/underwriting-cases', payload: { applicationId, reason: 'Independent review requested' } });
    expect(validOpen.statusCode).toBe(201);
    const invalidRecommendation = await app.inject({ method: 'POST', url: `/api/v1/admin/underwriting-cases/${caseId}/recommendations`, payload: { recommendation: 'approve', rationale: 'Approve this loan', evidenceSummary: 'Looks okay' } });
    expect(invalidRecommendation.statusCode).toBe(400);
    const validRecommendation = await app.inject({ method: 'POST', url: `/api/v1/admin/underwriting-cases/${caseId}/recommendations`, payload: { recommendation: 'further_human_review', rationale: 'Additional independent evidence review is required.', evidenceSummary: 'Synthetic evidence summary for API contract test.' } });
    expect(validRecommendation.statusCode).toBe(201);
    expect(service.recommend).toHaveBeenCalledWith(caseId, 'independent-reviewer', expect.objectContaining({ recommendation: 'further_human_review' }));
    await app.close();
  });
});
