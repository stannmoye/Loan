export type VerificationType =
  | "identity" | "document_authenticity" | "income" | "employment" | "bank_account";

export type VerificationCaseStatus =
  | "open" | "provider_unavailable" | "requires_manual_review"
  | "manual_verified" | "manual_rejected" | "needs_more_information" | "closed";

export type VerificationProviderResult = {
  id: string;
  provider_code: string;
  provider_environment: "unconfigured" | "sandbox" | "production";
  provider_reference: string | null;
  outcome: "verified" | "not_verified" | "inconclusive" | "unavailable";
  result_code: string;
  result_summary: string;
  result_digest: string | null;
  received_at: string | null;
  created_at: string;
};

export type VerificationReview = {
  id: string;
  reviewer_id: string;
  decision: "verified" | "rejected" | "needs_more_information" | "escalated";
  reason: string;
  created_at: string;
};

export type VerificationCase = {
  id: string;
  application_id: string;
  customer_id: string;
  verification_type: VerificationType;
  status: VerificationCaseStatus;
  source: "manual" | "provider";
  document_submission_id: string | null;
  case_reason: string;
  created_by: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  decision_reason: string | null;
  created_at: string;
  updated_at: string;
  providerResults?: VerificationProviderResult[];
  reviews?: VerificationReview[];
};

export type CreateVerificationCaseInput = {
  verificationType: VerificationType;
  reason: string;
  documentSubmissionId?: string;
};

export type VerificationReviewInput = {
  decision: "verified" | "rejected" | "needs_more_information" | "escalated";
  reason: string;
};

export type RiskPolicyVersion = {
  id: number;
  policy_code: string;
  version_number: number;
  status: "draft" | "published" | "superseded";
  definition_json: unknown;
  definition_sha256: string;
  created_by: string;
  published_by: string | null;
  published_at: string | null;
  created_at: string;
};

export type RiskPolicyDefinition = {
  policyCode: string;
  title: string;
  description: string;
  modelType: "weighted_scorecard" | "manual_rubric";
  criteria: Array<{
    code: string;
    label: string;
    source: "identity_verification" | "document_authenticity" | "credit_bureau" |
      "verified_income" | "declared_income" | "affordability" | "fraud_signal" |
      "repayment_history" | "employment_verification";
    weightBps: number;
    required: boolean;
  }>;
  riskBandThresholds: { lowMaxScore: number; moderateMaxScore: number; highMaxScore: number };
  decisionMode: "advisory_only";
};

export type AdminOperationsApi = {
  listVerificationCases(filters?: { limit?: number; status?: VerificationCaseStatus; verificationType?: VerificationType }): Promise<VerificationCase[]>;
  getVerificationCase(caseId: string): Promise<VerificationCase>;
  createVerificationCase(applicationId: string, input: CreateVerificationCaseInput): Promise<{ id: string; applicationId: string; verificationType: VerificationType; status: VerificationCaseStatus }>;
  runVerificationProviderCheck(caseId: string): Promise<{ resultId: string; caseId: string; outcome: VerificationProviderResult["outcome"]; status: VerificationCaseStatus }>;
  reviewVerificationCase(caseId: string, input: VerificationReviewInput): Promise<{ reviewId: string; caseId: string; decision: VerificationReviewInput["decision"]; status: VerificationCaseStatus }>;
  listRiskPolicyVersions(policyCode?: string): Promise<RiskPolicyVersion[]>;
  createRiskPolicyDraft(input: RiskPolicyDefinition): Promise<{ id: number; policyCode: string; versionNumber: number; status: "draft"; definitionSha256: string }>;
  publishRiskPolicy(policyId: number): Promise<{ id: number; policyCode: string; versionNumber: number; status: "published"; publishedBy: string }>;
};

export class AdminOperationsApiError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = "AdminOperationsApiError";
  }
}

type ApiEnvelope<T> = { data: T };
type FetchLike = typeof fetch;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type AdminOperationsApiClientOptions = {
  baseUrl: string;
  getAccessToken: () => Promise<string | null>;
  fetchImpl?: FetchLike;
};

