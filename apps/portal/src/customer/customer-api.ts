export type CustomerProfile = {
  email: string;
  emailVerified: true;
  displayName: string;
  declaredResidenceCountryCode: string;
  preferredLocale: string;
};

export type CustomerConsentRecord = {
  type: "privacy_notice" | "terms_of_service";
  documentVersion: string;
  acceptedAt: string;
};

export type CustomerAccount = {
  customerId: string;
  status: "active" | "suspended" | "closed";
  createdAt: string;
  profile: CustomerProfile;
  consents: CustomerConsentRecord[];
};

export type CustomerSession = {
  id: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revokedAt: string | null;
  current: boolean;
};

export type CustomerOnboardingInput = {
  displayName: string;
  declaredResidenceCountryCode: string;
  preferredLocale?: string;
  privacyNoticeAccepted: true;
  termsOfServiceAccepted: true;
};

export type CustomerProfilePatch = Partial<
  Pick<CustomerProfile, "displayName" | "declaredResidenceCountryCode" | "preferredLocale">
>;


export type CustomerApplicationStatus =
  | "draft" | "submitted" | "under_review" | "awaiting_documents"
  | "approved_conditionally" | "declined" | "withdrawn" | "cancelled"
  | "funding_pending" | "funded";

export type CustomerApplicationProductSnapshot = {
  productId: number;
  productCode: string;
  productName: string;
  productVersionId: number;
  versionNumber: number;
  currencyCode: string;
  minimumAmount: string;
  maximumAmount: string;
  minimumDurationDays: number;
  maximumDurationDays: number;
  interestModel: string;
  annualInterestRateBps: number;
  repaymentFrequency: string;
  requiresCollateral: boolean;
  requiresGuarantor: boolean;
  riskReviewRequired: boolean;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
};

export type CustomerApplicationEvent = {
  event_type: string;
  from_status: CustomerApplicationStatus | null;
  to_status: CustomerApplicationStatus | null;
  created_at: string;
};

export type CustomerApplication = {
  id: string;
  status: CustomerApplicationStatus;
  requested_amount: string;
  currency_code: string;
  requested_duration_days: number;
  product_terms_snapshot: CustomerApplicationProductSnapshot;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
  timeline?: CustomerApplicationEvent[];
};

export type CustomerApplicationFormField =
  | { code: string; label: string; required: boolean; type: "text" | "textarea"; maxLength: number }
  | { code: string; label: string; required: boolean; type: "select"; options: string[] }
  | { code: string; label: string; required: boolean; type: "boolean" };

export type CustomerApplicationForm = {
  applicationId: string;
  form: {
    code: string;
    version: number;
    title: string;
    description: string;
    fields: CustomerApplicationFormField[];
  };
  responseVersion: number | null;
  submittedAt: string | null;
  answers: Record<string, unknown> | null;
};

export type CustomerDocumentRequest = {
  id: string;
  document_code: string;
  title: string;
  instructions: string;
  required: boolean;
  status: "requested" | "uploaded_pending_scan" | "uploaded" | "accepted" | "rejected" | "waived";
  due_at: string | null;
  created_at: string;
  latest_submission_id?: string | null;
  latest_revision_number?: number | null;
  latest_upload_status?: "pending_upload" | "uploaded" | "expired" | null;
  latest_scan_status?: "pending" | "clean" | "infected" | "unavailable" | null;
  latest_review_status?: "pending" | "accepted" | "rejected" | null;
  latest_uploaded_at?: string | null;
};

export type CustomerApplicationApi = {
  listApplications(): Promise<CustomerApplication[]>;
  getApplication(applicationId: string): Promise<CustomerApplication>;
  getApplicationForm(applicationId: string): Promise<CustomerApplicationForm>;
  saveApplicationForm(applicationId: string, answers: Record<string, unknown>): Promise<{ applicationId: string; responseVersion: number; saved: true }>;
  listApplicationDocuments(applicationId: string): Promise<CustomerDocumentRequest[]>;
  submitApplication(applicationId: string): Promise<{ id: string; status: CustomerApplicationStatus }>;
  withdrawApplication(applicationId: string): Promise<{ id: string; status: CustomerApplicationStatus }>;
  uploadApplicationDocument?(applicationId: string, requestId: string, file: File): Promise<{ submissionId: string; uploadStatus: string; scanStatus: string; requestStatus: string }>;
  downloadApplicationDocument?(applicationId: string, requestId: string, submissionId: string): Promise<Blob>;
};

