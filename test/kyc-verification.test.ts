import type { FastifyRequest } from 'fastify';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { validateKycCaseTransition } from '../src/domain/kyc-verification.js';
import { buildKycVerificationRoutes, type KycVerificationRouteService } from '../src/routes/kyc-verification.js';

const applicationId = 'a48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
const caseId = 'b48d7f98-4da7-4550-a1a3-38c32ed5b4e6';

function makeApp() {
  const service = {
    list: vi.fn(async () => []),
    get: vi.fn(async (id: string) => ({ id, status: 'pending' })),
    open: vi.fn(async (id: string, actor: string, reason: string) => ({ applicationId: id, actor, reason })),
    transition: vi.fn(async (id: string, actor: string, toStatus: string, reason: string) => ({ id, actor, toStatus, reason })),
  } as unknown as KycVerificationRouteService;
  const authorize = vi.fn(async (_request: FastifyRequest, permission: string) => {
    if (permission !== 'verification:review') throw Object.assign(new Error('Insufficient permission'), { statusCode: 403 });
    return 'reviewer-1';
  });
  const app = Fastify({ logger: false });
  app.register(buildKycVerificationRoutes({ service, authorize }));
  return { app, service, authorize };
}

describe('KYC verification case controls', () => {
  it('allows only the explicit safe review transitions and makes closed cases terminal', () => {
    expect(validateKycCaseTransition('pending', 'in_review')).toBe(true);
    expect(validateKycCaseTransition('in_review', 'needs_customer')).toBe(true);
    expect(validateKycCaseTransition('escalated', 'closed_unverified')).toBe(true);
    expect(validateKycCaseTransition('closed_unverified', 'in_review')).toBe(false);
  });

  it('requires the dedicated verification permission for queue reads', async () => {
    const { app, authorize, service } = makeApp();
    await app.ready();
    const response = await app.inject({ method: 'GET', url: '/api/v1/admin/verification-cases' });
    expect(response.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'verification:review');
    expect(service.list).toHaveBeenCalledWith(50, undefined);
    await app.close();
  });

  it('validates case creation input before calling the service', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const invalid = await app.inject({ method: 'POST', url: '/api/v1/admin/verification-cases', payload: { applicationId: 'bad', reason: 'ok' } });
    expect(invalid.statusCode).toBe(400);
    expect(service.open).not.toHaveBeenCalled();
    const valid = await app.inject({ method: 'POST', url: '/api/v1/admin/verification-cases', payload: { applicationId, reason: 'Identity evidence requires review' } });
    expect(valid.statusCode).toBe(201);
    expect(service.open).toHaveBeenCalledWith(applicationId, 'reviewer-1', 'Identity evidence requires review');
    await app.close();
  });

  it('rejects malformed IDs and invalid transitions before calling the service', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const badId = await app.inject({ method: 'POST', url: '/api/v1/admin/verification-cases/not-a-uuid/transition', payload: { toStatus: 'in_review', reason: 'Start review' } });
    const badTransition = await app.inject({ method: 'POST', url: `/api/v1/admin/verification-cases/${caseId}/transition`, payload: { toStatus: 'verified', reason: 'Verified' } });
    expect(badId.statusCode).toBe(400);
    expect(badTransition.statusCode).toBe(400);
    expect(service.transition).not.toHaveBeenCalled();
    await app.close();
  });
});
