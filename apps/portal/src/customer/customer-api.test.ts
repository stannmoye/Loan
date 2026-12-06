import { describe, expect, it, vi } from "vitest";
import {
  createCustomerApiClient,
  CustomerApiError,
  type CustomerAccount,
} from "./customer-api";

const account: CustomerAccount = {
  customerId: "customer-sample-001",
  status: "active",
  createdAt: "2026-11-19T10:00:00.000Z",
  profile: {
    email: "customer@example.test",
    emailVerified: true,
    displayName: "Sample Customer",
    declaredResidenceCountryCode: "NG",
    preferredLocale: "en-NG",
  },
  consents: [],
};

function response(status: number, payload: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

describe("customer API client", () => {
  it("resolves a fresh bearer token for each request and disables browser credential/cache reuse", async () => {
    const fetchImpl = vi.fn(async () => response(200, { data: account }));
    const getAccessToken = vi.fn(async () => "signed-customer-access-token");
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test/",
      getAccessToken,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(api.getMe()).resolves.toEqual(account);
    expect(getAccessToken).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/customer/me",
      expect.objectContaining({
        method: "GET",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        headers: expect.objectContaining({
          Accept: "application/json",
          Authorization: "Bearer signed-customer-access-token",
        }),
      }),
    );
  });

  it("submits only the supported onboarding fields to the provider-backed route", async () => {
    const requests: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      requests.push({ input, init });
      return response(201, {
        data: { customerId: "customer-sample-001", created: true, onboardingStatus: "completed" },
      });
    };
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "signed-customer-access-token",
      fetchImpl,
    });
    const input = {
      displayName: "Sample Customer",
      declaredResidenceCountryCode: "NG",
      preferredLocale: "en-NG",
      privacyNoticeAccepted: true as const,
      termsOfServiceAccepted: true as const,
    };

    await expect(api.onboard(input)).resolves.toMatchObject({ created: true });
    const request = requests[0];
    expect(request?.input).toBe("https://api.example.test/api/v1/customer/onboarding");
    expect(request?.init?.method).toBe("POST");
    expect(request?.init?.body).toBe(JSON.stringify(input));
    expect((request?.init?.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("requests a fresh token from the provider adapter for every API call", async () => {
    const getAccessToken = vi.fn(async () => "short-lived-customer-token");
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken,
      fetchImpl: vi.fn(async () => response(200, { data: account })) as unknown as typeof fetch,
    });
    await api.getMe();
    await api.getMe();
    expect(getAccessToken).toHaveBeenCalledTimes(2);
  });

  it("does not expose identity-provider callback errors to callers", async () => {
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => { throw new Error("sensitive provider detail"); },
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    const error = await api.getMe().catch((value: unknown) => value);
    expect(error).toMatchObject({ statusCode: 503 });
    expect((error as Error).message).not.toContain("sensitive provider detail");
  });

  it("never sends a request without a current access token", async () => {
    const fetchImpl = vi.fn();
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => null,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(api.getMe()).rejects.toMatchObject({ statusCode: 401 });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("surfaces safe API status/message without echoing bearer credentials", async () => {
    const secretToken = "sensitive-access-token-value";
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => secretToken,
      fetchImpl: vi.fn(async () => response(401, { error: "Invalid or expired customer identity token" })) as unknown as typeof fetch,
    });

    const error = await api.getMe().catch((value: unknown) => value);
    expect(error).toBeInstanceOf(CustomerApiError);
    expect(error).toMatchObject({ statusCode: 401 });
    expect((error as Error).message).not.toContain(secretToken);
  });

  it("encodes session identifiers before building revoke/logout calls", async () => {
    const fetchImpl = vi.fn(async () => response(200, {
      data: { sessionId: "session/with/slash", revoked: true, currentSession: false },
    }));
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "signed-customer-access-token",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await api.revokeSession("session/with/slash");
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/customer/me/sessions/session%2Fwith%2Fslash/revoke",
      expect.any(Object),
    );
  });

  it("supports allow-listed profile updates, session listing and local logout", async () => {
    const requests: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const payloads: unknown[] = [
      { customerId: "customer-sample-001", profile: account.profile },
      [{ id: "session-001", createdAt: "2026-11-19T10:00:00.000Z", lastSeenAt: "2026-11-19T10:01:00.000Z", expiresAt: "2026-11-19T10:05:00.000Z", revokedAt: null, current: true }],
      { loggedOut: true },
    ];
    const fetchImpl: typeof fetch = async (input, init) => {
      requests.push({ input, init });
      return response(200, { data: payloads.shift() });
    };
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "fresh-customer-token",
      fetchImpl,
    });

    await api.updateProfile({ displayName: "Updated Sample", preferredLocale: "en" });
    await api.listSessions();
    await expect(api.logout()).resolves.toEqual({ loggedOut: true });

    expect(requests[0]?.init?.method).toBe("PATCH");
    expect(requests[0]?.init?.body).toBe(JSON.stringify({ displayName: "Updated Sample", preferredLocale: "en" }));
    expect(requests[1]?.init?.method).toBe("GET");
    expect(requests[1]?.input).toBe("https://api.example.test/api/v1/customer/me/sessions");
    expect(requests[2]?.init?.method).toBe("POST");
    expect(requests[2]?.input).toBe("https://api.example.test/api/v1/customer/auth/logout");
  });

  it("rejects unsafe API base URLs and invalid response envelopes", async () => {
    expect(() => createCustomerApiClient({
      baseUrl: "javascript:alert(1)",
      getAccessToken: async () => "token",
    })).toThrow(/HTTPS except for local loopback/i);
    expect(() => createCustomerApiClient({
      baseUrl: "http://api.example.test",
      getAccessToken: async () => "token",
    })).toThrow(/HTTPS except for local loopback/i);
    expect(() => createCustomerApiClient({
      baseUrl: "http://localhost:3000",
      getAccessToken: async () => "token",
    })).not.toThrow();

    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "token",
      fetchImpl: vi.fn(async () => response(200, { success: true })) as unknown as typeof fetch,
    });
    await expect(api.getMe()).rejects.toMatchObject({ statusCode: 502 });
  });

  it("reads the pinned application form, saves answers with PUT and lists owned document requests", async () => {
    const requests: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const form = {
      applicationId: "application/123",
      form: {
        code: "customer-loan-application",
        version: 2,
        title: "Loan application details",
        description: "Provide the information requested.",
        fields: [
          { code: "loan_purpose", label: "Loan purpose", type: "select", required: true, options: ["Education", "Business"] },
        ],
      },
      responseVersion: 1,
      submittedAt: "2026-12-06T10:00:00.000Z",
      answers: { loan_purpose: "Education" },
    };
    const documents = [{
      id: "document-request-1",
      document_code: "proof_of_address",
      title: "Proof of address",
      instructions: "Provide an accepted recent address document",
      required: true,
      status: "requested",
      due_at: null,
      created_at: "2026-12-06T10:00:00.000Z",
    }];
    const payloads: unknown[] = [
      form,
      { applicationId: "application/123", responseVersion: 2, saved: true },
      documents,
    ];
    const fetchImpl: typeof fetch = async (input, init) => {
      requests.push({ input, init });
      return response(200, { data: payloads.shift() });
    };
    const getAccessToken = vi.fn(async () => "fresh-customer-token");
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken,
      fetchImpl,
    });

    await expect(api.getApplicationForm("application/123")).resolves.toEqual(form);
    await expect(api.saveApplicationForm("application/123", { loan_purpose: "Education" })).resolves.toMatchObject({ responseVersion: 2 });
    await expect(api.listApplicationDocuments("application/123")).resolves.toEqual(documents);

    expect(requests.map((request) => request.input)).toEqual([
      "https://api.example.test/api/v1/customer/me/applications/application%2F123/form",
      "https://api.example.test/api/v1/customer/me/applications/application%2F123/form",
      "https://api.example.test/api/v1/customer/me/applications/application%2F123/documents",
    ]);
    expect(requests[0]?.init?.method).toBe("GET");
    expect(requests[1]?.init?.method).toBe("PUT");
    expect(requests[1]?.init?.body).toBe(JSON.stringify({ answers: { loan_purpose: "Education" } }));
    expect(requests[2]?.init?.method).toBe("GET");
    for (const request of requests) {
      expect(request.init?.credentials).toBe("omit");
      expect(request.init?.cache).toBe("no-store");
      expect(request.init?.redirect).toBe("error");
    }
    expect(getAccessToken).toHaveBeenCalledTimes(3);
  });

  it("loads application history and sends customer-scoped submit and withdraw actions", async () => {
    const requests: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const application = {
      id: "application-123",
      status: "submitted",
      requested_amount: "1250.00",
      currency_code: "NGN",
      requested_duration_days: 180,
      product_terms_snapshot: { productName: "Personal finance", versionNumber: 2 },
      submitted_at: "2026-11-20T09:00:00.000Z",
      created_at: "2026-11-20T08:00:00.000Z",
      updated_at: "2026-11-20T09:00:00.000Z",
    };
    const payloads: unknown[] = [
      [application],
      { ...application, timeline: [] },
      { id: application.id, status: "withdrawn" },
      [ { ...application, status: "withdrawn" } ],
    ];
    const fetchImpl: typeof fetch = async (input, init) => {
      requests.push({ input, init });
      return response(200, { data: payloads.shift() });
    };
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "short-lived-customer-token",
      fetchImpl,
    });

    await expect(api.listApplications()).resolves.toEqual([application]);
    await expect(api.getApplication(application.id)).resolves.toMatchObject({ id: application.id, timeline: [] });
    await expect(api.withdrawApplication(application.id)).resolves.toEqual({ id: application.id, status: "withdrawn" });
    await expect(api.listApplications()).resolves.toMatchObject([{ id: application.id, status: "withdrawn" }]);

    expect(requests.map((request) => request.input)).toEqual([
      "https://api.example.test/api/v1/customer/me/applications",
      "https://api.example.test/api/v1/customer/me/applications/application-123",
      "https://api.example.test/api/v1/customer/me/applications/application-123/withdraw",
      "https://api.example.test/api/v1/customer/me/applications",
    ]);
    expect(requests[2]?.init?.method).toBe("POST");
    expect(requests.every((request) => request.init?.credentials === "omit" && request.init?.cache === "no-store")).toBe(true);
  });

  it("URL-encodes application identifiers and never sends application actions without a token", async () => {
    const fetchImpl = vi.fn(async () => response(200, { data: { id: "app/unsafe", status: "submitted" } }));
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "customer-token",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await api.submitApplication("app/unsafe");
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/customer/me/applications/app%2Funsafe/submit",
      expect.any(Object),
    );

    const blockedFetch = vi.fn();
    const unauthenticated = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => null,
      fetchImpl: blockedFetch as unknown as typeof fetch,
    });
    await expect(unauthenticated.listApplications()).rejects.toMatchObject({ statusCode: 401 });
    expect(blockedFetch).not.toHaveBeenCalled();
  });



  it("uploads document bytes only to the same-origin Loan API and completes the server-side workflow", async () => {
    const requests: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      requests.push({ input, init });
      const url = String(input);
      if (url.endsWith('/upload-grant')) {
        return response(201, { data: {
          submissionId: 'submission-123',
          revisionNumber: 1,
          upload: {
            url: '/api/v1/customer/me/document-submissions/submission-123/content',
            method: 'PUT',
            headers: { 'Content-Type': 'application/pdf' },
            expiresAt: new Date(Date.now() + 600_000).toISOString(),
          },
        } });
      }
      if (init?.method === 'PUT') return { ok: true, status: 200 } as Response;
      return response(200, { data: {
        submissionId: 'submission-123', uploadStatus: 'uploaded', scanStatus: 'unavailable', requestStatus: 'uploaded_pending_scan',
      } });
    };
    const getAccessToken = vi.fn(async () => 'fresh-document-token');
    const api = createCustomerApiClient({
      baseUrl: 'https://api.example.test',
      getAccessToken,
      fetchImpl,
    });
    const file = new File(['%PDF-1.7\nvalid fixture'], 'proof.pdf', { type: 'application/pdf' });

    await expect(api.uploadApplicationDocument?.('application-123', 'request-123', file))
      .resolves.toMatchObject({ submissionId: 'submission-123', scanStatus: 'unavailable' });
    expect(requests).toHaveLength(3);
    expect(requests[0]?.input).toBe('https://api.example.test/api/v1/customer/me/applications/application-123/documents/request-123/upload-grant');
    expect(requests[1]?.input).toBe('https://api.example.test/api/v1/customer/me/document-submissions/submission-123/content');
    expect(requests[1]?.init?.method).toBe('PUT');
    expect(requests[1]?.init?.body).toBe(file);
    expect((requests[1]?.init?.headers as Record<string, string>).Authorization).toBe('Bearer fresh-document-token');
    expect(requests[2]?.input).toBe('https://api.example.test/api/v1/customer/me/applications/application-123/documents/request-123/submissions/submission-123/complete');
    expect(getAccessToken).toHaveBeenCalledTimes(3);
  });



  it("downloads accepted documents only from the same-origin authenticated Loan API", async () => {
    const requests: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const bytes = new Blob(["%PDF-1.7\naccepted document"], { type: "application/pdf" });
    const fetchImpl: typeof fetch = async (input, init) => {
      requests.push({ input, init });
      if (String(input).endsWith("/download")) {
        return response(200, { data: {
          url: "/api/v1/customer/me/document-submissions/submission-456/content",
          expiresAt: new Date(Date.now() + 300_000).toISOString(),
        } });
      }
      return { ok: true, status: 200, blob: async () => bytes } as Response;
    };
    const getAccessToken = vi.fn(async () => "fresh-download-token");
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken,
      fetchImpl,
    });
    await expect(api.downloadApplicationDocument?.("application-456", "request-456", "submission-456")).resolves.toBe(bytes);
    expect(requests).toHaveLength(2);
    expect(requests[1]?.input).toBe("https://api.example.test/api/v1/customer/me/document-submissions/submission-456/content");
    expect(requests[1]?.init?.headers).toMatchObject({ Authorization: "Bearer fresh-download-token" });
    expect(requests[1]?.init?.cache).toBe("no-store");
    expect(getAccessToken).toHaveBeenCalledTimes(2);
  });

});