export class CustomerApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "CustomerApiError";
  }
}

type ApiEnvelope<T> = { data: T };

export type CustomerApiClientOptions = {
  /** API origin/base path, for example https://api.example.com */
  baseUrl: string;
  /** Resolve a current access token from the configured identity SDK on each request. */
  getAccessToken: () => Promise<string | null>;
  /** Injectable fetch implementation for tests and controlled runtimes. */
  fetchImpl?: typeof fetch;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createCustomerApiClient(options: CustomerApiClientOptions) {
  const parsedBase = new URL(options.baseUrl);
  const isLoopback = parsedBase.hostname === "localhost" ||
    parsedBase.hostname === "127.0.0.1" ||
    parsedBase.hostname === "[::1]" ||
    parsedBase.hostname === "::1";
  if (parsedBase.protocol !== "https:" && !(parsedBase.protocol === "http:" && isLoopback)) {
    throw new Error("Customer API base URL must use HTTPS except for local loopback development");
  }
  if (parsedBase.username || parsedBase.password || parsedBase.search || parsedBase.hash) {
    throw new Error("Customer API base URL must not contain credentials, query parameters or fragments");
  }
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const fetchImpl = options.fetchImpl ?? fetch;

  async function authenticatedToken(): Promise<string> {
    let token: string | null;
    try { token = await options.getAccessToken(); } catch {
      throw new CustomerApiError("Customer session could not be verified", 503);
    }
    if (!token || token.trim() !== token || /\s/.test(token)) {
      throw new CustomerApiError("A signed-in customer session is required", 401);
    }
    return token;
  }

  async function sameOriginUrl(value: string): Promise<string> {
    let target: URL;
    try { target = new URL(value, baseUrl + "/"); } catch {
      throw new CustomerApiError("Customer service returned an invalid document URL", 502);
    }
    if (target.origin !== parsedBase.origin || target.username || target.password || target.hash) {
      throw new CustomerApiError("Customer service returned an unsafe document URL", 502);
    }
    return target.toString();
  }

  async function request<T>(
    path: string,
    method: "GET" | "POST" | "PATCH" | "PUT",
    body?: unknown,
  ): Promise<T> {
    let token: string | null;
    try {
      token = await options.getAccessToken();
    } catch {
      throw new CustomerApiError("Customer session could not be verified", 503);
    }
    if (!token || token.trim() !== token || /\s/.test(token)) {
      throw new CustomerApiError("A signed-in customer session is required", 401);
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: "Bearer " + token,
    };
    const init: RequestInit = {
      method,
      headers,
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }

    let response: Response;
    try {
      response = await fetchImpl(baseUrl + path, init);
    } catch {
      throw new CustomerApiError("Customer service could not be reached", 503);
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const message = isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Customer service request failed";
      throw new CustomerApiError(message, response.status);
    }

    if (!isRecord(payload) || !("data" in payload)) {
      throw new CustomerApiError("Customer service returned an invalid response", 502);
    }
    return (payload as ApiEnvelope<T>).data;
  }

  return {
    onboard(input: CustomerOnboardingInput) {
      return request<{ customerId: string; created: boolean; onboardingStatus: "completed" }>(
        "/api/v1/customer/onboarding", "POST", input,
      );
    },
    getMe() {
      return request<CustomerAccount>("/api/v1/customer/me", "GET");
    },
    updateProfile(input: CustomerProfilePatch) {
      return request<{ customerId: string; profile: CustomerProfile }>(
        "/api/v1/customer/me/profile", "PATCH", input,
      );
    },
    listSessions() {
      return request<CustomerSession[]>("/api/v1/customer/me/sessions", "GET");
    },
    revokeSession(sessionId: string) {
      return request<{ sessionId: string; revoked: boolean; currentSession: boolean }>(
        "/api/v1/customer/me/sessions/" + encodeURIComponent(sessionId) + "/revoke", "POST",
      );
    },
    listApplications() {
      return request<CustomerApplication[]>("/api/v1/customer/me/applications", "GET");
    },
    getApplication(applicationId: string) {
      return request<CustomerApplication>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId), "GET",
      );
    },
    getApplicationForm(applicationId: string) {
      return request<CustomerApplicationForm>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId) + "/form", "GET",
      );
    },
    saveApplicationForm(applicationId: string, answers: Record<string, unknown>) {
      return request<{ applicationId: string; responseVersion: number; saved: true }>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId) + "/form", "PUT", { answers },
      );
    },
    listApplicationDocuments(applicationId: string) {
      return request<CustomerDocumentRequest[]>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId) + "/documents", "GET",
      );
    },
    async uploadApplicationDocument(applicationId: string, requestId: string, file: File) {
      if (!(file instanceof Blob) || file.size < 1 || file.size > 10 * 1024 * 1024) {
        throw new CustomerApiError("Choose a document between 1 byte and 10 MB", 413);
      }
      if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
        throw new CustomerApiError("Only PDF, JPEG and PNG documents are supported", 415);
      }
      const grant = await request<{
        submissionId: string;
        revisionNumber: number;
        upload: { url: string; method: "PUT"; headers: Record<string, string>; expiresAt: string };
      }>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId) +
          "/documents/" + encodeURIComponent(requestId) + "/upload-grant",
        "POST",
        { fileName: file.name, contentType: file.type, sizeBytes: file.size },
      );
      const token = await authenticatedToken();
      const uploadUrl = await sameOriginUrl(grant.upload.url);
      let uploadResponse: Response;
      try {
        uploadResponse = await fetchImpl(uploadUrl, {
          method: "PUT",
          headers: { Authorization: "Bearer " + token, "Content-Type": file.type },
          body: file,
          credentials: "omit",
          cache: "no-store",
          redirect: "error",
        });
      } catch {
        throw new CustomerApiError("Document upload could not reach the Loan server", 503);
      }
      if (!uploadResponse.ok) {
        throw new CustomerApiError("The Loan server could not store this document", uploadResponse.status);
      }
      return request<{ submissionId: string; uploadStatus: string; scanStatus: string; requestStatus: string }>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId) +
          "/documents/" + encodeURIComponent(requestId) + "/submissions/" +
          encodeURIComponent(grant.submissionId) + "/complete",
        "POST",
      );
    },
    async downloadApplicationDocument(applicationId: string, requestId: string, submissionId: string) {
      const grant = await request<{ url: string; expiresAt: string }>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId) +
          "/documents/" + encodeURIComponent(requestId) + "/submissions/" +
          encodeURIComponent(submissionId) + "/download",
        "GET",
      );
      const token = await authenticatedToken();
      const downloadUrl = await sameOriginUrl(grant.url);
      let response: Response;
      try {
        response = await fetchImpl(downloadUrl, {
          method: "GET",
          headers: { Authorization: "Bearer " + token, Accept: "application/pdf,image/jpeg,image/png" },
          credentials: "omit",
          cache: "no-store",
          redirect: "error",
        });
      } catch {
        throw new CustomerApiError("Document download could not reach the Loan server", 503);
      }
      if (!response.ok) throw new CustomerApiError("The Loan server could not retrieve this document", response.status);
      return response.blob();
    },
    submitApplication(applicationId: string) {
      return request<{ id: string; status: CustomerApplicationStatus }>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId) + "/submit", "POST",
      );
    },
    withdrawApplication(applicationId: string) {
      return request<{ id: string; status: CustomerApplicationStatus }>(
        "/api/v1/customer/me/applications/" + encodeURIComponent(applicationId) + "/withdraw", "POST",
      );
    },
    logout() {
      return request<{ loggedOut: boolean }>("/api/v1/customer/auth/logout", "POST");
    },
  };
}
