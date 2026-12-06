import Fastify, { type FastifyRequest } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { buildApplicationFormAdminRoutes, type ApplicationFormAdminRouteService } from '../src/routes/application-form-admin.js';
import type { ApplicationFormDraftInput } from '../src/domain/application-form.js';

const formDraft = {
  code: 'customer-loan-application',
  title: 'Loan application details',
  description: 'Provide details for this application.',
  fields: [{ code: 'loan_purpose', label: 'Loan purpose', type: 'select', required: true, options: ['Education', 'Business'] }],
};

function makeApp() {
  const service = {
    list: vi.fn(async () => []),
    create: vi.fn(async (input: ApplicationFormDraftInput, actorId: string) => ({ id: 9, code: input.code, version: 2, actorId })),
    activate: vi.fn(async (id: number, actorId: string) => ({ id, active: true, actorId })),
  } as unknown as ApplicationFormAdminRouteService;
  const authorize = vi.fn(async (_request: FastifyRequest, permission: string) => 'staff-reviewer');
  const app = Fastify({ logger: false });
  app.register(buildApplicationFormAdminRoutes({ service, authorize }));
  return { app, service, authorize };
}

describe('application form administration routes', () => {
  it('separates form editing from publishing permissions', async () => {
    const { app, authorize } = makeApp();
    await app.ready();
    await app.inject({ method: 'GET', url: '/api/v1/admin/application-forms' });
    await app.inject({ method: 'POST', url: '/api/v1/admin/application-forms/9/activate' });
    expect(authorize.mock.calls.map((call) => call[1])).toEqual(['application_forms:write', 'application_forms:publish']);
    await app.close();
  });

  it('validates form drafts before calling the service', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const invalid = await app.inject({ method: 'POST', url: '/api/v1/admin/application-forms', payload: { code: 'invalid' } });
    const valid = await app.inject({ method: 'POST', url: '/api/v1/admin/application-forms', payload: formDraft });
    expect(invalid.statusCode).toBe(400);
    expect(valid.statusCode).toBe(201);
    expect(service.create).toHaveBeenCalledWith(formDraft, 'staff-reviewer');
    await app.close();
  });

  it('rejects malformed form identifiers before activation', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const response = await app.inject({ method: 'POST', url: '/api/v1/admin/application-forms/not-a-number/activate' });
    expect(response.statusCode).toBe(400);
    expect(service.activate).not.toHaveBeenCalled();
    await app.close();
  });
});
