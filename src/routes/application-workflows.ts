import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { applicationIdSchema } from '../domain/customer-loan-application.js';
import { documentReviewSchema } from '../domain/application-document.js';
import { applicationDocumentRequestSchema, applicationWorkflowTransitionSchema } from '../domain/application-workflow.js';
import { requirePermission } from '../plugins/admin-auth.js';
import {
  getApplicationReview,
  listApplicationReviewQueue,
  requestApplicationDocuments,
  transitionApplication,
} from '../services/application-workflows.js';
import { createStaffDocumentDownloadGrant, rescanApplicationDocumentSubmission, reviewApplicationDocumentSubmission, getStaffDocumentContent } from '../services/application-documents.js';
import type { DocumentScanner, DocumentStorageProvider } from '../services/document-storage.js';

export type ApplicationWorkflowRouteService = {
  listQueue: typeof listApplicationReviewQueue;
  getReview: typeof getApplicationReview;
  transition: typeof transitionApplication;
  requestDocuments: typeof requestApplicationDocuments;
  reviewDocument: typeof reviewApplicationDocumentSubmission;
  downloadDocument: typeof createStaffDocumentDownloadGrant;
  rescanDocument: typeof rescanApplicationDocumentSubmission;
};

export type ApplicationWorkflowRouteOptions = {
  service?: ApplicationWorkflowRouteService;
  authorize?: typeof requirePermission;
  documentStorageProvider?: DocumentStorageProvider;
  documentScanner?: DocumentScanner;
};

export function buildApplicationWorkflowRoutes(options: ApplicationWorkflowRouteOptions = {}) {
  const service = options.service ?? {
    listQueue: listApplicationReviewQueue,
    getReview: getApplicationReview,
    transition: transitionApplication,
    requestDocuments: requestApplicationDocuments,
    reviewDocument: reviewApplicationDocumentSubmission,
    downloadDocument: createStaffDocumentDownloadGrant,
    rescanDocument: rescanApplicationDocumentSubmission,
  };
  const authorize = options.authorize ?? requirePermission;

  return async function applicationWorkflowRoutes(app: FastifyInstance) {
    app.get('/api/v1/admin/applications', async (request, reply) => {
      await authorize(request, 'applications:review');
      const parsed = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50) }).safeParse(request.query);
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid application queue query' });
      return { data: await service.listQueue(parsed.data.limit) };
    });

    app.get<{ Params: { applicationId: string } }>('/api/v1/admin/applications/:applicationId', async (request, reply) => {
      await authorize(request, 'applications:review');
      const parsed = applicationIdSchema.safeParse(request.params.applicationId);
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid application identifier' });
      return { data: await service.getReview(parsed.data) };
    });

    app.post<{ Params: { applicationId: string } }>('/api/v1/admin/applications/:applicationId/transition', async (request, reply) => {
      const actorId = await authorize(request, 'applications:review');
      const id = applicationIdSchema.safeParse(request.params.applicationId);
      const body = applicationWorkflowTransitionSchema.safeParse(request.body);
      if (!id.success) return reply.code(400).send({ error: 'Invalid application identifier' });
      if (!body.success) return reply.code(400).send({ error: 'Invalid workflow transition', details: body.error.flatten() });
      return { data: await service.transition(id.data, actorId, body.data.toStatus, body.data.reason) };
    });

    app.post<{ Params: { applicationId: string; requestId: string; submissionId: string } }>('/api/v1/admin/applications/:applicationId/document-requests/:requestId/submissions/:submissionId/rescan', async (request, reply) => {
      const actorId = await authorize(request, 'applications:review');
      const applicationId = applicationIdSchema.safeParse(request.params.applicationId);
      const requestId = z.string().uuid().safeParse(request.params.requestId);
      const submissionId = z.string().uuid().safeParse(request.params.submissionId);
      if (!applicationId.success || !requestId.success || !submissionId.success) return reply.code(400).send({ error: 'Invalid application or document identifier' });
      return { data: await service.rescanDocument(applicationId.data, requestId.data, submissionId.data, actorId, options.documentScanner, options.documentStorageProvider) };
    });

    app.get<{ Params: { applicationId: string; requestId: string; submissionId: string } }>('/api/v1/admin/applications/:applicationId/document-requests/:requestId/submissions/:submissionId/content', async (request, reply) => {
      const actorId = await authorize(request, 'applications:review');
      const applicationId = applicationIdSchema.safeParse(request.params.applicationId);
      const requestId = z.string().uuid().safeParse(request.params.requestId);
      const submissionId = z.string().uuid().safeParse(request.params.submissionId);
      if (!applicationId.success || !requestId.success || !submissionId.success) return reply.code(400).send({ error: 'Invalid application or document identifier' });
      const document = await getStaffDocumentContent(applicationId.data, requestId.data, submissionId.data, actorId, options.documentStorageProvider);
      reply.header('Cache-Control', 'no-store');
      reply.header('Pragma', 'no-cache');
      reply.header('X-Content-Type-Options', 'nosniff');
      reply.header('Content-Disposition', 'attachment; filename="' + document.fileName.replace(/["\\]/g, '_') + '"');
      return reply.type(document.contentType).send(document.bytes);
    });

    app.get<{ Params: { applicationId: string; requestId: string; submissionId: string } }>('/api/v1/admin/applications/:applicationId/document-requests/:requestId/submissions/:submissionId/download', async (request, reply) => {
      const actorId = await authorize(request, 'applications:review');
      const applicationId = applicationIdSchema.safeParse(request.params.applicationId);
      const requestId = z.string().uuid().safeParse(request.params.requestId);
      const submissionId = z.string().uuid().safeParse(request.params.submissionId);
      if (!applicationId.success || !requestId.success || !submissionId.success) return reply.code(400).send({ error: 'Invalid application or document identifier' });
      reply.header('Cache-Control', 'no-store');
      reply.header('Pragma', 'no-cache');
      return { data: await service.downloadDocument(applicationId.data, requestId.data, submissionId.data, actorId, options.documentStorageProvider) };
    });

    app.post<{ Params: { applicationId: string; requestId: string; submissionId: string } }>('/api/v1/admin/applications/:applicationId/document-requests/:requestId/submissions/:submissionId/review', async (request, reply) => {
      const actorId = await authorize(request, 'applications:review');
      const applicationId = applicationIdSchema.safeParse(request.params.applicationId);
      const requestId = z.string().uuid().safeParse(request.params.requestId);
      const submissionId = z.string().uuid().safeParse(request.params.submissionId);
      const body = documentReviewSchema.safeParse(request.body);
      if (!applicationId.success || !requestId.success || !submissionId.success) return reply.code(400).send({ error: 'Invalid application or document identifier' });
      if (!body.success) return reply.code(400).send({ error: 'Invalid document review decision', details: body.error.flatten() });
      return { data: await service.reviewDocument(applicationId.data, requestId.data, submissionId.data, actorId, body.data) };
    });

    app.post<{ Params: { applicationId: string } }>('/api/v1/admin/applications/:applicationId/document-requests', async (request, reply) => {
      const actorId = await authorize(request, 'applications:review');
      const id = applicationIdSchema.safeParse(request.params.applicationId);
      const body = applicationDocumentRequestSchema.safeParse(request.body);
      if (!id.success) return reply.code(400).send({ error: 'Invalid application identifier' });
      if (!body.success) return reply.code(400).send({ error: 'Invalid document request', details: body.error.flatten() });
      const result = await service.requestDocuments(id.data, actorId, body.data);
      return reply.code(201).send({ data: result });
    });
  };
}

export const applicationWorkflowRoutes = buildApplicationWorkflowRoutes();