export function createAdminOperationsApiClient(options: AdminOperationsApiClientOptions): AdminOperationsApi {
  const parsedBase = new URL(options.baseUrl);
  const isLoopback = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(parsedBase.hostname);
  if (parsedBase.protocol !== "https:" && !(parsedBase.protocol === "http:" && isLoopback)) {
    throw new Error("Operations API base URL must use HTTPS except for local loopback development");
  }
  if (parsedBase.username || parsedBase.password || parsedBase.search || parsedBase.hash) {
    throw new Error("Operations API base URL must not contain credentials, query parameters or fragments");
  }
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const fetchImpl = options.fetchImpl ?? fetch;

  async function request<T>(path: string, method: "GET" | "POST", body?: unknown): Promise<T> {
    let token: string | null;
    try { token = await options.getAccessToken(); } catch {
      throw new AdminOperationsApiError("Administrator session could not be verified", 503);
    }
    if (!token || token.trim() !== token || /\s/.test(token)) {
      throw new AdminOperationsApiError("A signed-in administrator session is required", 401);
    }
    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: "Bearer " + token,
    };
    const init: RequestInit = {
      method, headers, credentials: "omit", cache: "no-store", redirect: "error",
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    let response: Response;
    try { response = await fetchImpl(baseUrl + path, init); } catch {
      throw new AdminOperationsApiError("Operations service could not be reached", 503);
    }
    let payload: unknown;
    try { payload = await response.json(); } catch { payload = null; }
    if (!response.ok) {
      const message = isRecord(payload) && typeof payload.error === "string"
        ? payload.error : "Operations service request failed";
      throw new AdminOperationsApiError(message, response.status);
    }
    if (!isRecord(payload) || !("data" in payload)) {
      throw new AdminOperationsApiError("Operations service returned an invalid response", 502);
    }
    return (payload as ApiEnvelope<T>).data;
  }

  return {
    listVerificationCases(filters = {}) {
      const params = new URLSearchParams();
      if (filters.limit !== undefined) params.set("limit", String(filters.limit));
      if (filters.status) params.set("status", filters.status);
      if (filters.verificationType) params.set("verificationType", filters.verificationType);
      const query = params.toString();
      return request<VerificationCase[]>("/api/v1/admin/verifications" + (query ? "?" + query : ""), "GET");
    },
    getVerificationCase(caseId) {
      return request<VerificationCase>("/api/v1/admin/verifications/" + encodeURIComponent(caseId), "GET");
    },
    createVerificationCase(applicationId, input) {
      return request<{ id: string; applicationId: string; verificationType: VerificationType; status: VerificationCaseStatus }>("/api/v1/admin/applications/" + encodeURIComponent(applicationId) + "/verifications", "POST", input);
    },
    runVerificationProviderCheck(caseId) {
      return request<{ resultId: string; caseId: string; outcome: VerificationProviderResult["outcome"]; status: VerificationCaseStatus }>("/api/v1/admin/verifications/" + encodeURIComponent(caseId) + "/provider-check", "POST");
    },
    reviewVerificationCase(caseId, input) {
      return request<{ reviewId: string; caseId: string; decision: VerificationReviewInput["decision"]; status: VerificationCaseStatus }>("/api/v1/admin/verifications/" + encodeURIComponent(caseId) + "/review", "POST", input);
    },
    listRiskPolicyVersions(policyCode) {
      const query = policyCode ? "?policyCode=" + encodeURIComponent(policyCode) : "";
      return request<RiskPolicyVersion[]>("/api/v1/admin/risk-policies" + query, "GET");
    },
    createRiskPolicyDraft(input) {
      return request<{ id: number; policyCode: string; versionNumber: number; status: "draft"; definitionSha256: string }>("/api/v1/admin/risk-policies", "POST", input);
    },
    publishRiskPolicy(policyId) {
      return request<{ id: number; policyCode: string; versionNumber: number; status: "published"; publishedBy: string }>("/api/v1/admin/risk-policies/" + encodeURIComponent(String(policyId)) + "/publish", "POST");
    },
  };
}
