import { describe, expect, it, vi } from "vitest";
import {
  AdminOperationsApiError,
  createAdminOperationsApiClient,
} from "./verification-api";

function response(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(status >= 400 ? { error: "Not authorized" } : { data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("admin verification API client", () => {
  it("uses a fresh administrator token and omits browser credentials", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response([]));
    const getAccessToken = vi.fn(async () => "signed-admin-token");
    const api = createAdminOperationsApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken,
      fetchImpl: fetchImpl as typeof fetch,
    });
    await api.listVerificationCases({ limit: 25, status: "open" });
    expect(getAccessToken).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/admin/verifications?limit=25&status=open",
      expect.objectContaining({
        method: "GET",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        headers: expect.objectContaining({ Authorization: "Bearer signed-admin-token" }),
      }),
    );
  });

  it("posts provider checks and human reviews to separate API routes", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ caseId: "case-1" }));
    const api = createAdminOperationsApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "signed-admin-token",
      fetchImpl: fetchImpl as typeof fetch,
    });
    await api.runVerificationProviderCheck("case-1");
    await api.reviewVerificationCase("case-1", {
      decision: "needs_more_information",
      reason: "Please provide current evidence for the declared identity details.",
    });
    expect(fetchImpl.mock.calls[0]?.[0]).toBe("https://api.example.test/api/v1/admin/verifications/case-1/provider-check");
    expect(fetchImpl.mock.calls[1]?.[0]).toBe("https://api.example.test/api/v1/admin/verifications/case-1/review");
    expect(fetchImpl.mock.calls[1]?.[1]).toMatchObject({ method: "POST", credentials: "omit" });
  });

  it("rejects insecure non-loopback API origins and missing administrator sessions", async () => {
    expect(() => createAdminOperationsApiClient({
      baseUrl: "http://api.example.test",
      getAccessToken: async () => "token",
    })).toThrow(/HTTPS/);
    const api = createAdminOperationsApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => null,
      fetchImpl: vi.fn() as typeof fetch,
    });
    await expect(api.listVerificationCases()).rejects.toMatchObject({ statusCode: 401 });
  });

  it("surfaces permission failures without retrying or hiding the server status", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response(null, 403));
    const api = createAdminOperationsApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "signed-admin-token",
      fetchImpl: fetchImpl as typeof fetch,
    });
    await expect(api.listRiskPolicyVersions()).rejects.toBeInstanceOf(AdminOperationsApiError);
    await expect(api.listRiskPolicyVersions()).rejects.toMatchObject({ statusCode: 403 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
