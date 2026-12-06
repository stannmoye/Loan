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

  it("uploads a customer document as binary with a fresh bearer token and no cookies", async () => {
    const requests: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      requests.push({ input, init });
      return response(201, { data: { id: "upload-1", documentRequestId: "request-1", status: "quarantined",
        filename: "proof.pdf", contentType: "application/pdf", sizeBytes: 22, sha256: "a".repeat(64) } });
    };
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "fresh-upload-token",
      fetchImpl,
    });
    const file = new File(["%PDF-1.7 test document"], "proof.pdf", { type: "application/pdf" });
    await expect(api.uploadDocument?.("application-1", "request-1", file)).resolves.toMatchObject({
      status: "quarantined", filename: "proof.pdf",
    });
    expect(requests[0]?.input).toBe("https://api.example.test/api/v1/customer/me/applications/application-1/documents/request-1");
    expect(requests[0]?.init).toMatchObject({
      method: "POST", body: file, credentials: "omit", cache: "no-store", redirect: "error",
      headers: expect.objectContaining({
        Authorization: "Bearer fresh-upload-token",
        "Content-Type": "application/octet-stream",
        "X-Document-Filename": "proof.pdf",
        "X-Document-Content-Type": "application/pdf",
      }),
    });
  });

  it("returns requested evidence requirements in customer application details", async () => {
    const application = {
      id: "application-123",
      status: "awaiting_documents" as const,
      requested_amount: "1250.00",
      currency_code: "NGN",
      requested_duration_days: 180,
      product_terms_snapshot: { productName: "Personal finance", versionNumber: 2 },
      submitted_at: "2026-11-20T09:00:00.000Z",
      created_at: "2026-11-20T08:00:00.000Z",
      updated_at: "2026-11-20T09:00:00.000Z",
      timeline: [],
      documents: [{
        id: "document-request-1",
        document_type: "proof_of_address",
        title: "Recent proof of address",
        instructions: "Upload a recent utility bill.",
        status: "requested" as const,
        requested_at: "2026-11-20T09:00:00.000Z",
        reviewed_at: null,
        review_reason: null,
      }],
    };
    const api = createCustomerApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "short-lived-customer-token",
      fetchImpl: vi.fn(async () => response(200, { data: application })) as unknown as typeof fetch,
    });
    await expect(api.getApplication(application.id)).resolves.toMatchObject({
      status: "awaiting_documents",
      documents: [{ document_type: "proof_of_address", status: "requested" }],
    });
  });


});