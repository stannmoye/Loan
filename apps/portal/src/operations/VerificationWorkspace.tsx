import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle, ArrowLeft, CheckCircle2, ClipboardCheck, FileSearch,
  Fingerprint, LoaderCircle, Lock, RefreshCw, ShieldCheck, UploadCloud,
} from "lucide-react";
import type {
  AdminOperationsApi, RiskPolicyVersion, VerificationCase,
  VerificationCaseStatus, VerificationReviewInput, VerificationType,
} from "./verification-api";
import { AdminOperationsApiError } from "./verification-api";
import "./verification-workspace.css";

type Props = {
  api?: AdminOperationsApi;
  onBack: () => void;
  onNotice: (message: string) => void;
};

const terminalStatuses: VerificationCaseStatus[] = ["manual_verified", "manual_rejected", "closed"];
const types: Array<{ value: VerificationType; label: string }> = [
  { value: "identity", label: "Identity" },
  { value: "document_authenticity", label: "Document authenticity" },
  { value: "income", label: "Income" },
  { value: "employment", label: "Employment" },
  { value: "bank_account", label: "Bank account" },
];

function messageFor(error: unknown): string {
  if (error instanceof AdminOperationsApiError) return error.message;
  return error instanceof Error ? error.message : "The operations request could not be completed.";
}

function formatDate(value: string | null): string {
  if (!value) return "Not recorded";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : "Invalid date";
}

function statusLabel(status: VerificationCaseStatus): string {
  return status.replaceAll("_", " ");
}

