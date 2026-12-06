import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { env } from './config/env.js';
import { registerAuthErrorHandler } from './plugins/admin-auth.js';
import { loanProductRoutes } from './routes/loan-products.js';
import { customerAccountRoutes } from './routes/customer-accounts.js';
import { applicationWorkflowRoutes } from './routes/application-workflows.js';
import { applicationFormAdminRoutes } from './routes/application-form-admin.js';
import { applicationWorkflowAdminRoutes } from './routes/application-workflow-admin.js';
import { applicationVerificationRoutes } from './routes/application-verifications.js';
import { applicationRiskPolicyRoutes } from './routes/application-risk-policies.js';
import { isDocumentStorageReady } from './services/document-storage.js';

const app = Fastify({ logger: true, trustProxy: false, bodyLimit: 1_048_576 });
await app.register(helmet);
await app.register(cors, { origin: env.CORS_ORIGIN, credentials: true });
await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
registerAuthErrorHandler(app);
app.get('/health', async () => ({ status: 'ok', service: 'loan-platform-api' }));
app.get('/ready', async (_request, reply) => {
  if (!await isDocumentStorageReady()) return reply.code(503).send({ status: 'not_ready', reason: 'private_document_storage_unavailable' });
  return { status: 'ready', service: 'loan-platform-api' };
});
await app.register(loanProductRoutes);
await app.register(customerAccountRoutes);
await app.register(applicationWorkflowRoutes);
await app.register(applicationFormAdminRoutes);
await app.register(applicationWorkflowAdminRoutes);
await app.register(applicationVerificationRoutes);
await app.register(applicationRiskPolicyRoutes);

try {
  await app.listen({ port: env.PORT, host: env.HOST });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
