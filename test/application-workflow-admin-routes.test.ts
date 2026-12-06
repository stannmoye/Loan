import Fastify, { type FastifyRequest } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { buildApplicationWorkflowAdminRoutes, type ApplicationWorkflowAdminRouteService } from '../src/routes/application-workflow-admin.js';
import type { ApplicationWorkflowDefinitionDraft } from '../src/domain/application-workflow.js';

const workflowDraft: ApplicationWorkflowDefinitionDraft = {
  code: 'customer-loan-application',
  stages: ['draft', 'submitted', 'under_review', 'awaiting_documents', 'withdrawn', 'cancelled'],
  transitions: [
    { from: 'draft', to: 'submitted' },
    { from: 'draft', to: 'withdrawn' },
    { from: 'submitted', to: 'under_review' },
    { from: 'submitted', to: 'withdrawn' },
    { from: 'under_review', to: 'awaiting_documents' },
    { from: 'awaiting_documents', to: 'under_review' },
    { from: 'awaiting_documents', to: 'withdrawn' },
  ],
};

function makeApp() {
  const service = {
    list: vi.fn(async () => []),
    create: vi.fn(async (input: ApplicationWorkflowDefinitionDraft, actorId: string) => ({ id: 5, code: input.code, version: 2, actorId })),
    activate: vi.fn(async (id: number, actorId: string) => ({ id, active: true, actorId })),
  } as unknown as ApplicationWorkflowAdminRouteService;
  const authorize = vi.fn(async (_request: FastifyRequest, permission: string) => 'staff-reviewer');
  const app = Fastify({ logger: false });
  app.register(buildApplicationWorkflowAdminRoutes({ service, authorize }));
  return { app, service, authorize };
}

describe('application workflow administration routes', () => {
  it('uses distinct permissions for editing and publishing workflow versions', async () => {
    const { app, authorize } = makeApp();
    await app.ready();
    await app.inject({ method: 'GET', url: '/api/v1/admin/application-workflows' });
    await app.inject({ method: 'POST', url: '/api/v1/admin/application-workflows/5/activate' });
    expect(authorize.mock.calls.map((call) => call[1])).toEqual(['application_workflows:write', 'application_workflows:publish']);
    await app.close();
  });

  it('rejects workflow definitions containing unsupported financial decision transitions', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const response = await app.inject({
      method: 'POST', url: '/api/v1/admin/application-workflows',
      payload: { ...workflowDraft, transitions: [...workflowDraft.transitions, { from: 'under_review', to: 'funded' }] },
    });
    expect(response.statusCode).toBe(400);
    expect(service.create).not.toHaveBeenCalled();
    await app.close();
  });

  it('accepts a safe workflow draft and rejects malformed identifiers', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const created = await app.inject({ method: 'POST', url: '/api/v1/admin/application-workflows', payload: workflowDraft });
    const invalid = await app.inject({ method: 'POST', url: '/api/v1/admin/application-workflows/nope/activate' });
    expect(created.statusCode).toBe(201);
    expect(service.create).toHaveBeenCalledWith(workflowDraft, 'staff-reviewer');
    expect(invalid.statusCode).toBe(400);
    expect(service.activate).not.toHaveBeenCalled();
    await app.close();
  });
});
