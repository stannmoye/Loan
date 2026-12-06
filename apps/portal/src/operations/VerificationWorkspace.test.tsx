import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VerificationWorkspace } from "./VerificationWorkspace";
import type { AdminOperationsApi, VerificationCase } from "./verification-api";

const sampleCase: VerificationCase = {
  id: "b48d7f98-4da7-4550-a1a3-38c32ed5b4e6",
  application_id: "a48d7f98-4da7-4550-a1a3-38c32ed5b4e6",
  customer_id: "c48d7f98-4da7-4550-a1a3-38c32ed5b4e6",
  verification_type: "identity",
  status: "open",
  source: "manual",
  document_submission_id: null,
  case_reason: "Verify the applicant identity evidence against the submitted application.",
  created_by: "staff-maker",
  reviewed_by: null,
  reviewed_at: null,
  decision_reason: null,
  created_at: "2026-12-06T05:00:00.000Z",
  updated_at: "2026-12-06T05:00:00.000Z",
  providerResults: [],
  reviews: [],
};

function makeApi() {
  return {
    listVerificationCases: vi.fn(async () => [sampleCase]),
    getVerificationCase: vi.fn(async () => sampleCase),
    createVerificationCase: vi.fn(async () => ({ id: sampleCase.id, applicationId: sampleCase.application_id, verificationType: "identity" as const, status: "open" as const })),
    runVerificationProviderCheck: vi.fn(async () => ({ resultId: "result-1", caseId: sampleCase.id, outcome: "unavailable" as const, status: "provider_unavailable" as const })),
    reviewVerificationCase: vi.fn(async () => ({ reviewId: "review-1", caseId: sampleCase.id, decision: "needs_more_information" as const, status: "needs_more_information" as const })),
    listRiskPolicyVersions: vi.fn(async () => []),
    createRiskPolicyDraft: vi.fn(async () => ({ id: 1, policyCode: "advisory", versionNumber: 1, status: "draft" as const, definitionSha256: "a".repeat(64) })),
    publishRiskPolicy: vi.fn(async () => ({ id: 1, policyCode: "advisory", versionNumber: 1, status: "published" as const, publishedBy: "checker" })),
  } as unknown as AdminOperationsApi;
}

describe("VerificationWorkspace", () => {
  it("loads only server-backed cases and invokes the provider-check endpoint", async () => {
    const api = makeApi();
    const onNotice = vi.fn();
    render(<VerificationWorkspace api={api} onBack={vi.fn()} onNotice={onNotice} />);
    expect(await screen.findByText(sampleCase.application_id)).toBeInTheDocument();
    expect(screen.getByText(/No provider result has been recorded/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Run provider check/i }));
    await waitFor(() => expect(api.runVerificationProviderCheck).toHaveBeenCalledWith(sampleCase.id));
    await waitFor(() => expect(onNotice).toHaveBeenCalledWith(expect.stringMatching(/No verification provider is configured/i)));
  });

  it("records a human review with a reason and clearly separates it from loan approval", async () => {
    const api = makeApi();
    const onNotice = vi.fn();
    render(<VerificationWorkspace api={api} onBack={vi.fn()} onNotice={onNotice} />);
    await screen.findByText(sampleCase.application_id);
    fireEvent.change(screen.getByLabelText("Human review outcome"), { target: { value: "needs_more_information" } });
    fireEvent.change(screen.getByLabelText("Review reason"), { target: { value: "Please provide a current identity document before this review can be completed." } });
    fireEvent.click(screen.getByRole("button", { name: /Record human review/i }));
    await waitFor(() => expect(api.reviewVerificationCase).toHaveBeenCalledWith(sampleCase.id, {
      decision: "needs_more_information",
      reason: "Please provide a current identity document before this review can be completed.",
    }));
    expect(screen.getByText(/positive verification is not a loan approval/i)).toBeInTheDocument();
  });

  it("opens the advisory policy workspace without using fabricated policy versions", async () => {
    const api = makeApi();
    render(<VerificationWorkspace api={api} onBack={vi.fn()} onNotice={vi.fn()} />);
    fireEvent.click(screen.getByRole("tab", { name: /Risk policy versions/i }));
    expect(await screen.findByText("No policy versions")).toBeInTheDocument();
    expect(api.listRiskPolicyVersions).toHaveBeenCalled();
  });
});
