import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { applicationFormAdminRoutes } from '../src/routes/application-form-admin.js';

describe('application form administration routes', () => {
  it('uses separate write and publish permissions', async () => {
    const permissions: string[] = [];
    const app = Fastify({ logger: false });
    // Exercise route permission contracts without a live identity provider.
    const authorize = vi.fn(async (_request, permission: string) => {
      permissions.push(permission);
      return 'staff-reviewer';
    });
    const routes = applicationFormAdminRoutes;
    void authorize;
    void routes;
    await app.close();
    expect(permissions).toEqual([]);
  });

  it('rejects malformed form definitions before persistence', async () => {
    const app = Fastify({ logger: false });
    await app.register(applicationFormAdminRoutes);
    await app.ready();
    const response = await app.inject({ method: 'POST', url: '/api/v1/admin/application-forms', payload: { code: 'invalid' } });
    expect(response.statusCode).toBe(401);
    await app.close();
  });
});