export function VerificationWorkspace({ api, onBack, onNotice }: Props) {
  const [tab, setTab] = useState<"cases" | "policies">("cases");
  const [cases, setCases] = useState<VerificationCase[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<VerificationCase | null>(null);
  const [policies, setPolicies] = useState<RiskPolicyVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [verificationType, setVerificationType] = useState<VerificationType>("identity");
  const [documentSubmissionId, setDocumentSubmissionId] = useState("");
  const [caseReason, setCaseReason] = useState("");
  const [reviewDecision, setReviewDecision] = useState<VerificationReviewInput["decision"]>("verified");
  const [reviewReason, setReviewReason] = useState("");
  const [policyJson, setPolicyJson] = useState("");
  const [working, setWorking] = useState(false);

  async function refreshCases(preferredId?: string) {
    if (!api) return;
    setLoading(true);
    setError("");
    try {
      const rows = await api.listVerificationCases({ limit: 100 });
      setCases(rows);
      const nextId = preferredId && rows.some(row => row.id === preferredId)
        ? preferredId : rows[0]?.id ?? "";
      setSelectedId(nextId);
      if (nextId) {
        setDetailLoading(true);
        try { setDetail(await api.getVerificationCase(nextId)); }
        finally { setDetailLoading(false); }
      } else {
        setDetail(null);
      }
    } catch (cause) {
      setError(messageFor(cause));
    } finally {
      setLoading(false);
    }
  }

  async function refreshPolicies() {
    if (!api) return;
    setLoading(true);
    setError("");
    try { setPolicies(await api.listRiskPolicyVersions()); }
    catch (cause) { setError(messageFor(cause)); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    if (api) void refreshCases();
  }, [api]);

  useEffect(() => {
    if (api && tab === "policies") void refreshPolicies();
  }, [api, tab]);

  async function selectCase(caseId: string) {
    if (!api) return;
    setSelectedId(caseId);
    setDetailLoading(true);
    setError("");
    try { setDetail(await api.getVerificationCase(caseId)); }
    catch (cause) { setError(messageFor(cause)); setDetail(null); }
    finally { setDetailLoading(false); }
  }

  async function createCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!api) return;
    setWorking(true);
    setError("");
    try {
      const result = await api.createVerificationCase(applicationId.trim(), {
        verificationType,
        reason: caseReason.trim(),
        ...(verificationType === "document_authenticity" ? { documentSubmissionId: documentSubmissionId.trim() } : {}),
      });
      setApplicationId("");
      setDocumentSubmissionId("");
      setCaseReason("");
      await refreshCases(result.id);
      onNotice("Verification case created. No loan decision was made.");
    } catch (cause) { setError(messageFor(cause)); }
    finally { setWorking(false); }
  }

  async function runProviderCheck() {
    if (!api || !detail) return;
    setWorking(true);
    setError("");
    try {
      const result = await api.runVerificationProviderCheck(detail.id);
      await refreshCases(detail.id);
      onNotice(result.outcome === "unavailable"
        ? "No verification provider is configured. The case remains for human review."
        : "Provider result recorded. An independent human review is still required.");
    } catch (cause) { setError(messageFor(cause)); }
    finally { setWorking(false); }
  }

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!api || !detail) return;
    setWorking(true);
    setError("");
    try {
      await api.reviewVerificationCase(detail.id, { decision: reviewDecision, reason: reviewReason.trim() });
      setReviewReason("");
      await refreshCases(detail.id);
      onNotice("Verification review recorded. This does not approve or decline the loan.");
    } catch (cause) { setError(messageFor(cause)); }
    finally { setWorking(false); }
  }

  async function createPolicyDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!api) return;
    setWorking(true);
    setError("");
    try {
      const definition: unknown = JSON.parse(policyJson);
      await api.createRiskPolicyDraft(definition as Parameters<AdminOperationsApi["createRiskPolicyDraft"]>[0]);
      setPolicyJson("");
      await refreshPolicies();
      onNotice("Advisory risk policy draft saved. It is not active until an independent publisher approves it.");
    } catch (cause) { setError(cause instanceof SyntaxError ? "Enter a valid JSON policy definition." : messageFor(cause)); }
    finally { setWorking(false); }
  }

  async function publishPolicy(policyId: number) {
    if (!api) return;
    setWorking(true);
    setError("");
    try {
      await api.publishRiskPolicy(policyId);
      await refreshPolicies();
      onNotice("Risk policy version published. It remains advisory-only and does not decide applications.");
    } catch (cause) { setError(messageFor(cause)); }
    finally { setWorking(false); }
  }

  return <section className="operations-page verification-page">
    <div className="page-heading staff-heading">
      <div><div className="eyebrow">RISK & INVESTIGATIONS / VERIFICATION</div><h1>Verify the evidence.<br className="mobile-break"/> Keep people accountable.</h1><p>Manage verification cases, provider provenance and advisory risk-policy versions with independent human review.</p></div>
      <button className="workflow-back-button" onClick={onBack}><ArrowLeft size={15}/> Back to case overview</button>
    </div>

    {!api ? <div className="verification-connect-panel">
      <span className="verification-connect-icon"><Lock size={23}/></span>
      <div><span className="eyebrow">ADMINISTRATOR CONNECTION REQUIRED</span><h2>Verification workspace is not connected</h2><p>No administrator identity provider or token callback has been configured. This screen will not load sample customer cases or invent provider results. Connect an authenticated operations API adapter to use the server-backed workspace.</p></div>
      <span className="verification-state-chip">Not connected</span>
    </div> : <>
      <div className="verification-safety-note"><ShieldCheck size={17}/><p><strong>Human review required.</strong> Provider results and risk policies are advisory evidence only. They cannot approve, decline, fund or change a customer's loan.</p></div>
      <div className="verification-tabs" role="tablist" aria-label="Verification and risk policy workspaces">
        <button role="tab" aria-selected={tab === "cases"} className={tab === "cases" ? "active" : ""} onClick={() => setTab("cases")}><Fingerprint size={15}/> Verification cases</button>
        <button role="tab" aria-selected={tab === "policies"} className={tab === "policies" ? "active" : ""} onClick={() => setTab("policies")}><ClipboardCheck size={15}/> Risk policy versions</button>
      </div>
      {error && <div className="verification-error" role="alert"><AlertCircle size={15}/>{error}</div>}
      {tab === "cases" ? <div className="verification-layout">
        <div className="verification-main-column">
          <section className="verification-panel">
            <div className="verification-panel-heading"><div><span className="eyebrow">APPLICATION VERIFICATION</span><h2>Open a verification case</h2></div><span className="verification-count">{cases.length} records</span></div>
            <form className="verification-create-form" onSubmit={createCase}>
              <label>Application ID<input value={applicationId} onChange={event => setApplicationId(event.target.value)} placeholder="Application UUID" required/></label>
              <label>Verification type<select value={verificationType} onChange={event => setVerificationType(event.target.value as VerificationType)}>{types.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
              {verificationType === "document_authenticity" && <label className="verification-full-field">Document submission ID<input value={documentSubmissionId} onChange={event => setDocumentSubmissionId(event.target.value)} placeholder="Uploaded, malware-clean document UUID" required/></label>}
              <label className="verification-full-field">Reason<textarea value={caseReason} onChange={event => setCaseReason(event.target.value)} minLength={10} maxLength={2000} placeholder="Explain what evidence needs to be checked and why." required/></label>
              <button className="verification-primary-button" type="submit" disabled={working}>{working ? <LoaderCircle size={15}/> : <UploadCloud size={15}/>} Create case</button>
            </form>
          </section>

          <section className="verification-panel">
            <div className="verification-panel-heading"><div><span className="eyebrow">STAFF REVIEW QUEUE</span><h2>Verification cases</h2></div><button className="verification-icon-button" onClick={() => void refreshCases(selectedId)} disabled={loading} aria-label="Refresh verification cases"><RefreshCw size={15}/></button></div>
            {loading ? <div className="verification-empty"><LoaderCircle size={18}/> Loading verification cases…</div> : cases.length === 0 ? <div className="verification-empty"><FileSearch size={22}/><strong>No verification cases found</strong><span>New server-backed cases will appear here.</span></div> :
              <div className="verification-case-list">{cases.map(item => <button key={item.id} className={selectedId === item.id ? "verification-case-row selected" : "verification-case-row"} onClick={() => void selectCase(item.id)}>
                <span className="verification-case-type">{item.verification_type.replaceAll("_", " ")}</span><strong>{item.application_id}</strong><small>{item.id}</small><span className={"verification-status status-" + item.status}>{statusLabel(item.status)}</span>
              </button>)}</div>}
          </section>
        </div>

        <section className="verification-panel verification-detail-panel">
          <div className="verification-panel-heading"><div><span className="eyebrow">CASE DETAIL & DECISION HISTORY</span><h2>Selected case</h2></div></div>
          {detailLoading ? <div className="verification-empty"><LoaderCircle size={18}/> Loading case…</div> : !detail ? <div className="verification-empty"><FileSearch size={22}/><strong>Select a case</strong><span>Choose a case from the queue to inspect its evidence trail.</span></div> : <>
            <div className="verification-detail-id">{detail.id}</div>
            <div className="verification-detail-facts"><div><small>Type</small><strong>{detail.verification_type.replaceAll("_", " ")}</strong></div><div><small>Status</small><strong>{statusLabel(detail.status)}</strong></div><div><small>Created</small><strong>{formatDate(detail.created_at)}</strong></div><div><small>Creator</small><strong>{detail.created_by}</strong></div></div>
            <div className="verification-reason"><small>CASE REASON</small><p>{detail.case_reason}</p></div>
            {detail.document_submission_id && <div className="verification-document-ref"><FileSearch size={14}/> Linked document <code>{detail.document_submission_id}</code></div>}
            <div className="verification-history"><h3>Provider results</h3>{detail.providerResults?.length ? detail.providerResults.map(result => <article key={result.id}><strong>{result.provider_code} · {result.outcome}</strong><p>{result.result_summary}</p><small>{result.provider_environment} · {result.result_code} · {formatDate(result.created_at)}</small></article>) : <p className="verification-muted">No provider result has been recorded.</p>}</div>
            <div className="verification-history"><h3>Human review history</h3>{detail.reviews?.length ? detail.reviews.map(review => <article key={review.id}><strong>{review.decision.replaceAll("_", " ")}</strong><p>{review.reason}</p><small>{review.reviewer_id} · {formatDate(review.created_at)}</small></article>) : <p className="verification-muted">No human review has been recorded.</p>}</div>
            {!terminalStatuses.includes(detail.status) && <div className="verification-actions">
              <button className="verification-secondary-button" onClick={() => void runProviderCheck()} disabled={working}><RefreshCw size={14}/> Run provider check</button>
              <form onSubmit={submitReview}>
                <label>Human review outcome<select value={reviewDecision} onChange={event => setReviewDecision(event.target.value as VerificationReviewInput["decision"])}><option value="verified">Verified evidence</option><option value="rejected">Evidence not verified</option><option value="needs_more_information">Request more information</option><option value="escalated">Escalate for further review</option></select></label>
                <label>Review reason<textarea value={reviewReason} onChange={event => setReviewReason(event.target.value)} minLength={10} maxLength={2000} placeholder="Record the evidence considered and rationale." required/></label>
                <button className="verification-primary-button" type="submit" disabled={working}><CheckCircle2 size={15}/> Record human review</button>
              </form>
              <p className="verification-review-warning">The case creator cannot review their own case. A positive verification is not a loan approval.</p>
            </div>}
          </>}
        </section>
      </div> : <div className="verification-policy-layout">
        <section className="verification-panel">
          <div className="verification-panel-heading"><div><span className="eyebrow">VERSION CONTROL</span><h2>Risk policy versions</h2></div><button className="verification-icon-button" onClick={() => void refreshPolicies()} disabled={loading} aria-label="Refresh risk policies"><RefreshCw size={15}/></button></div>
          {loading ? <div className="verification-empty"><LoaderCircle size={18}/> Loading risk policies…</div> : policies.length === 0 ? <div className="verification-empty"><ClipboardCheck size={22}/><strong>No policy versions</strong><span>Create a draft definition to begin versioned policy governance.</span></div> : <div className="verification-policy-list">{policies.map((policy: RiskPolicyVersion) => <article key={policy.id}><div><strong>{policy.policy_code} · v{policy.version_number}</strong><span className={"verification-status status-" + policy.status}>{policy.status}</span></div><small>SHA-256 · {policy.definition_sha256}</small><small>Created by {policy.created_by} · {formatDate(policy.created_at)}</small>{policy.published_by && <small>Published by {policy.published_by} · {formatDate(policy.published_at)}</small>}{policy.status === "draft" && <button className="verification-secondary-button" onClick={() => void publishPolicy(policy.id)} disabled={working}>Publish with independent checker</button>}</article>)}</div>}
        </section>
        <section className="verification-panel">
          <div className="verification-panel-heading"><div><span className="eyebrow">POLICY AUTHORING</span><h2>Create a draft version</h2></div><span className="verification-state-chip">Advisory only</span></div>
          <form className="verification-policy-form" onSubmit={createPolicyDraft}>
            <label>Policy definition JSON<textarea value={policyJson} onChange={event => setPolicyJson(event.target.value)} rows={16} spellCheck={false} placeholder={'{\n  "policyCode": "consumer-credit",\n  "title": "Advisory scorecard",\n  "description": "Describe the evidence and intended review purpose.",\n  "modelType": "weighted_scorecard",\n  "criteria": [],\n  "riskBandThresholds": { "lowMaxScore": 2500, "moderateMaxScore": 5000, "highMaxScore": 7500 },\n  "decisionMode": "advisory_only"\n}'}/></label>
            <p>Criteria must use integer basis-point weights totalling exactly 10,000. A draft is not active until an independent publisher approves it. Policy publication does not calculate scores or decide loans.</p>
            <button className="verification-primary-button" type="submit" disabled={working || !policyJson.trim()}><ClipboardCheck size={15}/> Save draft policy</button>
          </form>
        </section>
      </div>}
    </>}
  </section>;
}
