import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertCircle, ArrowDownRight, ArrowRight, Banknote, Bell, BriefcaseBusiness, CalendarDays, CheckCircle2, ClipboardCheck, KeyRound,
  ChevronDown, ChevronRight, CircleHelp, Clock3, FileCheck2, FileSearch, FileText, Filter,
  Globe2, HandCoins, HeartHandshake, Home, Landmark, LayoutDashboard, Lock, Menu, Search, Settings, ShieldCheck,
  SlidersHorizontal, UserRound, Users, WalletCards, Workflow, X, Eye,
  Plus, ChevronUp, ChevronDown as ChevronDownIcon, ListChecks, Sparkles, Save,
  Mail, MessageSquare, Smartphone, Send
} from "lucide-react";
import { reviewCases, type CaseStatus, type ReviewCase } from "./data/fixtures";
import { CustomerExperience } from "./customer/CustomerExperience";
import type { CustomerSection } from "./customer/customer-data";
import type { CustomerApplicationApi } from "./customer/customer-api";
import { VerificationWorkspace } from "./operations/VerificationWorkspace";
import type { AdminOperationsApi } from "./operations/verification-api";

type Mode = "customer" | "operations";

function sectionFromPath(path: string): CustomerSection {
  const candidate = path.split("/")[2] as CustomerSection | undefined;
  return candidate && ["explore", "applications", "loans", "documents", "notifications", "help", "security"].includes(candidate) ? candidate : "overview";
}

const customerSectionLabels: Record<CustomerSection, string> = {
  overview: "Your overview",
  explore: "Explore loans",
  applications: "My applications",
  loans: "My loans",
  documents: "Documents",
  notifications: "Notifications",
  help: "Help centre",
  security: "Security & profile"
};

const statuses: CaseStatus[] = ["Needs review", "In progress", "Waiting for customer", "Completed"];

function StatusPill({ status }: { status: CaseStatus }) {
  const cls = status === "Needs review" ? "amber" : status === "Completed" ? "green" : status === "In progress" ? "blue" : "slate";
  return <span className={"status-pill " + cls}><span className="status-dot" />{status}</span>;
}

function Brand() {
  return <div className="brand-lockup"><div className="brand"><span className="brand-mark"><Landmark size={19} strokeWidth={1.8} /></span><span>northline<span className="brand-period">.</span></span></div><span className="brand-caption">FINANCIAL WORKSPACE</span></div>;
}

type AppProps = { applicationApi?: CustomerApplicationApi; adminApi?: AdminOperationsApi };

function App({ applicationApi, adminApi }: AppProps = {}) {
  const [mode, setMode] = useState<Mode>(() => window.location.pathname === "/operations" ? "operations" : "customer");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All" | CaseStatus>("All");
  const [selected, setSelected] = useState<ReviewCase>(reviewCases[0]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [adminSettingsOpen, setAdminSettingsOpen] = useState(false);
  const [adminWorkspace, setAdminWorkspace] = useState<"cases" | "workflow" | "documents" | "staff" | "communications" | "analytics" | "products" | "pricing" | "markets" | "repayments" | "disbursements" | "fraud" | "complaints" | "reconciliation" | "audit" | "loanAccounts" | "support" | "compliance" | "customers" | "applications" | "intake" | "privacy" | "integrations" | "serviceLevels" | "incidents" | "verification">("cases");
  const [customerSection, setCustomerSection] = useState<CustomerSection>(() => sectionFromPath(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      setMode(path === "/operations" ? "operations" : "customer");
      setCustomerSection(sectionFromPath(path));
      setMobileOpen(false);
      setNotice("");
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const filteredCases = useMemo(() => reviewCases.filter((item) => {
    const matchesText = [item.customer, item.product, item.reference, item.stage].join(" ").toLowerCase().includes(query.toLowerCase());
    return matchesText && (filter === "All" || item.status === filter);
  }), [query, filter]);

  function changeMode(next: Mode) {
    setMode(next);
    setMobileOpen(false);
    setNotice("");
    setAdminSettingsOpen(false);
    setAdminWorkspace("cases");
    if (next === "customer") setCustomerSection("overview");
    window.history.pushState({}, "", next === "operations" ? "/operations" : "/");
  }

  function changeCustomerSection(next: CustomerSection) {
    setCustomerSection(next);
    setMobileOpen(false);
    setNotice("");
    window.history.pushState({}, "", next === "overview" ? "/" : "/customer/" + next);
  }

  const navNotice = (message: string) => { setNotice(message); setMobileOpen(false); };

  return (
    <div className="app-frame">
      <aside className={mobileOpen ? "sidebar sidebar-open" : "sidebar"}>
        <div className="sidebar-top"><Brand /><button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={19} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <button className={mode === "customer" ? "workspace-switch selected" : "workspace-switch"} onClick={() => changeMode("customer")}><span className="nav-icon"><UserRound size={17} /></span><span>Customer space</span><span className="workspace-preview-tag">DEMO</span><ChevronDown size={15} /></button>
        <nav className="side-nav" aria-label="Primary navigation">
          {mode === "customer" ? <>
            <span className="nav-section">YOUR ACCOUNT</span>
            <button className={customerSection === "overview" ? "nav-item active" : "nav-item"} aria-current={customerSection === "overview" ? "page" : undefined} onClick={() => changeCustomerSection("overview")}><Home size={17} />Overview</button>
            <button className={customerSection === "explore" ? "nav-item active" : "nav-item"} aria-current={customerSection === "explore" ? "page" : undefined} onClick={() => changeCustomerSection("explore")}><Landmark size={17} />Explore loans</button>
            <button className={customerSection === "applications" ? "nav-item active" : "nav-item"} aria-current={customerSection === "applications" ? "page" : undefined} onClick={() => changeCustomerSection("applications")}><FileText size={17} />My applications</button>
            <button className={customerSection === "loans" ? "nav-item active" : "nav-item"} aria-current={customerSection === "loans" ? "page" : undefined} onClick={() => changeCustomerSection("loans")}><WalletCards size={17} />My loans</button>
            <button className={customerSection === "documents" ? "nav-item active" : "nav-item"} aria-current={customerSection === "documents" ? "page" : undefined} onClick={() => changeCustomerSection("documents")}><FileCheck2 size={17} />Documents</button>
            <button className={customerSection === "notifications" ? "nav-item active" : "nav-item"} aria-current={customerSection === "notifications" ? "page" : undefined} onClick={() => changeCustomerSection("notifications")}><Bell size={17} />Notifications</button>
            <span className="nav-section nav-section-spaced">HELP & SETTINGS</span>
            <button className={customerSection === "help" ? "nav-item active" : "nav-item"} aria-current={customerSection === "help" ? "page" : undefined} onClick={() => changeCustomerSection("help")}><CircleHelp size={17} />Help centre</button>
            <button className={customerSection === "security" ? "nav-item active" : "nav-item"} aria-current={customerSection === "security" ? "page" : undefined} onClick={() => changeCustomerSection("security")}><ShieldCheck size={17} />Security & profile</button>
          </> : <>
            <span className="nav-section">OPERATIONS</span>
            <button className={adminWorkspace === "cases" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "cases" ? "page" : undefined} onClick={() => { setAdminWorkspace("cases"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><LayoutDashboard size={17} />Case overview</button>
            <button className={adminWorkspace === "applications" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "applications" ? "page" : undefined} onClick={() => { setAdminWorkspace("applications"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><FileText size={17} />Applications</button>
            <button className={adminWorkspace === "serviceLevels" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "serviceLevels" ? "page" : undefined} onClick={() => { setAdminWorkspace("serviceLevels"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Clock3 size={17} />Service levels & queues</button>
            <button className={adminWorkspace === "incidents" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "incidents" ? "page" : undefined} onClick={() => { setAdminWorkspace("incidents"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><AlertCircle size={17} />Incidents & continuity</button>
            <button className={adminWorkspace === "customers" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "customers" ? "page" : undefined} onClick={() => { setAdminWorkspace("customers"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Users size={17} />Customer directory</button>
            <button className={adminWorkspace === "loanAccounts" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "loanAccounts" ? "page" : undefined} onClick={() => { setAdminWorkspace("loanAccounts"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><WalletCards size={17} />Loan account servicing</button>
            <button className={adminWorkspace === "repayments" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "repayments" ? "page" : undefined} onClick={() => { setAdminWorkspace("repayments"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><HandCoins size={17} />Repayments</button>

            <span className="nav-section nav-section-spaced">PRODUCT & WORKFLOWS</span>
            <button className={adminWorkspace === "products" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "products" ? "page" : undefined} onClick={() => { setAdminWorkspace("products"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><BriefcaseBusiness size={17} />Loan products</button>
            <button className={adminWorkspace === "pricing" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "pricing" ? "page" : undefined} onClick={() => { setAdminWorkspace("pricing"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><SlidersHorizontal size={17}/>Pricing & eligibility</button>
             <button className={adminWorkspace === "markets" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "markets" ? "page" : undefined} onClick={() => { setAdminWorkspace("markets"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Globe2 size={17}/>Banking & countries</button>
             <button className={adminWorkspace === "repayments" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "repayments" ? "page" : undefined} onClick={() => { setAdminWorkspace("repayments"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><WalletCards size={17}/>Repayment oversight</button>
            <button className={adminWorkspace === "workflow" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "workflow" ? "page" : undefined} onClick={() => { setAdminWorkspace("workflow"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Workflow size={17} />Workflow & stages</button>
            <button className={adminWorkspace === "intake" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "intake" ? "page" : undefined} onClick={() => { setAdminWorkspace("intake"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><ListChecks size={17} />Application form designer</button>

            <span className="nav-section nav-section-spaced">DOCUMENTS & COMPLIANCE</span>
            <button className={adminWorkspace === "documents" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "documents" ? "page" : undefined} onClick={() => { setAdminWorkspace("documents"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><FileSearch size={17} />Document review</button>
            <button className={adminWorkspace === "verification" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "verification" ? "page" : undefined} onClick={() => { setAdminWorkspace("verification"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><ShieldCheck size={17} />KYC & verification</button>
            <button className={adminWorkspace === "compliance" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "compliance" ? "page" : undefined} onClick={() => { setAdminWorkspace("compliance"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><FileCheck2 size={17} />Compliance case management</button>
            <button className={adminWorkspace === "privacy" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "privacy" ? "page" : undefined} onClick={() => { setAdminWorkspace("privacy"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Lock size={17} />Customer privacy & consent</button>

            <span className="nav-section nav-section-spaced">FINANCIAL OPERATIONS</span>
            <button className={adminWorkspace === "disbursements" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "disbursements" ? "page" : undefined} onClick={() => { setAdminWorkspace("disbursements"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Banknote size={17}/>Disbursement management</button>
            <button className={adminWorkspace === "support" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "support" ? "page" : undefined} onClick={() => { setAdminWorkspace("support"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><HeartHandshake size={17} />Repayment support</button>
            <button className={adminWorkspace === "reconciliation" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "reconciliation" ? "page" : undefined} onClick={() => { setAdminWorkspace("reconciliation"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Landmark size={17} />Reconciliation oversight</button>
            <button className={adminWorkspace === "integrations" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "integrations" ? "page" : undefined} onClick={() => { setAdminWorkspace("integrations"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Globe2 size={17} />Integration registry</button>

            <span className="nav-section nav-section-spaced">RISK & INVESTIGATIONS</span>
            <button className={adminWorkspace === "fraud" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "fraud" ? "page" : undefined} onClick={() => { setAdminWorkspace("fraud"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><ShieldCheck size={17} />Fraud & risk monitoring</button>
            <button className={adminWorkspace === "complaints" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "complaints" ? "page" : undefined} onClick={() => { setAdminWorkspace("complaints"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><MessageSquare size={17} />Complaints & disputes</button>

            <span className="nav-section nav-section-spaced">PEOPLE, INSIGHTS & SETTINGS</span>
            <button className={adminWorkspace === "staff" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "staff" ? "page" : undefined} onClick={() => { setAdminWorkspace("staff"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Users size={17} />Staff & roles</button>
            <button className={adminWorkspace === "communications" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "communications" ? "page" : undefined} onClick={() => { setAdminWorkspace("communications"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Bell size={17} />Notifications & communications</button>
            <button className={adminWorkspace === "analytics" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "analytics" ? "page" : undefined} onClick={() => { setAdminWorkspace("analytics"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Activity size={17} />Reports & analytics</button>
            <button className={adminWorkspace === "markets" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "markets" ? "page" : undefined} onClick={() => { setAdminWorkspace("markets"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><Globe2 size={17} />Country & banking setup</button>
            <button className={adminSettingsOpen ? "nav-item active" : "nav-item"} onClick={() => { setAdminSettingsOpen(true); setMobileOpen(false); setNotice(""); }}><Settings size={17} />Platform settings</button>
            <button className={adminSettingsOpen ? "nav-item active" : "nav-item"} onClick={() => { setAdminSettingsOpen(true); setMobileOpen(false); setNotice(""); }}><KeyRound size={17} />Secrets & API keys</button>
            <button className={adminWorkspace === "audit" ? "nav-item active" : "nav-item"} aria-current={adminWorkspace === "audit" ? "page" : undefined} onClick={() => { setAdminWorkspace("audit"); setAdminSettingsOpen(false); setMobileOpen(false); setNotice(""); }}><ShieldCheck size={17} />Access & audit centre</button>
          </>}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-environment"><span className="environment-icon"><ShieldCheck size={15} /></span><span><strong>Preview environment</strong><small>Sample data · no live services</small></span><i /></div>
          <button type="button" className="help-card" aria-label="Open Help Centre" onClick={() => mode === "customer" ? changeCustomerSection("help") : navNotice("The Help Centre is available in Customer view. Switch to Customer view to open the support page.")}><span className="help-icon"><CircleHelp size={17} /></span><span className="help-card-copy"><strong>Here when you need us</strong><small>Guidance and support</small></span><ArrowRight size={15} /></button>
          <div className="profile-mini"><div className="avatar">{mode === "customer" ? "SC" : "SO"}</div><div className="profile-copy"><strong>{mode === "customer" ? "Sample customer" : "Sample operator"}</strong><small>{mode === "customer" ? "Customer preview" : "Operations preview"}</small></div><ChevronDown size={15} /></div>
        </div>
      </aside>
      {mobileOpen && <button className="scrim" aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} />}
      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumb"><span className="breadcrumb-brand">Northline</span><span className="crumb-separator">/</span><span className="breadcrumb-workspace">{mode === "customer" ? "Customer space" : "Operations"}</span><span className="crumb-separator">/</span><strong>{mode === "customer" ? customerSectionLabels[customerSection] : adminSettingsOpen ? "Secrets & API keys" : adminWorkspace === "workflow" ? "Workflow designer" : adminWorkspace === "intake" ? "Application form designer" : adminWorkspace === "documents" ? "Document oversight" : adminWorkspace === "verification" ? "KYC & verification" : adminWorkspace === "staff" ? "Staff, roles & permissions" : adminWorkspace === "communications" ? "Notifications & communications" : adminWorkspace === "analytics" ? "Reports & analytics" : adminWorkspace === "products" ? "Loan product catalogue" : adminWorkspace === "pricing" ? "Pricing & eligibility" : adminWorkspace === "markets" ? "Banking & countries" : adminWorkspace === "repayments" ? "Repayment oversight" : adminWorkspace === "disbursements" ? "Disbursement management" : adminWorkspace === "fraud" ? "Fraud & risk monitoring" : adminWorkspace === "complaints" ? "Complaints & dispute resolution" : adminWorkspace === "reconciliation" ? "Ledger & reconciliation oversight" : adminWorkspace === "integrations" ? "Integration registry" : adminWorkspace === "audit" ? "Access & audit centre" : adminWorkspace === "loanAccounts" ? "Loan account servicing" : adminWorkspace === "support" ? "Repayment support & assistance" : adminWorkspace === "compliance" ? "Compliance case management" : adminWorkspace === "privacy" ? "Customer privacy & consent" : adminWorkspace === "customers" ? "Customer relationship directory" : adminWorkspace === "applications" ? "Loan application management" : adminWorkspace === "serviceLevels" ? "Service levels & queue oversight" : adminWorkspace === "incidents" ? "Incident & continuity management" : "Case overview"}</strong></div>
          <div className="topbar-actions"><span className="preview-label"><span />Illustrative preview</span><button className={mode === "customer" && customerSection === "notifications" ? "icon-button notification-button top-notification-active" : "icon-button notification-button"} aria-label="Open notifications" aria-current={mode === "customer" && customerSection === "notifications" ? "page" : undefined} onClick={() => mode === "customer" ? changeCustomerSection("notifications") : navNotice("Operations notifications are not connected in this preview.")}><Bell size={18} /></button><div className="top-avatar">{mode === "customer" ? "SC" : "SO"}</div></div>
        </header>
        <div className="content-wrap">
          <div className="mode-switch" role="group" aria-label="Preview workspace"><button className={mode === "customer" ? "mode-active" : ""} onClick={() => changeMode("customer")}>Customer view</button><button className={mode === "operations" ? "mode-active" : ""} onClick={() => changeMode("operations")}>Operations view</button></div>
          {notice && <div className="notice-banner" role="status"><span>{notice}</span><button aria-label="Dismiss notice" onClick={() => setNotice("")}><X size={16} /></button></div>}
          {mode === "customer" ? <CustomerExperience section={customerSection} onSectionChange={changeCustomerSection} onNotice={setNotice} applicationApi={applicationApi} /> : adminSettingsOpen ? <SecretsSettings /> : adminWorkspace === "workflow" ? <WorkflowDesigner onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "intake" ? <ApplicationIntakeDesigner onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "documents" ? <DocumentOversight onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "verification" ? <VerificationWorkspace api={adminApi} onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "staff" ? <StaffRolesWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "communications" ? <CommunicationsWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "analytics" ? <AnalyticsWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "products" ? <LoanProductsWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "pricing" ? <PricingEligibilityWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "markets" ? <BankingCountryWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "repayments" ? <RepaymentOversightWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "disbursements" ? <DisbursementManagementWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "fraud" ? <FraudRiskWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "complaints" ? <ComplaintsDisputesWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "reconciliation" ? <ReconciliationWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "integrations" ? <IntegrationRegistryWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "audit" ? <AuditGovernanceWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "loanAccounts" ? <LoanServicingWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "support" ? <RepaymentSupportWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "compliance" ? <ComplianceCaseWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "privacy" ? <CustomerPrivacyWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "serviceLevels" ? <ServiceLevelWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "incidents" ? <IncidentContinuityWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "customers" ? <CustomerDirectoryWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : adminWorkspace === "applications" ? <ApplicationManagementWorkspace onBack={() => setAdminWorkspace("cases")} onNotice={setNotice} /> : <OperationsView query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} cases={filteredCases} selected={selected} setSelected={setSelected} onNotice={setNotice} onOpenWorkflow={() => setAdminWorkspace("workflow")} onOpenDocuments={() => setAdminWorkspace("documents")} />}
          <footer className="page-footer"><span>Northline is a product concept for a lending platform.</span><span>Illustrative interface · No live financial services</span></footer>
        </div>
        {mode === "customer" && <nav className="mobile-quick-nav" aria-label="Quick customer navigation">
          <button className={customerSection === "overview" ? "quick-nav-item active" : "quick-nav-item"} aria-current={customerSection === "overview" ? "page" : undefined} onClick={() => changeCustomerSection("overview")}><Home size={18} /><span>Home</span></button>
          <button className={customerSection === "explore" ? "quick-nav-item active" : "quick-nav-item"} aria-current={customerSection === "explore" ? "page" : undefined} onClick={() => changeCustomerSection("explore")}><Landmark size={18} /><span>Explore</span></button>
          <button className={customerSection === "applications" ? "quick-nav-item active" : "quick-nav-item"} aria-current={customerSection === "applications" ? "page" : undefined} onClick={() => changeCustomerSection("applications")}><FileText size={18} /><span>Applications</span></button>
          <button className={customerSection === "loans" ? "quick-nav-item active" : "quick-nav-item"} aria-current={customerSection === "loans" ? "page" : undefined} onClick={() => changeCustomerSection("loans")}><WalletCards size={18} /><span>My loans</span></button>
          <button className="quick-nav-item quick-nav-more" aria-label="Open full navigation" onClick={() => setMobileOpen(true)}><Menu size={18} /><span>More</span></button>
        </nav>}
      </main>
    </div>
  );
}


function SecretsSettings() {
  const groups = [
    { title: "Authentication", items: ["Admin JWT public key", "Customer JWT public key", "JWT issuer and audience"] },
    { title: "Database & encryption", items: ["Database connection string", "Customer profile encryption key", "Secrets-vault encryption key"] },
    { title: "External services", items: ["Email and SMS providers", "Document storage", "Identity verification", "Banking and payment providers"] },
  ];
  return <section className="operations-page secrets-page">
    <div className="page-heading"><div><div className="eyebrow">PLATFORM SETTINGS / SECURITY</div><h1>Secrets & API keys</h1><p>A central inventory for credentials, integrations and secure key rotation.</p></div></div>
    <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16} /></span><div><strong>Secure vault connection not configured</strong><p>This preview does not store secrets. No key values are collected or saved here. Connect a server-side secrets vault and authenticated administrator permissions before enabling credential changes.</p></div></div>
    <div className="secrets-grid">{groups.map(group => <section className="panel secrets-card" key={group.title}><div className="panel-heading"><div><span className="eyebrow">CREDENTIAL GROUP</span><h2>{group.title}</h2></div><KeyRound size={19}/></div>{group.items.map(item => <div className="secret-row" key={item}><span><strong>{item}</strong><small>Not connected · configure in secure deployment environment</small></span><span className="evidence-state">Not configured</span></div>)}</section>)}</div>
    <div className="panel secrets-guidance"><h2>How credential management will work</h2><ul><li>Only authorized administrators can add or rotate credentials.</li><li>Saved values remain masked; existing secrets cannot be retrieved through the browser.</li><li>Secret values are encrypted and stored server-side in a managed vault.</li><li>Every change records the administrator, timestamp and affected integration without recording the secret value.</li><li>Production signing keys and vault master keys remain outside the application database.</li></ul><p>For this Blitz frontend preview, no JWT key is required. The backend will reject protected operations until its issuer, audience and matching RS256 public key are configured.</p></div>
  </section>;
}

function OperationsView({ query, setQuery, filter, setFilter, cases, selected, setSelected, onNotice, onOpenWorkflow, onOpenDocuments }: {
  query: string; setQuery: (value: string) => void; filter: "All" | CaseStatus;
  setFilter: (value: "All" | CaseStatus) => void; cases: ReviewCase[];
  selected: ReviewCase; setSelected: (value: ReviewCase) => void; onNotice: (message: string) => void; onOpenWorkflow: () => void; onOpenDocuments: () => void;
}) {
  const totalCases = reviewCases.length;
  const needsReview = reviewCases.filter(c => c.status === "Needs review").length;
  const inProgress = reviewCases.filter(c => c.status === "In progress").length;
  const waitingOnCustomer = reviewCases.filter(c => c.status === "Waiting for customer").length;
  const completed = reviewCases.filter(c => c.status === "Completed").length;
  const percent = (count: number) => totalCases ? Math.round(count / totalCases * 100) : 0;
  return <section className="operations-page">
    <div className="page-heading operations-heading"><div><div className="eyebrow">OPERATIONS / CASE MANAGEMENT</div><h1>Review the evidence<br className="mobile-break" /> before you decide.</h1><p>A focused workspace for reviewing application cases and tracking the next action.</p></div><div className="heading-meta"><span className="meta-dot" /><span>Illustrative case queue</span></div></div>
    <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16} /></span><div><strong>Demonstration data only</strong><p>All names, references and statuses below are fictional. No approval, credit decision or financial transaction can be performed here.</p></div></div>
    <div className="ops-overview-grid">
      <div className="ops-summary">
        <div className="summary-card summary-total"><span className="summary-icon"><BriefcaseBusiness size={17} /></span><span className="summary-label">Cases in this preview</span><strong>{totalCases.toString().padStart(2, "0")}</strong><small><Activity size={13} /> Illustrative queue size</small></div>
        <div className="summary-card summary-review"><span className="summary-icon"><Clock3 size={17} /></span><span className="summary-label">Needs review</span><strong>{needsReview.toString().padStart(2, "0")}</strong><small>Awaiting a sample review</small></div>
        <div className="summary-card summary-waiting"><span className="summary-icon"><ArrowDownRight size={17} /></span><span className="summary-label">Waiting on customer</span><strong>{waitingOnCustomer.toString().padStart(2, "0")}</strong><small>Sample information requests</small></div>
        <div className="summary-card summary-complete"><span className="summary-icon"><CheckCircle2 size={17} /></span><span className="summary-label">Completed</span><strong>{completed.toString().padStart(2, "0")}</strong><small>Illustrative closed cases</small></div>
      </div>
      <aside className="queue-insight-card">
        <div className="queue-insight-heading"><div><span className="eyebrow">QUEUE COMPOSITION</span><h2>Status overview</h2></div><span className="queue-insight-mark"><Activity size={17} /></span></div>
        <div className="queue-stack" role="img" aria-label={`Sample queue composition: ${needsReview} needs review, ${inProgress} in progress, ${waitingOnCustomer} waiting for customer and ${completed} completed.`}>
          <span className="queue-segment review-segment" style={{width: percent(needsReview)+"%"}} />
          <span className="queue-segment progress-segment" style={{width: percent(inProgress)+"%"}} />
          <span className="queue-segment waiting-segment" style={{width: percent(waitingOnCustomer)+"%"}} />
          <span className="queue-segment complete-segment" style={{width: percent(completed)+"%"}} />
        </div>
        <div className="queue-legend">
          <span><i className="legend-review" />Needs review <strong>{needsReview}</strong></span>
          <span><i className="legend-progress" />In progress <strong>{inProgress}</strong></span>
          <span><i className="legend-waiting" />Waiting <strong>{waitingOnCustomer}</strong></span>
          <span><i className="legend-complete" />Completed <strong>{completed}</strong></span>
        </div>
        <p>Illustrative distribution only. This preview does not represent a live operational workload.</p>
      </aside>
    </div>
    <section className="admin-control-suite" aria-label="Operations control suite">
      <div className="admin-suite-heading"><div><span className="eyebrow">WORKSPACE SHORTCUTS</span><h2>Operational control suite</h2><p>Explore the key work areas that will connect to protected operational services.</p></div><span className="admin-suite-badge"><ShieldCheck size={14}/> Preview mode</span></div>
      <div className="admin-suite-grid">
        <button className="admin-suite-card suite-blue" onClick={() => onNotice("Application management is a design preview. Live application records, assignment and decisions are not connected.")}><span className="admin-suite-icon"><FileText size={19}/></span><span className="admin-suite-copy"><strong>Application review</strong><small>Intake, evidence and review queues</small></span><ArrowRight size={17}/></button>
        <button className="admin-suite-card suite-violet" onClick={() => onNotice("Customer management is a design preview. No live customer profiles or personal information are available.")}><span className="admin-suite-icon"><Users size={19}/></span><span className="admin-suite-copy"><strong>Customer workspace</strong><small>Profiles, service history and ownership</small></span><ArrowRight size={17}/></button>
        <button className="admin-suite-card suite-gold" onClick={onOpenWorkflow}><span className="admin-suite-icon"><Workflow size={19}/></span><span className="admin-suite-copy"><strong>Workflow designer</strong><small>Stages, milestones and next actions</small></span><ArrowRight size={17}/></button>
        <button className="admin-suite-card suite-green" onClick={onOpenDocuments}><span className="admin-suite-icon"><FileSearch size={19}/></span><span className="admin-suite-copy"><strong>Evidence oversight</strong><small>Document requests and review controls</small></span><ArrowRight size={17}/></button>
      </div>
    </section>
    <div className="ops-layout">
      <section className="panel case-list-panel"><div className="panel-heading case-list-heading"><div><span className="eyebrow">APPLICATION WORKSPACE</span><h2>Recent cases</h2></div><span className="quiet-tag">{cases.length} results</span></div><label className="search-box"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, reference or product" aria-label="Search cases" /></label><div className="filter-row"><Filter size={14} /><select value={filter} onChange={e => setFilter(e.target.value as "All" | CaseStatus)} aria-label="Filter cases"><option value="All">All statuses</option>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select></div><div className="case-list">{cases.map(item => <button key={item.id} className={selected.id === item.id ? "case-row case-selected" : "case-row"} onClick={() => setSelected(item)}><div className="case-row-top"><span className="case-customer-identity"><i>{item.customer.split(" ").map(part => part[0]).slice(0,2).join("").toUpperCase()}</i><strong>{item.customer}</strong></span><StatusPill status={item.status} /></div><span className="case-product-label">{item.product}</span><div className="case-row-bottom"><small>{item.reference}</small><small>{item.updated}</small></div></button>)}{cases.length === 0 && <div className="empty-state"><Search size={22} /><strong>No matching cases</strong><span>Try another name, reference or status.</span></div>}</div></section>
      <section className="panel case-detail-panel"><div className="detail-top"><div><span className="eyebrow">CASE DETAIL</span><h2>{selected.customer}</h2><span className="detail-reference">{selected.reference}</span></div><StatusPill status={selected.status} /></div><p className="case-summary">{selected.summary}</p><div className="detail-facts"><div><span>Product</span><strong>{selected.product}</strong></div><div><span>Current stage</span><strong>{selected.stage}</strong></div><div><span>Assigned to</span><strong>{selected.owner}</strong></div><div><span>Last updated</span><strong>{selected.updated}</strong></div></div><div className="detail-section"><div className="detail-section-heading"><h3>Case timeline</h3><span>Sample record</span></div><div className="mini-timeline"><div className="mini-step complete"><i /><div><strong>Application submitted</strong><small>Sample record created</small></div></div><div className="mini-step current"><i /><div><strong>{selected.stage}</strong><small>Current illustrative stage</small></div></div><div className="mini-step"><i /><div><strong>Next review step</strong><small>Depends on configured workflow</small></div></div></div></div><div className="detail-section"><div className="detail-section-heading"><h3>Evidence checklist</h3><span>Illustrative only</span></div><div className="evidence-row"><FileCheck2 size={17} /><span><strong>Identity document</strong><small>Sample evidence item · not uploaded</small></span><span className="evidence-state">Not connected</span></div><div className="evidence-row"><FileText size={17} /><span><strong>Income or business evidence</strong><small>Sample evidence item · not uploaded</small></span><span className="evidence-state">Not connected</span></div></div><div className="review-preparation-panel">
        <div className="review-preparation-heading"><div><span className="eyebrow">REVIEW PREPARATION</span><h3>Decision readiness</h3></div><span className="review-preparation-tag"><ShieldCheck size={14}/> Not assessed</span></div>
        <p>Use this workspace to organise evidence and outstanding questions. It does not calculate eligibility, risk or a lending decision.</p>
        <div className="review-readiness-grid">
          <div className="review-readiness-item"><span className="review-readiness-icon review-icon-blue"><FileSearch size={17}/></span><span><strong>Evidence review</strong><small>Secure document service not connected</small></span><b>Pending</b></div>
          <div className="review-readiness-item"><span className="review-readiness-icon review-icon-gold"><SlidersHorizontal size={17}/></span><span><strong>Policy checks</strong><small>Rules engine not configured</small></span><b>Pending</b></div>
          <div className="review-readiness-item"><span className="review-readiness-icon review-icon-violet"><Users size={17}/></span><span><strong>Second-person review</strong><small>Staff permissions not connected</small></span><b>Pending</b></div>
        </div>
      </div>
      <div className="workflow-preview-panel">
        <div className="detail-section-heading"><div><span className="eyebrow">WORKFLOW MAP</span><h3>Application journey</h3></div><span>Template preview</span></div>
        <div className="workflow-preview-rail">
          <div className="workflow-preview-step step-done"><i><CheckCircle2 size={13}/></i><span><strong>Submitted</strong><small>Application received</small></span></div>
          <div className="workflow-preview-step step-active"><i><Clock3 size={13}/></i><span><strong>{selected.stage}</strong><small>Selected case stage</small></span></div>
          <div className="workflow-preview-step"><i><FileCheck2 size={13}/></i><span><strong>Evidence review</strong><small>Requires secure workflow</small></span></div>
          <div className="workflow-preview-step"><i><CheckCircle2 size={13}/></i><span><strong>Outcome</strong><small>Protected decision process</small></span></div>
        </div>
        <div className="workflow-preview-foot"><ShieldCheck size={15}/><span>Stage order and completion remain illustrative until the workflow service is connected.</span></div>
      </div>
      <section className="customer-relationship-panel">
        <div className="customer-relationship-heading">
          <div><span className="eyebrow">CUSTOMER RELATIONSHIP</span><h3>Customer workspace</h3><p>A consolidated view of this sample customer's case context and service touchpoints.</p></div>
          <span className="customer-preview-chip"><Users size={13}/> Sample profile</span>
        </div>
        <div className="customer-profile-strip">
          <div className="customer-profile-avatar">{selected.customer.split(" ").map(part => part[0]).slice(0,2).join("").toUpperCase()}</div>
          <div className="customer-profile-main"><strong>{selected.customer}</strong><span>Customer reference · {selected.reference}</span><small>Illustrative account · no live identity record</small></div>
          <div className="customer-account-state"><span className="customer-state-dot"/><strong>Preview only</strong><small>Account status not verified</small></div>
        </div>
        <div className="customer-relationship-grid">
          <article className="customer-relationship-card">
            <span className="customer-card-icon customer-card-blue"><FileText size={17}/></span>
            <div><small>APPLICATION HISTORY</small><strong>1 sample application</strong><span>{selected.product} · {selected.reference}</span></div>
            <StatusPill status={selected.status}/>
          </article>
          <article className="customer-relationship-card">
            <span className="customer-card-icon customer-card-violet"><UserRound size={17}/></span>
            <div><small>CASE OWNERSHIP</small><strong>{selected.owner}</strong><span>Assignment service not connected</span></div>
            <span className="customer-mini-state">Illustrative</span>
          </article>
          <article className="customer-relationship-card">
            <span className="customer-card-icon customer-card-gold"><Workflow size={17}/></span>
            <div><small>CUSTOMER WORKFLOW</small><strong>{selected.stage}</strong><span>Current sample milestone</span></div>
            <span className="customer-mini-state">Not live</span>
          </article>
        </div>
        <div className="customer-history-grid">
          <section className="customer-history-block">
            <div className="customer-history-title"><div><span className="eyebrow">CASE ACTIVITY</span><h4>Application history</h4></div><span>Sample timeline</span></div>
            <div className="customer-activity-list">
              <div className="customer-activity-item"><i className="activity-complete"><CheckCircle2 size={13}/></i><span><strong>Application received</strong><small>{selected.updated} · Sample case created</small></span><b>Recorded</b></div>
              <div className="customer-activity-item"><i className="activity-current"><Clock3 size={13}/></i><span><strong>{selected.stage}</strong><small>Current stage shown in the case fixture</small></span><b>Current</b></div>
              <div className="customer-activity-item"><i><ArrowRight size={13}/></i><span><strong>Next workflow milestone</strong><small>To be defined by an authorized workflow service</small></span><b>Upcoming</b></div>
            </div>
          </section>
          <section className="customer-history-block">
            <div className="customer-history-title"><div><span className="eyebrow">SERVICE TOUCHPOINTS</span><h4>Communication history</h4></div><span>Illustrative</span></div>
            <div className="customer-communication-list">
              <div className="customer-communication-item"><span className="communication-icon"><Bell size={15}/></span><span><strong>Application status update</strong><small>Sample notification · no message was sent</small></span><time>—</time></div>
              <div className="customer-communication-item"><span className="communication-icon communication-gold"><FileText size={15}/></span><span><strong>Information request</strong><small>Example service event · delivery not connected</small></span><time>—</time></div>
              <div className="customer-communication-note"><ShieldCheck size={14}/> No email, SMS or in-app communication is sent from this preview.</div>
            </div>
          </section>
        </div>
      </section>
      <div className="detail-actions"><div><strong>Review controls</strong><small>Real decisions require authenticated staff, permissions and backend workflows.</small></div><button className="button-outline" onClick={() => onNotice("No decision was recorded. Approval and rejection controls will be enabled only after the protected underwriting API is implemented.")}>Decision controls unavailable</button></div></section>
    </div>
  </section>;
}



type WorkflowStage = { id: number; name: string; description: string; owner: string; customerAction: string; required: boolean; enabled: boolean };

function WorkflowDesigner({ onBack, onNotice }: { onBack: () => void; onNotice: (message: string) => void }) {
  const [template, setTemplate] = useState("standard");
  const [target, setTarget] = useState("global");
  const [selectedCustomer, setSelectedCustomer] = useState(reviewCases[0].id);
  const [newStage, setNewStage] = useState("");
  const [stages, setStages] = useState<WorkflowStage[]>([
    { id: 1, name: "Application submitted", description: "Capture the initial application and create a case record.", owner: "System", customerAction: "Review the application summary", required: true, enabled: true },
    { id: 2, name: "Initial completeness review", description: "Organise the submitted information and identify outstanding items.", owner: "Operations", customerAction: "No action currently required", required: true, enabled: true },
    { id: 3, name: "Document review", description: "Review requested evidence through an approved secure document service.", owner: "Verification team", customerAction: "Provide requested documents when securely enabled", required: true, enabled: true },
    { id: 4, name: "Verification", description: "Complete the configured identity and information verification process.", owner: "Verification team", customerAction: "Respond to any secure follow-up request", required: true, enabled: true },
    { id: 5, name: "Final review", description: "Route the case through the authorised review and approval process.", owner: "Authorised reviewer", customerAction: "Wait for a secure status update", required: true, enabled: true },
    { id: 6, name: "Outcome communicated", description: "Communicate the authorised outcome and next steps.", owner: "Operations", customerAction: "Read the secure notification", required: true, enabled: true }
  ]);
  const moveStage = (index: number, direction: -1 | 1) => setStages(current => {
    const next = [...current]; const destination = index + direction;
    if (destination < 0 || destination >= next.length) return current;
    [next[index], next[destination]] = [next[destination], next[index]];
    return next;
  });
  const updateStage = (id: number, patch: Partial<WorkflowStage>) => setStages(current => current.map(stage => stage.id === id ? { ...stage, ...patch } : stage));
  const addStage = () => {
    const name = newStage.trim();
    if (!name) return;
    setStages(current => [...current, { id: Math.max(0, ...current.map(stage => stage.id)) + 1, name, description: "Define the purpose and completion criteria for this stage.", owner: "Operations", customerAction: "Set the next customer action", required: false, enabled: true }]);
    setNewStage("");
  };
  const activeStages = stages.filter(stage => stage.enabled).length;
  const selectedRecord = reviewCases.find(item => item.id === selectedCustomer) ?? reviewCases[0];
  return <section className="operations-page workflow-designer-page">
    <div className="page-heading workflow-page-heading"><div><div className="eyebrow">OPERATIONS / PRODUCT & WORKFLOWS</div><h1>Design every step<br className="mobile-break"/> of the journey.</h1><p>Shape a clear, consistent application journey with configurable milestones and customer actions.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
    <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Local workflow preview</strong><p>Changes below exist only in this browser session. Publishing, assigning stages and changing real customer journeys require authenticated workflow services and an audit trail.</p></div></div>
    <div className="workflow-designer-hero">
      <div className="workflow-hero-copy"><span className="workflow-hero-kicker"><Sparkles size={13}/> WORKFLOW STUDIO</span><h2>One journey. Clear ownership.</h2><p>Build a transparent sequence for customers and operations teams, from application intake through the final communication.</p><div className="workflow-hero-stats"><span><strong>{stages.length}</strong><small>Total stages</small></span><span><strong>{activeStages}</strong><small>Enabled stages</small></span><span><strong>{stages.filter(stage => stage.required).length}</strong><small>Required stages</small></span></div></div>
      <div className="workflow-hero-art"><div className="workflow-orbit orbit-one"/><div className="workflow-orbit orbit-two"/><div className="workflow-hero-symbol"><Workflow size={42}/></div><span className="workflow-orbit-node node-one"><CheckCircle2 size={15}/></span><span className="workflow-orbit-node node-two"><Clock3 size={15}/></span><span className="workflow-orbit-node node-three"><Users size={15}/></span></div>
    </div>
    <div className="workflow-config-grid">
      <section className="panel workflow-config-card"><div className="workflow-card-heading"><div><span className="eyebrow">01 / TEMPLATE</span><h3>Journey configuration</h3><p>Choose the workflow blueprint and who it applies to.</p></div><span className="workflow-heading-icon"><SlidersHorizontal size={18}/></span></div>
        <label className="workflow-field-label" htmlFor="workflow-template">Workflow template</label><select id="workflow-template" className="workflow-select" value={template} onChange={event => setTemplate(event.target.value)}><option value="standard">Standard loan application</option><option value="business">Business finance journey</option><option value="property">Property finance journey</option><option value="vehicle">Vehicle finance journey</option></select>
        <label className="workflow-field-label" htmlFor="workflow-target">Apply configuration to</label><select id="workflow-target" className="workflow-select" value={target} onChange={event => setTarget(event.target.value)}><option value="global">Global template · future applications</option><option value="customer">One customer · sample override</option></select>
        {target === "customer" && <><label className="workflow-field-label" htmlFor="workflow-customer">Sample customer</label><select id="workflow-customer" className="workflow-select" value={selectedCustomer} onChange={event => setSelectedCustomer(event.target.value)}>{reviewCases.map(item => <option key={item.id} value={item.id}>{item.customer} · {item.reference}</option>)}</select><div className="workflow-customer-preview"><Users size={16}/><span><strong>{selectedRecord.customer}</strong><small>{selectedRecord.product} · {selectedRecord.stage}</small></span></div></>}
        <div className="workflow-config-note"><ShieldCheck size={15}/><span>{target === "global" ? "Global templates should be versioned and reviewed before future rollout." : "This selection is a visual customer override example. No customer record is modified."}</span></div>
      </section>
      <section className="panel workflow-config-card workflow-next-action-card"><div className="workflow-card-heading"><div><span className="eyebrow">02 / CUSTOMER EXPERIENCE</span><h3>Next-action principles</h3><p>Keep every milestone understandable and actionable.</p></div><span className="workflow-heading-icon workflow-heading-violet"><ListChecks size={18}/></span></div>
        <div className="workflow-principle-row"><span className="workflow-principle-icon principle-blue"><CheckCircle2 size={16}/></span><span><strong>Clear completion criteria</strong><small>Every stage needs an owner and a defined exit condition.</small></span></div>
        <div className="workflow-principle-row"><span className="workflow-principle-icon principle-gold"><Bell size={16}/></span><span><strong>One next action at a time</strong><small>Show customers the most important pending task, not a confusing checklist.</small></span></div>
        <div className="workflow-principle-row"><span className="workflow-principle-icon principle-green"><ShieldCheck size={16}/></span><span><strong>Controlled stage transitions</strong><small>Require authorised roles, evidence and an auditable event.</small></span></div>
      </section>
    </div>
    <section className="panel workflow-stage-editor">
      <div className="workflow-stage-editor-heading"><div><span className="eyebrow">03 / STAGE BUILDER</span><h3>Application journey stages</h3><p>Reorder milestones, define ownership and preview the customer-facing next action.</p></div><span className="workflow-stage-count">{activeStages} active / {stages.length}</span></div>
      <div className="workflow-stage-rail">{stages.filter(stage => stage.enabled).map((stage,index) => <span key={stage.id} className={index === 0 ? "workflow-rail-dot first" : "workflow-rail-dot"}>{index + 1}</span>)}</div>
      <div className="workflow-stage-list">{stages.map((stage,index) => <article className={stage.enabled ? "workflow-stage-card" : "workflow-stage-card stage-disabled"} key={stage.id}>
        <div className="workflow-stage-order"><span>{String(index + 1).padStart(2,"0")}</span><div><button aria-label={`Move ${stage.name} up`} disabled={index === 0} onClick={() => moveStage(index,-1)}><ChevronUp size={15}/></button><button aria-label={`Move ${stage.name} down`} disabled={index === stages.length - 1} onClick={() => moveStage(index,1)}><ChevronDownIcon size={15}/></button></div></div>
        <div className="workflow-stage-main"><div className="workflow-stage-title-row"><strong>{stage.name}</strong><span className={stage.required ? "workflow-required-tag" : "workflow-optional-tag"}>{stage.required ? "Required" : "Optional"}</span></div><p>{stage.description}</p><div className="workflow-stage-meta"><span><UserRound size={12}/> {stage.owner}</span><span><ListChecks size={12}/> Customer action defined</span></div><div className="workflow-stage-action"><small>NEXT CUSTOMER ACTION</small><strong>{stage.customerAction}</strong></div></div>
        <div className="workflow-stage-controls"><label className="workflow-toggle"><input type="checkbox" checked={stage.enabled} onChange={event => updateStage(stage.id,{enabled:event.target.checked})}/><span/>{stage.enabled ? "Enabled" : "Paused"}</label><button className="workflow-stage-option" onClick={() => updateStage(stage.id,{required:!stage.required})}>{stage.required ? "Make optional" : "Make required"}</button></div>
      </article>)}</div>
      <div className="workflow-add-stage-row"><div><strong>Add a milestone</strong><small>Create a custom step in this local preview.</small></div><div className="workflow-add-stage-control"><input value={newStage} onChange={event => setNewStage(event.target.value)} onKeyDown={event => { if (event.key === "Enter") addStage(); }} placeholder="e.g. Additional review" aria-label="New workflow stage name"/><button onClick={addStage} disabled={!newStage.trim()}><Plus size={15}/> Add stage</button></div></div>
    </section>
    <div className="workflow-footer-actions"><div><ShieldCheck size={16}/><span><strong>Draft preview only</strong><small>No workflow is published and no customer status is changed.</small></span></div><button onClick={() => onNotice("Workflow preview is ready for review. Publishing is disabled until authenticated permissions, versioning and audit services are implemented.")}><Save size={15}/> Review draft</button></div>
  </section>;
}



type EvidenceStatus = "Needs review" | "Requested" | "In review" | "Verified" | "Not provided";
type EvidenceRecord = { id: string; caseRef: string; customer: string; category: string; description: string; status: EvidenceStatus; priority: "Standard" | "Priority"; received: string; owner: string };

const evidenceFixtures: EvidenceRecord[] = [
  { id:"EV-2041",caseRef:reviewCases[0].reference,customer:reviewCases[0].customer,category:"Identity document",description:"Identity evidence placeholder · no file attached",status:"Needs review",priority:"Priority",received:"Sample queue",owner:"Verification team" },
  { id:"EV-2042",caseRef:reviewCases[0].reference,customer:reviewCases[0].customer,category:"Proof of address",description:"Address evidence placeholder · no file attached",status:"Requested",priority:"Standard",received:"Sample queue",owner:"Customer action" },
  { id:"EV-2043",caseRef:reviewCases[1].reference,customer:reviewCases[1].customer,category:"Income evidence",description:"Income evidence placeholder · no file attached",status:"In review",priority:"Standard",received:"Sample queue",owner:"Operations" },
  { id:"EV-2044",caseRef:reviewCases[2].reference,customer:reviewCases[2].customer,category:"Business registration",description:"Business registration placeholder · no file attached",status:"Needs review",priority:"Priority",received:"Sample queue",owner:"Verification team" },
  { id:"EV-2045",caseRef:reviewCases[3].reference,customer:reviewCases[3].customer,category:"Bank statement",description:"Financial evidence placeholder · no file attached",status:"Not provided",priority:"Standard",received:"Sample queue",owner:"Customer action" },
  { id:"EV-2046",caseRef:reviewCases[3].reference,customer:reviewCases[3].customer,category:"Property document",description:"Property evidence placeholder · no file attached",status:"Verified",priority:"Standard",received:"Sample queue",owner:"Operations" }
];

function DocumentOversight({ onBack, onNotice }: { onBack: () => void; onNotice: (message: string) => void }) {
  const [filter,setFilter] = useState<"All" | EvidenceStatus>("All");
  const [query,setQuery] = useState("");
  const [selectedId,setSelectedId] = useState(evidenceFixtures[0].id);
  const [activeTab,setActiveTab] = useState<"overview" | "checklist" | "security">("overview");
  const records = evidenceFixtures.filter(record => (filter === "All" || record.status === filter) && [record.id,record.customer,record.caseRef,record.category].join(" ").toLowerCase().includes(query.toLowerCase()));
  const selected = evidenceFixtures.find(record => record.id === selectedId) ?? evidenceFixtures[0];
  const count = (status: EvidenceStatus) => evidenceFixtures.filter(record => record.status === status).length;
  return <section className="operations-page document-oversight-page">
    <div className="page-heading document-heading"><div><div className="eyebrow">OPERATIONS / DOCUMENTS & COMPLIANCE</div><h1>Evidence, organised<br className="mobile-break"/> with confidence.</h1><p>A central workspace for evidence requests, review readiness and verification controls.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
    <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Secure document services are not connected</strong><p>This is a visual demonstration using fictional metadata only. No document files can be uploaded, viewed, scanned, stored or verified here. Never enter real identity or financial documents.</p></div></div>
    <div className="evidence-overview-grid">
      <div className="evidence-metric-card evidence-metric-total"><span className="evidence-metric-icon"><FilesIcon/></span><small>Evidence items</small><strong>{evidenceFixtures.length.toString().padStart(2,"0")}</strong><span>Illustrative records</span></div>
      <div className="evidence-metric-card evidence-metric-review"><span className="evidence-metric-icon"><Clock3 size={17}/></span><small>Needs review</small><strong>{count("Needs review").toString().padStart(2,"0")}</strong><span>Sample review queue</span></div>
      <div className="evidence-metric-card evidence-metric-request"><span className="evidence-metric-icon"><Bell size={17}/></span><small>Requested</small><strong>{count("Requested").toString().padStart(2,"0")}</strong><span>Customer action pending</span></div>
      <div className="evidence-metric-card evidence-metric-verified"><span className="evidence-metric-icon"><ShieldCheck size={17}/></span><small>Verified</small><strong>{count("Verified").toString().padStart(2,"0")}</strong><span>Fixture status only</span></div>
    </div>
    <section className="evidence-security-banner"><div className="evidence-security-icon"><LockKeyholeIcon/></div><div><strong>Privacy-first evidence handling</strong><p>Production document handling requires encrypted storage, strict case-level permissions, malware scanning, retention controls, secure previews and tamper-evident audit logs.</p></div><span className="evidence-security-tag">Not configured</span></section>
    <div className="evidence-workspace">
      <section className="panel evidence-queue-panel">
        <div className="evidence-queue-heading"><div><span className="eyebrow">EVIDENCE INTAKE</span><h2>Review queue</h2></div><span className="quiet-tag">{records.length} items</span></div>
        <label className="search-box"><Search size={15}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search case, customer or evidence" aria-label="Search evidence records"/></label>
        <div className="evidence-filter-row"><Filter size={14}/><select value={filter} onChange={event=>setFilter(event.target.value as "All" | EvidenceStatus)} aria-label="Filter evidence status"><option value="All">All statuses</option><option>Needs review</option><option>Requested</option><option>In review</option><option>Verified</option><option>Not provided</option></select></div>
        <div className="evidence-queue-list">{records.map(record=><button key={record.id} className={selectedId===record.id ? "evidence-queue-item evidence-queue-selected" : "evidence-queue-item"} onClick={()=>setSelectedId(record.id)}><span className="evidence-file-icon"><FileText size={17}/></span><span className="evidence-queue-copy"><strong>{record.category}</strong><small>{record.customer} · {record.caseRef}</small><em>{record.id} · {record.description}</em></span><span className={"evidence-status evidence-status-"+record.status.toLowerCase().replaceAll(" ","-")}>{record.status}</span></button>)}{records.length===0&&<div className="empty-state"><Search size={21}/><strong>No matching evidence</strong><span>Adjust the search or status filter.</span></div>}</div>
        <div className="evidence-queue-foot"><ShieldCheck size={14}/> Metadata-only sample queue. No files are present.</div>
      </section>
      <section className="panel evidence-detail-panel">
        <div className="evidence-detail-top"><div><span className="eyebrow">EVIDENCE RECORD</span><h2>{selected.category}</h2><span>{selected.id} · {selected.caseRef}</span></div><span className={"evidence-status evidence-status-"+selected.status.toLowerCase().replaceAll(" ","-")}>{selected.status}</span></div>
        <div className="evidence-tabs" role="tablist" aria-label="Evidence detail sections"><button role="tab" aria-selected={activeTab==="overview"} className={activeTab==="overview"?"active":""} onClick={()=>setActiveTab("overview")}>Overview</button><button role="tab" aria-selected={activeTab==="checklist"} className={activeTab==="checklist"?"active":""} onClick={()=>setActiveTab("checklist")}>Review checklist</button><button role="tab" aria-selected={activeTab==="security"} className={activeTab==="security"?"active":""} onClick={()=>setActiveTab("security")}>Security</button></div>
        {activeTab==="overview"&&<div className="evidence-detail-content"><div className="evidence-placeholder-preview"><div className="evidence-preview-glow"><FileSearch size={34}/></div><strong>No document attached</strong><span>This record contains sample metadata only.</span><small>Secure preview unavailable</small></div><div className="evidence-detail-facts"><div><small>CUSTOMER</small><strong>{selected.customer}</strong></div><div><small>CASE REFERENCE</small><strong>{selected.caseRef}</strong></div><div><small>ASSIGNED QUEUE</small><strong>{selected.owner}</strong></div><div><small>PRIORITY</small><strong>{selected.priority}</strong></div><div><small>RECEIVED</small><strong>{selected.received}</strong></div><div><small>FILE STATE</small><strong>No file attached</strong></div></div></div>}
        {activeTab==="checklist"&&<div className="evidence-checklist-content"><div className="evidence-checklist-intro"><ListChecks size={18}/><span><strong>Reviewer checklist</strong><small>Illustrative review controls. No verification is performed.</small></span></div>{["Confirm document category matches the request","Check image clarity and completeness","Compare key fields against the authorised case record","Confirm document validity and expiry where applicable","Record reviewer, reason and evidence version"].map((item,index)=><div className="evidence-check-item" key={item}><span>{String(index+1).padStart(2,"0")}</span><strong>{item}</strong><b>Not assessed</b></div>)}<div className="evidence-checklist-note"><ShieldCheck size={14}/> A real review requires authorised access to the original file and a documented verification standard.</div></div>}
        {activeTab==="security"&&<div className="evidence-security-content">{[{title:"Encrypted object storage",detail:"Private storage, encryption at rest and managed key rotation."},{title:"Malware and file validation",detail:"Quarantine, content-type validation and safe file processing."},{title:"Access and download controls",detail:"Case-scoped permissions, short-lived access and download audit."},{title:"Retention and deletion",detail:"Document-specific retention schedules and verified deletion."},{title:"Immutable audit trail",detail:"Record every view, export, status change and reviewer decision."}].map(item=><div className="evidence-security-item" key={item.title}><span><ShieldCheck size={15}/></span><div><strong>{item.title}</strong><small>{item.detail}</small></div><b>Not configured</b></div>)}</div>}
        <div className="evidence-detail-actions"><div><strong>Review actions unavailable</strong><small>Live verification requires protected services and reviewer permissions.</small></div><button onClick={()=>onNotice("Evidence status changes are disabled in this preview. A live implementation must record reviewer identity, evidence version, reason and audit event.")}><ShieldCheck size={14}/> Verification disabled</button></div>
      </section>
    </div>
    <section className="evidence-category-panel"><div><span className="eyebrow">SUPPORTED EVIDENCE CATEGORIES</span><h3>One organised evidence catalogue</h3><p>Document types can be configured by loan product, country and workflow policy.</p></div><div className="evidence-category-grid">{[{name:"Identity",detail:"Passport, national ID, driving licence",icon:<UserRound size={17}/>},{name:"Address",detail:"Utility or official address evidence",icon:<Home size={17}/>},{name:"Income",detail:"Income, employment or business evidence",icon:<Banknote size={17}/>},{name:"Business",detail:"Registration and ownership records",icon:<BriefcaseBusiness size={17}/>},{name:"Property",detail:"Title, valuation and insurance records",icon:<Landmark size={17}/>},{name:"Financial",detail:"Bank statements and financial records",icon:<WalletCards size={17}/>},{name:"Vehicle",detail:"Ownership and insurance records",icon:<FileCheck2 size={17}/>},{name:"Compliance",detail:"Additional clearance and review evidence",icon:<ShieldCheck size={17}/>}].map(item=><article className="evidence-category-tile" key={item.name}><span>{item.icon}</span><div><strong>{item.name}</strong><small>{item.detail}</small></div></article>)}</div></section>
  </section>;
}

function FilesIcon() { return <FileText size={17}/>; }
function LockKeyholeIcon() { return <ShieldCheck size={18}/>; }



type StaffRole = "Administrator" | "Operations manager" | "Case reviewer" | "Verification specialist" | "Read-only analyst";
type StaffStatus = "Active" | "Invited" | "Suspended";
type StaffMember = { id:string; name:string; email:string; team:string; role:StaffRole; status:StaffStatus; initials:string; lastActive:string; location:string };

const staffFixtures:StaffMember[] = [
  {id:"ST-001",name:"Maya Johnson",email:"maya.johnson@example.test",team:"Operations",role:"Administrator",status:"Active",initials:"MJ",lastActive:"Today · 09:24",location:"Global operations"},
  {id:"ST-002",name:"Ethan Williams",email:"ethan.williams@example.test",team:"Underwriting",role:"Operations manager",status:"Active",initials:"EW",lastActive:"Today · 08:52",location:"Regional team"},
  {id:"ST-003",name:"Zara Okonkwo",email:"zara.okonkwo@example.test",team:"Verification",role:"Verification specialist",status:"Active",initials:"ZO",lastActive:"Yesterday · 16:40",location:"Regional team"},
  {id:"ST-004",name:"Noah Mensah",email:"noah.mensah@example.test",team:"Case review",role:"Case reviewer",status:"Active",initials:"NM",lastActive:"Yesterday · 15:12",location:"Regional team"},
  {id:"ST-005",name:"Ava Patel",email:"ava.patel@example.test",team:"Analytics",role:"Read-only analyst",status:"Invited",initials:"AP",lastActive:"Invitation pending",location:"Global operations"},
  {id:"ST-006",name:"Liam Carter",email:"liam.carter@example.test",team:"Case review",role:"Case reviewer",status:"Suspended",initials:"LC",lastActive:"Access paused",location:"Regional team"}
];

const roleDescriptions:Record<StaffRole,string> = {
  "Administrator":"Platform configuration and access governance in the proposed permission model.",
  "Operations manager":"Team oversight, case allocation and operational workflow supervision.",
  "Case reviewer":"Assigned application review and evidence checklist access.",
  "Verification specialist":"Evidence verification workspace and verification task access.",
  "Read-only analyst":"Read-only access to approved operational reporting."
};
const permissionRows = [
  {group:"CASE MANAGEMENT",items:[["View assigned cases","Case Reviewer","Operations Manager"],["Assign and reassign cases","Operations Manager"],["Edit case workflow","Operations Manager","Administrator"],["Close operational cases","Operations Manager","Administrator"]]},
  {group:"DOCUMENTS & VERIFICATION",items:[["View assigned evidence","Case Reviewer","Verification Specialist","Operations Manager"],["Record verification outcome","Verification Specialist"],["Configure evidence requirements","Operations Manager","Administrator"]]},
  {group:"PEOPLE & GOVERNANCE",items:[["View staff directory","Read-only Analyst","Case Reviewer","Verification Specialist","Operations Manager","Administrator"],["Manage staff roles","Administrator"],["View audit events","Operations Manager","Administrator"],["Manage platform settings","Administrator"]]}
] as const;

function StaffRolesWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
  const [members]=useState(staffFixtures);
  const [selectedId,setSelectedId]=useState(staffFixtures[0].id);
  const [query,setQuery]=useState("");
  const [team,setTeam]=useState("All teams");
  const [activeTab,setActiveTab]=useState<"profile"|"permissions"|"activity">("profile");
  const [roleDraft,setRoleDraft]=useState<StaffRole>(staffFixtures[0].role);
  const teams=["All teams",...Array.from(new Set(staffFixtures.map(item=>item.team)))];
  const visible=members.filter(item=>(team==="All teams"||item.team===team)&&[item.name,item.email,item.role,item.team,item.id].join(" ").toLowerCase().includes(query.toLowerCase()));
  const selected=members.find(item=>item.id===selectedId)??members[0];
  const activeCount=members.filter(item=>item.status==="Active").length;
  const inviteCount=members.filter(item=>item.status==="Invited").length;
  const suspendedCount=members.filter(item=>item.status==="Suspended").length;
  const selectMember=(item:StaffMember)=>{setSelectedId(item.id);setRoleDraft(item.role);setActiveTab("profile");};
  const saveDraft=()=>onNotice("Role changes are preview-only. A production role update must require an authorised administrator, step-up authentication, approval policy and an immutable audit event.");
  const toggleStatus=()=>onNotice("Staff access changes are disabled in this preview. Suspension and reactivation must be performed by an authorised identity provider and recorded in the audit trail.");
  return <section className="operations-page staff-roles-page">
    <div className="page-heading staff-heading"><div><div className="eyebrow">GOVERNANCE / PEOPLE & ACCESS</div><h1>Clear ownership.<br className="mobile-break"/> Controlled access.</h1><p>Organise teams, define responsibilities and review the proposed permission structure.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
    <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Illustrative staff directory — no live access is controlled here</strong><p>All people and roles are fictional sample records. Role edits, invitations, suspensions and permission changes are not sent to an identity provider or applied to real accounts.</p></div></div>
    <div className="staff-metric-grid">
      <article className="staff-metric-card"><span className="staff-metric-icon staff-icon-blue"><Users size={17}/></span><small>Team members</small><strong>{members.length.toString().padStart(2,"0")}</strong><em>Sample directory</em></article>
      <article className="staff-metric-card"><span className="staff-metric-icon staff-icon-green"><CheckCircle2 size={17}/></span><small>Active access</small><strong>{activeCount.toString().padStart(2,"0")}</strong><em>Illustrative status</em></article>
      <article className="staff-metric-card"><span className="staff-metric-icon staff-icon-violet"><Clock3 size={17}/></span><small>Invitations</small><strong>{inviteCount.toString().padStart(2,"0")}</strong><em>Not actually sent</em></article>
      <article className="staff-metric-card"><span className="staff-metric-icon staff-icon-amber"><ShieldCheck size={17}/></span><small>Suspended</small><strong>{suspendedCount.toString().padStart(2,"0")}</strong><em>Sample state only</em></article>
    </div>
    <div className="staff-workspace-grid">
      <section className="panel staff-directory-panel">
        <div className="staff-panel-heading"><div><span className="eyebrow">PEOPLE DIRECTORY</span><h2>Staff & teams</h2></div><span className="quiet-tag">{visible.length} shown</span></div>
        <label className="search-box"><Search size={15}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search staff, team or role" aria-label="Search staff directory"/></label>
        <div className="staff-team-filter"><Filter size={14}/><select value={team} onChange={event=>setTeam(event.target.value)} aria-label="Filter by team">{teams.map(item=><option key={item}>{item}</option>)}</select></div>
        <div className="staff-member-list">{visible.map(item=><button key={item.id} className={selectedId===item.id?"staff-member-row staff-member-selected":"staff-member-row"} onClick={()=>selectMember(item)}><span className="staff-avatar">{item.initials}</span><span className="staff-member-copy"><strong>{item.name}</strong><small>{item.role}</small><em>{item.team}</em></span><span className={"staff-status staff-status-"+item.status.toLowerCase()}>{item.status}</span></button>)}{visible.length===0&&<div className="empty-state"><Search size={20}/><strong>No staff found</strong><span>Try a different search or team.</span></div>}</div>
        <div className="staff-directory-footer"><ShieldCheck size={14}/> Sample identities only · no invitations or access changes</div>
      </section>
      <section className="panel staff-profile-panel">
        <div className="staff-profile-top"><div className="staff-profile-avatar">{selected.initials}</div><div className="staff-profile-heading"><span className="eyebrow">STAFF PROFILE · {selected.id}</span><h2>{selected.name}</h2><span>{selected.email}</span></div><span className={"staff-status staff-status-"+selected.status.toLowerCase()}>{selected.status}</span></div>
        <div className="staff-tabs" role="tablist" aria-label="Staff profile sections"><button role="tab" aria-selected={activeTab==="profile"} className={activeTab==="profile"?"active":""} onClick={()=>setActiveTab("profile")}>Profile</button><button role="tab" aria-selected={activeTab==="permissions"} className={activeTab==="permissions"?"active":""} onClick={()=>setActiveTab("permissions")}>Role & permissions</button><button role="tab" aria-selected={activeTab==="activity"} className={activeTab==="activity"?"active":""} onClick={()=>setActiveTab("activity")}>Activity</button></div>
        {activeTab==="profile"&&<div className="staff-profile-content"><div className="staff-info-grid"><div><small>TEAM</small><strong>{selected.team}</strong></div><div><small>WORKSPACE</small><strong>{selected.location}</strong></div><div><small>LAST ACTIVITY</small><strong>{selected.lastActive}</strong></div><div><small>ACCOUNT STATUS</small><strong>{selected.status}</strong></div></div><div className="staff-role-editor"><div><span className="eyebrow">ASSIGNED ROLE · PREVIEW</span><strong>Role assignment</strong><p>{roleDescriptions[roleDraft]}</p></div><select value={roleDraft} onChange={event=>setRoleDraft(event.target.value as StaffRole)} aria-label="Preview role assignment">{(["Administrator","Operations manager","Case reviewer","Verification specialist","Read-only analyst"] as StaffRole[]).map(role=><option key={role}>{role}</option>)}</select><button onClick={saveDraft}><Save size={14}/> Review role change</button></div><div className="staff-action-row"><div><strong>Account access</strong><small>Access controls are not connected to this preview.</small></div><button onClick={toggleStatus}><ShieldCheck size={14}/> Access control disabled</button></div></div>}
        {activeTab==="permissions"&&<div className="staff-permission-content"><div className="staff-permission-intro"><KeyRound size={18}/><div><strong>Role-based access model</strong><small>Proposed permissions for the selected role: {selected.role}</small></div></div>{permissionRows.map(group=><div className="staff-permission-group" key={group.group}><h3>{group.group}</h3>{group.items.map(item=>{const granted=item.slice(1).some(role=>role.toLowerCase().replaceAll(" ","")===selected.role.toLowerCase().replaceAll(" ",""));return <div className="staff-permission-row" key={item[0]}><span>{item[0]}</span><b className={granted?"permission-included":"permission-restricted"}>{granted?"Included in role":"Not assigned"}</b></div>;})}</div>)}<div className="staff-permission-note"><ShieldCheck size={14}/> Apply least-privilege access, explicit deny rules and server-side checks on every protected operation.</div></div>}
        {activeTab==="activity"&&<div className="staff-activity-content"><div className="staff-activity-empty"><Activity size={23}/><strong>No connected activity feed</strong><span>Sample last-activity information is shown in the profile. Sign-in and administrative events require an identity provider and audit service.</span></div><div className="staff-audit-requirements"><strong>Production audit requirements</strong><small>Actor · action · target · timestamp · source · outcome · reason · correlation ID</small></div></div>}
      </section>
    </div>
    <section className="staff-governance-panel"><div className="staff-governance-heading"><div><span className="eyebrow">ACCESS GOVERNANCE</span><h3>Design controls before granting access</h3><p>A clear baseline for secure staff administration.</p></div><span className="staff-governance-badge">Policy blueprint</span></div><div className="staff-governance-grid">{[{title:"Least privilege",detail:"Grant only the minimum access required for a staff member's assigned duties.",icon:<ShieldCheck size={17}/>},{title:"Separation of duties",detail:"Separate application review, verification and final approval responsibilities.",icon:<Users size={17}/>},{title:"Step-up authentication",detail:"Require stronger authentication for sensitive administration and access changes.",icon:<KeyRound size={17}/>},{title:"Periodic access review",detail:"Review roles regularly and promptly remove access that is no longer required.",icon:<Clock3 size={17}/>},{title:"Auditable changes",detail:"Record who changed access, what changed, when and why.",icon:<FileCheck2 size={17}/>},{title:"Scoped assignments",detail:"Limit case and evidence access to authorised teams and assigned work.",icon:<BriefcaseBusiness size={17}/>}].map(item=><article className="staff-governance-tile" key={item.title}><span>{item.icon}</span><div><strong>{item.title}</strong><small>{item.detail}</small></div></article>)}</div></section>
  </section>;
}


type MessageChannel = "In-app" | "Email" | "SMS";
type MessageStatus = "Delivered" | "Queued" | "Needs attention";
type MessageRecord = {id:string;title:string;channel:MessageChannel;recipient:string;category:string;priority:"Standard"|"Important"|"Urgent";status:MessageStatus;time:string;preview:string;event:string;reference:string};
const messageFixtures: MessageRecord[] = [
  {id:"MSG-2048",title:"Application update available",channel:"In-app",recipient:"Sample customer · SC-1042",category:"Application progress",priority:"Important",status:"Delivered",time:"Today · 10:42",preview:"There is a new update in your illustrative application timeline. Open your customer workspace to review the next step.",event:"Application stage changed",reference:"APP-DEMO-1042"},
  {id:"MSG-2047",title:"Document checklist reminder",channel:"Email",recipient:"Sample customer · SC-1088",category:"Document reminders",priority:"Standard",status:"Queued",time:"Today · 10:18",preview:"Your sample document checklist has been updated. Review the listed requirements in the demonstration workspace.",event:"Requirement reminder",reference:"APP-DEMO-1088"},
  {id:"MSG-2046",title:"Verification review assigned",channel:"In-app",recipient:"Sample staff · Operations",category:"Staff activity",priority:"Standard",status:"Delivered",time:"Today · 09:56",preview:"A fictional verification case has been assigned to the sample operations queue for review.",event:"Case assignment",reference:"CASE-DEMO-2206"},
  {id:"MSG-2045",title:"Welcome to Northline",channel:"Email",recipient:"Sample customer · SC-1042",category:"Account updates",priority:"Standard",status:"Delivered",time:"Yesterday · 16:24",preview:"Welcome to the Northline product preview. Explore the sample dashboard and learn how the customer workspace is organised.",event:"Preview onboarding",reference:"USER-DEMO-1042"},
  {id:"MSG-2044",title:"Service notice preview",channel:"SMS",recipient:"Masked sample destination",category:"Service notices",priority:"Urgent",status:"Needs attention",time:"Yesterday · 15:02",preview:"This is a sample service notice. No phone number is stored and no SMS has been sent.",event:"Provider delivery simulation",reference:"NOTICE-DEMO-008"},
  {id:"MSG-2043",title:"Case review completed",channel:"In-app",recipient:"Sample staff · Case review",category:"Staff activity",priority:"Standard",status:"Delivered",time:"Yesterday · 11:35",preview:"The illustrative case review checklist has been marked complete in this local preview.",event:"Review milestone",reference:"CASE-DEMO-2191"}
];
const messageTemplates = [
  {name:"Application received",category:"Application progress",channels:"In-app · Email",purpose:"Confirm receipt and explain where progress updates appear."},
  {name:"Next step required",category:"Customer action",channels:"In-app · Email · SMS",purpose:"Explain a pending action using clear, accessible language."},
  {name:"Document checklist reminder",category:"Document reminders",channels:"In-app · Email",purpose:"Remind customers to review outstanding requirements."},
  {name:"Verification status update",category:"Verification",channels:"In-app · Email",purpose:"Provide a neutral update when a review milestone changes."},
  {name:"Case assigned to reviewer",category:"Staff activity",channels:"In-app · Email",purpose:"Notify an authorised team about a sample case assignment."},
  {name:"Service maintenance notice",category:"Service notices",channels:"In-app · Email · SMS",purpose:"Share service availability information and support guidance."}
];
function CommunicationsWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
  const [activeTab,setActiveTab]=useState<"messages"|"templates"|"preferences">("messages");
  const [channel,setChannel]=useState<"All"|"In-app"|"Email"|"SMS">("All");
  const [status,setStatus]=useState<"All"|MessageStatus>("All");
  const [query,setQuery]=useState("");
  const [selectedId,setSelectedId]=useState(messageFixtures[0].id);
  const [enabledChannels,setEnabledChannels]=useState<Record<MessageChannel,boolean>>({"In-app":true,Email:true,SMS:false});
  const [enabledCategories,setEnabledCategories]=useState<Record<string,boolean>>({"Application progress":true,"Document reminders":true,"Account updates":true,"Service notices":true,"Staff activity":true});
  const [templateQuery,setTemplateQuery]=useState("");
  const selected=messageFixtures.find(item=>item.id===selectedId)??messageFixtures[0];
  const visible=messageFixtures.filter(item=>(channel==="All"||item.channel===channel)&&(status==="All"||item.status===status)&&[item.id,item.title,item.recipient,item.category,item.reference].join(" ").toLowerCase().includes(query.toLowerCase()));
  const deliveredCount=messageFixtures.filter(item=>item.status==="Delivered").length;
  const queuedCount=messageFixtures.filter(item=>item.status==="Queued").length;
  const attentionCount=messageFixtures.filter(item=>item.status==="Needs attention").length;
  const templates=messageTemplates.filter(item=>[item.name,item.category,item.purpose,item.channels].join(" ").toLowerCase().includes(templateQuery.toLowerCase()));
  const previewAction=(action:string)=>onNotice(action+" is preview-only. No message is sent, scheduled, retried or published from this workspace.");
  const toggleChannel=(item:MessageChannel)=>setEnabledChannels(current=>({...current,[item]:!current[item]}));
  const toggleCategory=(item:string)=>setEnabledCategories(current=>({...current,[item]:!current[item]}));
  return <section className="operations-page communications-page">
    <div className="page-heading staff-heading"><div><div className="eyebrow">CUSTOMER EXPERIENCE / COMMUNICATIONS</div><h1>Every update, clearly connected.</h1><p>Review message activity, explore reusable templates and map communication preferences across channels.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
    <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Communication centre preview — outbound messaging is disabled</strong><p>All messages, recipients, delivery states and template content below are fictional. This workspace has no email, SMS or push provider connection.</p></div></div>
    <div className="communications-metrics">
      <article className="communications-metric"><span className="communications-metric-icon comm-blue"><MessageSquare size={17}/></span><small>Sample messages</small><strong>{messageFixtures.length.toString().padStart(2,"0")}</strong><em>Illustrative activity</em></article>
      <article className="communications-metric"><span className="communications-metric-icon comm-green"><CheckCircle2 size={17}/></span><small>Delivered</small><strong>{deliveredCount.toString().padStart(2,"0")}</strong><em>Simulated status only</em></article>
      <article className="communications-metric"><span className="communications-metric-icon comm-violet"><Clock3 size={17}/></span><small>Queued</small><strong>{queuedCount.toString().padStart(2,"0")}</strong><em>No live queue</em></article>
      <article className="communications-metric"><span className="communications-metric-icon comm-amber"><Bell size={17}/></span><small>Needs attention</small><strong>{attentionCount.toString().padStart(2,"0")}</strong><em>Sample exception</em></article>
    </div>
    <div className="communications-tabs" role="tablist" aria-label="Communication centre sections">
      <button role="tab" aria-selected={activeTab==="messages"} className={activeTab==="messages"?"active":""} onClick={()=>setActiveTab("messages")}><MessageSquare size={15}/> Message activity</button>
      <button role="tab" aria-selected={activeTab==="templates"} className={activeTab==="templates"?"active":""} onClick={()=>setActiveTab("templates")}><FileText size={15}/> Templates <span>{messageTemplates.length}</span></button>
      <button role="tab" aria-selected={activeTab==="preferences"} className={activeTab==="preferences"?"active":""} onClick={()=>setActiveTab("preferences")}><SlidersHorizontal size={15}/> Preferences & channels</button>
    </div>
    {activeTab==="messages"&&<div className="communications-workspace">
      <section className="panel communications-queue">
        <div className="communications-panel-heading"><div><span className="eyebrow">MESSAGE REGISTER</span><h2>Recent communication</h2></div><span className="quiet-tag">{visible.length} records</span></div>
        <label className="search-box"><Search size={15}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search messages or references" aria-label="Search messages"/></label>
        <div className="communications-filter-row"><label><Filter size={13}/><select value={channel} onChange={event=>setChannel(event.target.value as typeof channel)} aria-label="Filter by channel"><option>All</option><option>In-app</option><option>Email</option><option>SMS</option></select></label><label><SlidersHorizontal size={13}/><select value={status} onChange={event=>setStatus(event.target.value as typeof status)} aria-label="Filter by delivery status"><option>All</option><option>Delivered</option><option>Queued</option><option>Needs attention</option></select></label></div>
        <div className="communications-message-list">{visible.map(item=><button key={item.id} className={selectedId===item.id?"communications-message-row selected":"communications-message-row"} onClick={()=>setSelectedId(item.id)}><span className={"communications-channel-icon "+(item.channel==="Email"?"email":item.channel==="SMS"?"sms":"inapp")}>{item.channel==="Email"?<Mail size={15}/>:item.channel==="SMS"?<Smartphone size={15}/>:<Bell size={15}/>}</span><span className="communications-message-copy"><strong>{item.title}</strong><small>{item.recipient}</small><em>{item.id} · {item.time}</em></span><span className={"communications-status "+(item.status==="Delivered"?"delivered":item.status==="Queued"?"queued":"attention")}>{item.status}</span></button>)}{visible.length===0&&<div className="communications-empty"><Search size={19}/><strong>No matching messages</strong><span>Adjust the search or channel filters.</span></div>}</div>
        <div className="communications-queue-foot"><ShieldCheck size={14}/> Fictional event history · no provider connection</div>
      </section>
      <section className="panel communications-detail">
        <div className="communications-detail-heading"><div><span className="eyebrow">MESSAGE DETAIL · {selected.id}</span><h2>{selected.title}</h2><span>{selected.time} · {selected.channel}</span></div><span className={"communications-status "+(selected.status==="Delivered"?"delivered":selected.status==="Queued"?"queued":"attention")}>{selected.status}</span></div>
        <div className="communications-detail-body">
          <div className="communications-recipient"><span className="communications-recipient-avatar"><UserRound size={17}/></span><div><small>RECIPIENT</small><strong>{selected.recipient}</strong><em>Sample identity · destination not stored</em></div></div>
          <div className="communications-content-preview"><div><span>CONTENT PREVIEW</span><span className="preview-only-tag">DEMO COPY</span></div><p>{selected.preview}</p></div>
          <div className="communications-facts"><div><small>CATEGORY</small><strong>{selected.category}</strong></div><div><small>PRIORITY</small><strong>{selected.priority}</strong></div><div><small>TRIGGER EVENT</small><strong>{selected.event}</strong></div><div><small>REFERENCE</small><strong>{selected.reference}</strong></div></div>
          <div className="communications-timeline"><span className="eyebrow">EVENT TIMELINE</span><div><i className="timeline-dot complete"/><span><strong>Message event created</strong><small>{selected.time} · Sample event</small></span></div><div><i className={"timeline-dot "+(selected.status==="Delivered"?"complete":"pending")}/><span><strong>{selected.status==="Delivered"?"Delivery status recorded":selected.status==="Queued"?"Waiting in sample queue":"Provider attention required"}</strong><small>Illustrative state · not a provider receipt</small></span></div></div>
        </div>
        <div className="communications-detail-actions"><div><strong>Provider actions are unavailable</strong><small>Sending and retrying require verified consent and a connected provider.</small></div><button disabled><Send size={13}/> Send / retry disabled</button></div>
      </section>
    </div>}
    {activeTab==="templates"&&<section className="communications-template-panel panel">
      <div className="communications-panel-heading"><div><span className="eyebrow">MESSAGE LIBRARY</span><h2>Reusable communication templates</h2><p>Starter patterns for consistent, accessible customer and staff updates.</p></div><button className="communications-outline-button" onClick={()=>previewAction("Template creation") }><Plus size={14}/> New template preview</button></div>
      <label className="search-box"><Search size={15}/><input value={templateQuery} onChange={event=>setTemplateQuery(event.target.value)} placeholder="Search template library" aria-label="Search templates"/></label>
      <div className="communications-template-grid">{templates.map(item=><article className="communications-template-card" key={item.name}><div className="communications-template-top"><span><FileText size={16}/></span><small>{item.category}</small></div><h3>{item.name}</h3><p>{item.purpose}</p><div className="communications-template-channels">{item.channels.split(" · ").map(channelName=><span key={channelName}>{channelName}</span>)}</div><button onClick={()=>previewAction("Template editing")}><SlidersHorizontal size={13}/> Edit preview</button></article>)}{templates.length===0&&<div className="communications-empty"><Search size={19}/><strong>No matching templates</strong><span>Try another search phrase.</span></div>}</div>
      <div className="communications-template-foot"><ShieldCheck size={15}/> Production templates should be versioned, approved, localised and tested for accessibility before activation.</div>
    </section>}
    {activeTab==="preferences"&&<div className="communications-preferences">
      <section className="panel communications-preference-panel"><div className="communications-panel-heading"><div><span className="eyebrow">CHANNEL CONFIGURATION</span><h2>Available delivery channels</h2><p>Local preview toggles only; no provider is configured.</p></div><span className="quiet-tag">Preview</span></div>
        {(["In-app","Email","SMS"] as MessageChannel[]).map(item=><div className="communications-setting-row" key={item}><span className="communications-setting-icon">{item==="In-app"?<Bell size={16}/>:item==="Email"?<Mail size={16}/>:<Smartphone size={16}/>}</span><span><strong>{item}</strong><small>{item==="In-app"?"Notification centre and account activity":item==="Email"?"Transactional email delivery":"Text message delivery"}</small></span><button className={enabledChannels[item]?"communications-toggle enabled":"communications-toggle"} role="switch" aria-checked={enabledChannels[item]} onClick={()=>toggleChannel(item)}><i/></button></div>)}
      </section>
      <section className="panel communications-preference-panel"><div className="communications-panel-heading"><div><span className="eyebrow">EVENT PREFERENCES</span><h2>Notification categories</h2><p>Demonstration preferences held only in local component state.</p></div></div>
        {Object.keys(enabledCategories).map(item=><div className="communications-setting-row" key={item}><span className="communications-setting-icon category"><CheckCircle2 size={15}/></span><span><strong>{item}</strong><small>Sample event preference</small></span><button className={enabledCategories[item]?"communications-toggle enabled":"communications-toggle"} role="switch" aria-checked={enabledCategories[item]} onClick={()=>toggleCategory(item)}><i/></button></div>)}
      </section>
      <div className="communications-consent-note"><ShieldCheck size={18}/><div><strong>Consent and preference governance</strong><p>Before production use, record lawful communication purpose, channel-specific consent where required, opt-outs and suppression lists. Respect mandatory service notices separately from optional marketing preferences, and retain an auditable history of preference changes.</p></div></div>
    </div>}
    <section className="communications-production-panel"><div><span className="eyebrow">PRODUCTION READINESS</span><h3>Safe delivery needs more than a Send button.</h3><p>Connect an approved provider, verified sender identity, secure secrets vault and consent service before activating outbound communications.</p></div><div className="communications-requirement-grid"><span><ShieldCheck size={14}/> Consent & opt-out controls</span><span><KeyRound size={14}/> Encrypted provider credentials</span><span><Activity size={14}/> Rate limits & monitoring</span><span><ListChecks size={14}/> Idempotency & retry policy</span><span><FileCheck2 size={14}/> Immutable audit trail</span><span><Clock3 size={14}/> Dead-letter handling</span></div></section>
  </section>;
}


type AnalyticsPeriod = "30 days" | "90 days" | "12 months";
type AnalyticsTab = "overview" | "portfolio" | "operations";
const analyticsSeries: Record<AnalyticsPeriod,{labels:string[];applications:number[];approvals:number[];volume:number[]}> = {
  "30 days": {labels:["Wk 1","Wk 2","Wk 3","Wk 4"],applications:[42,58,51,76],approvals:[18,24,22,31],volume:[31,42,37,58]},
  "90 days": {labels:["Sep","Oct","Nov"],applications:[148,192,227],approvals:[61,79,94],volume:[108,139,166]},
  "12 months": {labels:["Dec","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov"],applications:[96,112,104,128,137,146,158,151,169,182,192,227],approvals:[39,45,42,52,57,61,65,63,71,75,79,94],volume:[70,82,76,94,101,108,116,111,124,132,139,166]}
};
const analyticsFunnel=[{label:"Applications started",value:1240,percent:100,color:"funnel-blue"},{label:"Applications submitted",value:912,percent:74,color:"funnel-indigo"},{label:"Completeness review passed",value:748,percent:60,color:"funnel-violet"},{label:"Verification completed",value:526,percent:42,color:"funnel-teal"},{label:"Final review reached",value:384,percent:31,color:"funnel-green"}];
const portfolioMix=[{label:"Personal finance",amount:"₦18.4m",share:34,color:"mix-blue"},{label:"Business finance",amount:"₦15.1m",share:28,color:"mix-violet"},{label:"Vehicle finance",amount:"₦10.3m",share:19,color:"mix-teal"},{label:"Property finance",amount:"₦7.6m",share:14,color:"mix-amber"},{label:"Education finance",amount:"₦2.7m",share:5,color:"mix-green"}];
function AnalyticsWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
  const [period,setPeriod]=useState<AnalyticsPeriod>("30 days");
  const [tab,setTab]=useState<AnalyticsTab>("overview");
  const [compare,setCompare]=useState(false);
  const series=analyticsSeries[period];
  const totalApplications=series.applications.reduce((sum,value)=>sum+value,0);
  const totalApprovals=series.approvals.reduce((sum,value)=>sum+value,0);
  const maxApplications=Math.max(...series.applications);
  const periodLabel=period==="30 days"?"vs previous 30 days":period==="90 days"?"vs previous 90 days":"vs previous 12 months";
  const formatCount=(value:number)=>Math.round(value).toLocaleString("en-NG");
  const reportAction=()=>onNotice("Report export is unavailable in this preview. Production exports must enforce role permissions, data minimisation, masking and an auditable download event.");
  return <section className="operations-page analytics-page">
    <div className="page-heading staff-heading"><div><div className="eyebrow">INSIGHTS / PORTFOLIO INTELLIGENCE</div><h1>See the whole portfolio.<br className="mobile-break"/> Understand every movement.</h1><p>Explore application performance, portfolio composition and operational signals through a unified analytics view.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
    <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Illustrative analytics — no live financial or customer data</strong><p>Every figure, chart and performance indicator is synthetic demonstration data. These views are not underwriting, credit scoring, financial advice or operational decisions.</p></div></div>
    <div className="analytics-toolbar"><div className="analytics-tabs" role="tablist" aria-label="Analytics sections"><button className={tab==="overview"?"active":""} role="tab" aria-selected={tab==="overview"} onClick={()=>setTab("overview")}>Portfolio overview</button><button className={tab==="portfolio"?"active":""} role="tab" aria-selected={tab==="portfolio"} onClick={()=>setTab("portfolio")}>Portfolio mix</button><button className={tab==="operations"?"active":""} role="tab" aria-selected={tab==="operations"} onClick={()=>setTab("operations")}>Operational insights</button></div><div className="analytics-toolbar-actions"><label className="analytics-period"><Clock3 size={14}/><select value={period} onChange={event=>setPeriod(event.target.value as AnalyticsPeriod)} aria-label="Analytics reporting period"><option>30 days</option><option>90 days</option><option>12 months</option></select></label><button className="analytics-export-button" onClick={reportAction}><FileText size={14}/> Export report</button></div></div>
    <div className="analytics-kpi-grid">
      <article className="analytics-kpi analytics-kpi-primary"><div className="analytics-kpi-top"><span>Applications received</span><span className="analytics-kpi-icon"><FileText size={16}/></span></div><strong>{formatCount(totalApplications)}</strong><div className="analytics-kpi-foot"><span className="analytics-trend positive"><ArrowDownRight size={13}/> 12.8%</span><small>{periodLabel}</small></div><div className="analytics-sparkline">{series.applications.map((value,index)=><i key={index} style={{height:(value/maxApplications*100)+"%"}}/>)}</div></article>
      <article className="analytics-kpi"><div className="analytics-kpi-top"><span>Review completions</span><span className="analytics-kpi-icon kpi-green"><CheckCircle2 size={16}/></span></div><strong>{formatCount(totalApprovals)}</strong><div className="analytics-kpi-foot"><span className="analytics-trend positive">+8.4%</span><small>{periodLabel}</small></div><div className="analytics-kpi-sub">Illustrative completed review milestones</div></article>
      <article className="analytics-kpi"><div className="analytics-kpi-top"><span>Sample portfolio value</span><span className="analytics-kpi-icon kpi-violet"><Banknote size={16}/></span></div><strong>₦54.1m</strong><div className="analytics-kpi-foot"><span className="analytics-trend positive">+6.2%</span><small>{periodLabel}</small></div><div className="analytics-kpi-sub">Synthetic principal value · not a ledger balance</div></article>
      <article className="analytics-kpi"><div className="analytics-kpi-top"><span>Average review time</span><span className="analytics-kpi-icon kpi-amber"><Clock3 size={16}/></span></div><strong>3.8 <small>days</small></strong><div className="analytics-kpi-foot"><span className="analytics-trend positive">−0.6 days</span><small>{periodLabel}</small></div><div className="analytics-kpi-sub">Fictional elapsed-time measure</div></article>
    </div>
    {tab==="overview"&&<div className="analytics-content-grid">
      <section className="panel analytics-chart-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">APPLICATION MOMENTUM</span><h2>Application activity</h2><p>Submitted applications and review completions across the selected period.</p></div><span className="analytics-legend"><i/> Applications <i className="legend-secondary"/> Reviews</span></div>
        <div className="analytics-chart-summary"><strong>{formatCount(totalApplications)}</strong><span>Applications in selected period</span></div>
        <div className="analytics-bar-chart" role="img" aria-label={"Illustrative application and review activity for "+period}><div className="analytics-y-axis"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><div className="analytics-chart-area"><div className="analytics-grid-lines"><i/><i/><i/><i/><i/></div><div className="analytics-bars">{series.applications.map((value,index)=><div className="analytics-bar-group" key={series.labels[index]}><div className="analytics-bar-pair"><i className="analytics-bar-main" style={{height:(value/maxApplications*100)+"%"}} title={"Applications: "+value}/><i className="analytics-bar-secondary" style={{height:(series.approvals[index]/maxApplications*100)+"%"}} title={"Reviews: "+series.approvals[index]}/></div><small>{series.labels[index]}</small></div>)}</div></div></div>
        <div className="analytics-chart-footer"><span><i className="footer-dot blue-dot"/>Applications</span><span><i className="footer-dot violet-dot"/>Review completions</span><span>Updated for selected demo period</span></div>
      </section>
      <section className="panel analytics-funnel-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">CONVERSION JOURNEY</span><h2>Application funnel</h2><p>Illustrative progression through key workflow milestones.</p></div><span className="analytics-funnel-tag">Demo</span></div><div className="analytics-funnel-list">{analyticsFunnel.map(item=><div className="analytics-funnel-row" key={item.label}><div className="analytics-funnel-label"><span>{item.label}</span><strong>{item.value.toLocaleString("en-NG")}</strong></div><div className="analytics-funnel-track"><i className={item.color} style={{width:item.percent+"%"}}/></div><small>{item.percent}% of started applications</small></div>)}</div><div className="analytics-funnel-foot"><span>31%</span><div><strong>Reached final review</strong><small>Funnel conversion in the fictional dataset</small></div></div></section>
    </div>}
    {tab==="portfolio"&&<div className="analytics-portfolio-grid">
      <section className="panel analytics-mix-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">PRODUCT DISTRIBUTION</span><h2>Portfolio composition</h2><p>Sample principal allocation by product family.</p></div><span className="analytics-funnel-tag">₦54.1m total</span></div><div className="analytics-mix-visual"><div className="analytics-donut" role="img" aria-label="Portfolio composition: personal 34%, business 28%, vehicle 19%, property 14%, education 5%"><div><strong>₦54.1m</strong><small>Sample portfolio</small></div></div><div className="analytics-mix-legend">{portfolioMix.map(item=><div key={item.label}><span className={"mix-dot "+item.color}/><span>{item.label}</span><strong>{item.amount}</strong><small>{item.share}%</small></div>)}</div></div></section>
      <section className="panel analytics-regional-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">REGIONAL FOOTPRINT</span><h2>Illustrative market spread</h2><p>Example distribution across sample markets.</p></div></div><div className="analytics-region-list">{[{name:"West Africa",value:42,volume:"₦22.7m"},{name:"East Africa",value:24,volume:"₦13.0m"},{name:"Europe",value:18,volume:"₦9.7m"},{name:"Other markets",value:16,volume:"₦8.7m"}].map(item=><div className="analytics-region-row" key={item.name}><div><strong>{item.name}</strong><span>{item.volume}</span></div><div className="analytics-region-track"><i style={{width:item.value+"%"}}/></div><small>{item.value}%</small></div>)}</div><div className="analytics-region-note"><Globe2 size={15}/> Illustrative geography only · no country or customer location records</div></section>
    </div>}
    {tab==="operations"&&<div className="analytics-operations-grid">
      <section className="panel analytics-ops-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">WORKFLOW HEALTH</span><h2>Operational queue signals</h2><p>Sample workload indicators for capacity planning.</p></div></div><div className="analytics-queue-metrics"><div><span className="queue-metric-icon queue-blue"><ListChecks size={16}/></span><small>Open review items</small><strong>86</strong><em>Sample queue</em></div><div><span className="queue-metric-icon queue-amber"><Clock3 size={16}/></span><small>Awaiting next step</small><strong>24</strong><em>Illustrative wait state</em></div><div><span className="queue-metric-icon queue-green"><CheckCircle2 size={16}/></span><small>Completed this period</small><strong>{formatCount(totalApprovals)}</strong><em>Sample milestones</em></div></div><div className="analytics-workload"><div className="analytics-workload-heading"><strong>Team workload distribution</strong><small>Fictional assigned work</small></div>{[{name:"Case review",value:78,color:"work-blue"},{name:"Verification",value:64,color:"work-violet"},{name:"Document oversight",value:49,color:"work-teal"},{name:"Customer support",value:37,color:"work-amber"}].map(item=><div className="analytics-workload-row" key={item.name}><span>{item.name}</span><div><i className={item.color} style={{width:item.value+"%"}}/></div><strong>{item.value}%</strong></div>)}</div></section>
      <section className="panel analytics-ops-panel"><div className="analytics-panel-heading"><div><span className="eyebrow">PORTFOLIO MONITORING</span><h2>Exposure indicators</h2><p>Descriptive operational buckets, not credit-risk scores.</p></div><span className="analytics-funnel-tag">Synthetic</span></div><div className="analytics-risk-list">{[{name:"Current sample accounts",count:812,percent:76,tone:"risk-green",detail:"Illustrative on-schedule bucket"},{name:"Attention window",count:146,percent:14,tone:"risk-amber",detail:"Example follow-up monitoring bucket"},{name:"Past due sample bucket",count:72,percent:7,tone:"risk-red",detail:"Synthetic overdue classification"},{name:"Unclassified records",count:31,percent:3,tone:"risk-slate",detail:"Example incomplete reporting state"}].map(item=><div className="analytics-risk-row" key={item.name}><div><span className={"risk-indicator "+item.tone}/><strong>{item.name}</strong><b>{item.count}</b></div><div className="analytics-risk-track"><i className={item.tone} style={{width:item.percent+"%"}}/></div><small>{item.detail}</small></div>)}</div><div className="analytics-risk-note"><ShieldCheck size={15}/> No predictive scoring, eligibility inference or automated decisioning is performed.</div></section>
    </div>}
    <section className="analytics-insight-strip"><span><Sparkles size={17}/></span><div><strong>Turn reporting into informed operations.</strong><p>Connect governed, reconciled data sources before using these indicators for business decisions. Define metric ownership, reporting cut-offs and data-quality checks first.</p></div><button onClick={()=>setCompare(value=>!value)} aria-pressed={compare}>{compare?"Hide":"Show"} comparison notes</button></section>
    {compare&&<div className="analytics-comparison-notes"><strong>How to interpret this preview</strong><p>Period comparisons are illustrative directional labels, not calculated historical deltas. Currency figures are synthetic examples, not customer balances, available capital or a financial ledger. Funnel percentages use a static sample cohort and should not be compared with live operating results.</p></div>}
    <section className="analytics-readiness"><div><span className="eyebrow">DATA GOVERNANCE & REPORTING</span><h3>Reliable insight starts with reliable data.</h3><p>Production analytics should be built from permissioned, reconciled and well-defined data products rather than directly querying sensitive transactional systems from the browser.</p></div><div className="analytics-readiness-grid"><span><ShieldCheck size={14}/> Role-scoped dashboards</span><span><KeyRound size={14}/> Masking & data minimisation</span><span><Activity size={14}/> Metric definitions & lineage</span><span><CheckCircle2 size={14}/> Reconciled source totals</span><span><Clock3 size={14}/> Freshness & cut-off labels</span><span><FileCheck2 size={14}/> Audited exports</span></div></section>
  </section>;
}


type ProductCategory = "All products" | "Personal" | "Debt & Credit" | "Business" | "Property" | "Vehicle" | "Education" | "Healthcare" | "Medical" | "Home & Mortgage" | "Real Estate" | "Construction" | "Short-term & Bridge" | "Agriculture" | "Equipment" | "Energy" | "Trade & Invoice";
type ProductStatus = "Preview" | "Draft" | "Archived";
type LoanProduct = { id:string; name:string; category:Exclude<ProductCategory,"All products">; summary:string; audience:string; term:string; amount:string; status:ProductStatus; highlights:string[]; };
const loanProductSamples:LoanProduct[] = [
  {id:"LP-001",name:"Personal Flex",category:"Personal",summary:"A flexible personal-finance product concept for planned expenses and everyday milestones.",audience:"Individuals with a documented income profile",term:"Illustrative 6–36 months",amount:"Sample range · ₦100k–₦5m",status:"Preview",highlights:["Purpose and affordability review","Income evidence checklist","Repayment illustration required"]},
  {id:"LP-002",name:"Small Business Growth",category:"Business",summary:"A working-capital product concept for eligible small and growing businesses.",audience:"Registered small businesses",term:"Illustrative 6–24 months",amount:"Sample range · ₦500k–₦20m",status:"Preview",highlights:["Business registration evidence","Cash-flow documentation","Business-purpose declaration"]},
  {id:"LP-003",name:"Property Development",category:"Property",summary:"A property-finance catalogue concept for construction and development projects.",audience:"Property owners and verified developers",term:"Illustrative 12–120 months",amount:"Configured after policy review",status:"Draft",highlights:["Property and title evidence","Project cost schedule","Independent valuation process"]},
  {id:"LP-004",name:"Vehicle Finance",category:"Vehicle",summary:"A vehicle purchase finance concept with vehicle-specific evidence requirements.",audience:"Individuals and registered businesses",term:"Illustrative 12–60 months",amount:"Configured after policy review",status:"Preview",highlights:["Vehicle details and valuation","Ownership and insurance evidence","Repayment capacity review"]},
  {id:"LP-005",name:"Education Support",category:"Education",summary:"An education funding concept designed around verified course and institution costs.",audience:"Students or approved sponsors",term:"Illustrative 6–48 months",amount:"Based on verified education costs",status:"Draft",highlights:["Institution and enrolment evidence","Tuition cost breakdown","Sponsor details where applicable"]},
  {id:"LP-006",name:"Healthcare Access",category:"Healthcare",summary:"A healthcare expense financing concept with provider and invoice verification.",audience:"Applicants with a verified treatment estimate",term:"Illustrative 3–24 months",amount:"Based on approved invoice",status:"Archived",highlights:["Provider invoice verification","Treatment cost evidence","Privacy-conscious document handling"]} ,
  {id:"LP-007",name:"Debt Consolidation",category:"Debt & Credit",summary:"A debt repayment product concept designed to bring eligible existing obligations into a clearly explained facility.",audience:"Applicants with verified existing obligations",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Existing obligation verification","Clear total-cost disclosures","Independent affordability review"]},
  {id:"LP-008",name:"Credit Builder",category:"Debt & Credit",summary:"A small, structured credit-building concept with transparent milestones and clear customer education.",audience:"Applicants seeking a transparent credit-history pathway",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Plain-language product education","Transparent reporting policy","Human review and correction route"]},
  {id:"LP-009",name:"Student Education Finance",category:"Education",summary:"An education finance concept for approved tuition and institution-related costs.",audience:"Students or approved sponsors",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Institution and enrolment evidence","Approved tuition cost schedule","Sponsor role and consent clarity"]},
  {id:"LP-010",name:"Parent Education Support",category:"Education",summary:"A sponsor-focused education support concept with clear separation between student and payer responsibilities.",audience:"Parents or approved education sponsors",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Sponsor identity and authority checks","Education cost evidence","Clear repayment responsibility disclosures"]},
  {id:"LP-011",name:"Medical Expense Support",category:"Medical",summary:"A healthcare expense concept for verified treatment costs with privacy-conscious evidence handling.",audience:"Applicants with an approved care estimate",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Provider invoice category","Minimum-necessary health information","Clear treatment-cost explanation"]},
  {id:"LP-012",name:"Dental Care Finance",category:"Medical",summary:"A dental care financing concept for planned treatment and approved provider costs.",audience:"Applicants with a verified dental estimate",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Provider and invoice review","Treatment estimate evidence","Privacy and consent safeguards"]},
  {id:"LP-013",name:"Medical Equipment Finance",category:"Medical",summary:"A specialised equipment purchase concept for approved healthcare equipment needs.",audience:"Individuals or approved healthcare providers",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Equipment quote and supplier review","Asset ownership terms","Service and warranty information"]},
  {id:"LP-014",name:"Auto Purchase Finance",category:"Vehicle",summary:"A vehicle acquisition concept with transparent asset, insurance and ownership requirements.",audience:"Individuals and registered businesses",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Vehicle specification and valuation","Ownership and insurance evidence","Clear secured-lending disclosures"]},
  {id:"LP-015",name:"Motorcycle Finance",category:"Vehicle",summary:"A vehicle finance concept for approved motorcycle purchases and related asset checks.",audience:"Applicants purchasing an eligible motorcycle",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Vehicle identity and valuation","Ownership and insurance requirements","Repayment terms disclosure"]},
  {id:"LP-016",name:"Fleet Finance",category:"Vehicle",summary:"A business vehicle fleet concept with asset-level records and business-purpose review.",audience:"Registered businesses and fleet operators",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Vehicle schedule and asset register","Business cash-flow evidence","Insurance and maintenance obligations"]},
  {id:"LP-017",name:"Home Purchase Finance",category:"Home & Mortgage",summary:"A home purchase finance concept requiring market-specific mortgage governance and clear property disclosures.",audience:"Applicants purchasing an eligible residential property",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Property title and valuation","Verified purchase documentation","Mortgage disclosures and legal review"]},
  {id:"LP-018",name:"Home Refinance",category:"Home & Mortgage",summary:"A refinancing concept for reviewing existing home finance obligations and approved replacement terms.",audience:"Existing property finance customers",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Existing facility verification","Settlement statement review","Total-cost comparison disclosures"]},
  {id:"LP-019",name:"Home Improvement Finance",category:"Home & Mortgage",summary:"A home improvement concept for approved renovation and repair projects.",audience:"Homeowners with verified project estimates",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Project quote and scope","Property ownership or authority","Contractor and milestone evidence"]},
  {id:"LP-020",name:"Rental Property Finance",category:"Real Estate",summary:"A rental property investment concept with property, tenancy and cash-flow documentation.",audience:"Property investors and approved entities",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Property title and valuation","Tenancy and rental evidence","Investment risk disclosures"]},
  {id:"LP-021",name:"Land Purchase Finance",category:"Real Estate",summary:"A land acquisition concept requiring title, zoning and market-specific legal review.",audience:"Applicants purchasing eligible land",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Title and ownership verification","Land-use and zoning review","Independent valuation"]},
  {id:"LP-022",name:"Real Estate Investment Finance",category:"Real Estate",summary:"A property investment concept with project, ownership and risk disclosures.",audience:"Eligible property investors and entities",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Investment purpose and project review","Ownership structure evidence","Independent risk and legal review"]},
  {id:"LP-023",name:"Construction Project Finance",category:"Construction",summary:"A staged construction finance concept linked to approved project budgets and milestone controls.",audience:"Approved developers and construction entities",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Project budget and cost schedule","Planning and permit evidence","Independent milestone verification"]},
  {id:"LP-024",name:"Property Renovation Finance",category:"Construction",summary:"A renovation project concept for approved property upgrades and documented costs.",audience:"Property owners and authorised project sponsors",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Work scope and contractor quote","Property authority evidence","Milestone and variation controls"]},
  {id:"LP-025",name:"Developer Project Finance",category:"Construction",summary:"A developer finance concept for reviewed property development projects.",audience:"Verified development entities",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Developer and beneficial ownership checks","Project feasibility evidence","Independent valuation and monitoring"]},
  {id:"LP-026",name:"Bridge Finance",category:"Short-term & Bridge",summary:"A short-duration bridging concept requiring clear exit-source review and heightened governance.",audience:"Applicants with a verified repayment or exit source",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Documented exit strategy","Short-term cost and risk disclosures","Senior approval and monitoring"]},
  {id:"LP-027",name:"Invoice Bridge Finance",category:"Short-term & Bridge",summary:"A bridging concept linked to verified receivables and documented invoice obligations.",audience:"Businesses with eligible verified receivables",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Invoice and debtor verification","Assignment and recourse disclosures","Concentration and duplicate-financing checks"]},
  {id:"LP-028",name:"Business Working Capital",category:"Business",summary:"A business working-capital concept for documented operating needs.",audience:"Registered and verified businesses",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Business purpose and cash-flow evidence","Company authority checks","Clear repayment and fee disclosures"]},
  {id:"LP-029",name:"Business Equipment Finance",category:"Business",summary:"A business equipment purchase concept with supplier and asset verification.",audience:"Registered businesses and eligible operators",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Supplier quotation and asset details","Business ownership and authority","Asset security and insurance terms"]},
  {id:"LP-030",name:"Trade Finance",category:"Trade & Invoice",summary:"A trade transaction finance concept with goods, counterparties and shipment evidence.",audience:"Eligible importers, exporters and trading businesses",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Trade documents and counterparties","Goods and shipment evidence","Sanctions and trade compliance review"]},
  {id:"LP-031",name:"Invoice Finance",category:"Trade & Invoice",summary:"A receivables finance concept based on verified invoices and debtor obligations.",audience:"Businesses with eligible trade receivables",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Invoice validation and duplication checks","Debtor concentration review","Assignment and recourse terms"]},
  {id:"LP-032",name:"Agricultural Input Finance",category:"Agriculture",summary:"A seasonal agriculture concept for approved farm input and production costs.",audience:"Farmers and eligible agricultural businesses",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Seasonal production plan","Input supplier and cost evidence","Weather and commodity risk explanation"]},
  {id:"LP-033",name:"Farm Equipment Finance",category:"Agriculture",summary:"An agricultural asset finance concept for approved equipment and machinery.",audience:"Farm operators and agricultural entities",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Equipment quotation and ownership","Asset inspection and insurance","Seasonal repayment policy review"]},
  {id:"LP-034",name:"Agribusiness Expansion",category:"Agriculture",summary:"An agribusiness growth concept with supply-chain and operating evidence.",audience:"Established agricultural businesses",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Business registration and ownership","Operating and supply-chain evidence","Project monitoring and risk disclosures"]},
  {id:"LP-035",name:"Industrial Machinery Finance",category:"Equipment",summary:"A machinery acquisition concept with supplier, asset and operational checks.",audience:"Eligible businesses and industrial operators",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Equipment specification and valuation","Supplier and installation evidence","Maintenance and insurance terms"]},
  {id:"LP-036",name:"Technology Equipment Finance",category:"Equipment",summary:"A technology hardware acquisition concept for approved business or institutional use.",audience:"Eligible businesses and institutions",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Asset list and supplier quotation","Ownership and lifecycle policy","Security and data-handling requirements"]},
  {id:"LP-037",name:"Solar Energy Finance",category:"Energy",summary:"A solar and distributed-energy asset finance concept with installation and performance documentation.",audience:"Households and eligible businesses",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Installer and equipment verification","System sizing and cost documentation","Warranty and performance disclosures"]},
  {id:"LP-038",name:"Energy Efficiency Upgrade",category:"Energy",summary:"A finance concept for approved energy-efficiency improvements and verified project costs.",audience:"Property owners and eligible businesses",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Project scope and savings assumptions","Equipment and contractor evidence","Independent technical review"]},
  {id:"LP-039",name:"Education Refinance",category:"Education",summary:"A student finance refinance concept for reviewing existing education obligations and replacement terms.",audience:"Existing education finance borrowers",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Existing obligation verification","Institution and course context","Total-cost and term disclosures"]},
  {id:"LP-040",name:"Home Equity Finance",category:"Home & Mortgage",summary:"A home equity product concept requiring careful valuation, consumer protections and local mortgage review.",audience:"Eligible property owners",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Independent property valuation","Existing secured debt verification","Risk and repossession disclosures"]},
  {id:"LP-041",name:"Boat and RV Finance",category:"Vehicle",summary:"A recreational vehicle asset finance concept with registration and insurance requirements.",audience:"Applicants purchasing eligible boats or recreational vehicles",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Asset specification and valuation","Registration and ownership evidence","Insurance and storage terms"]},
  {id:"LP-042",name:"Personal Emergency Expense Finance",category:"Personal",summary:"A personal expense product concept with explicit cost disclosures and responsible affordability safeguards.",audience:"Applicants with an eligible documented expense",term:"Not configured · policy review required",amount:"Not configured · market approval required",status:"Draft",highlights:["Clear total-cost information","Proportionate supporting evidence","Human-led affordability review"]}
];
function LoanProductsWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
  const [category,setCategory]=useState<ProductCategory>("All products");
  const [status,setStatus]=useState<"All" | ProductStatus>("All");
  const [search,setSearch]=useState("");
  const [selectedId,setSelectedId]=useState("LP-001");
  const [showCustomerPreview,setShowCustomerPreview]=useState(false);
  const visible=loanProductSamples.filter(item=>(category==="All products"||item.category===category)&&(status==="All"||item.status===status)&&[item.name,item.id,item.category,item.summary].join(" ").toLowerCase().includes(search.toLowerCase()));
  const selected=loanProductSamples.find(item=>item.id===selectedId) ?? visible[0] ?? loanProductSamples[0];
  const previewAction=(label:string)=>onNotice(label+" is a local design preview only. Publishing, eligibility checks, rates and customer-specific offers are not connected.");
  return <section className="operations-page products-page">
    <div className="page-heading staff-heading"><div><div className="eyebrow">PRODUCT GOVERNANCE / CATALOGUE</div><h1>Shape the lending catalogue.<br className="mobile-break"/> Keep every product clear.</h1><p>Organise product families and review how lending options could appear in the customer experience.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
    <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Non-binding product concepts — no live offers or eligibility decisions</strong><p>All product names, terms, amounts and criteria are fictional examples. Nothing here represents an approved financial offer, rate, fee or lending commitment.</p></div></div>
    <div className="products-summary-grid">
      <article><span className="products-summary-icon"><BriefcaseBusiness size={17}/></span><small>Catalogue concepts</small><strong>{loanProductSamples.length.toString().padStart(2,"0")}</strong><em>Across 16 product families</em></article>
      <article><span className="products-summary-icon products-violet"><Globe2 size={17}/></span><small>Product families</small><strong>{new Set(loanProductSamples.map(item=>item.category)).size.toString().padStart(2,"0")}</strong><em>Illustrative organisation</em></article>
      <article><span className="products-summary-icon products-green"><CheckCircle2 size={17}/></span><small>Preview-ready</small><strong>{loanProductSamples.filter(item=>item.status==="Preview").length.toString().padStart(2,"0")}</strong><em>Not approved for publication</em></article>
      <article><span className="products-summary-icon products-amber"><Clock3 size={17}/></span><small>Governance required</small><strong>100%</strong><em>Before production activation</em></article>
    </div>
    <div className="products-toolbar"><label className="products-search"><Search size={15}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search products, categories or reference…" aria-label="Search loan products"/></label><label className="products-status-filter"><Filter size={14}/><select value={status} onChange={event=>setStatus(event.target.value as typeof status)} aria-label="Filter product status"><option>All</option><option>Preview</option><option>Draft</option><option>Archived</option></select></label><button className="analytics-export-button" onClick={()=>previewAction("New product creation")}><Plus size={14}/> New product</button></div>
    <div className="products-category-tabs" role="tablist" aria-label="Product categories">{(["All products","Personal","Debt & Credit","Business","Property","Real Estate","Construction","Short-term & Bridge","Vehicle","Home & Mortgage","Education","Healthcare","Medical","Agriculture","Equipment","Energy","Trade & Invoice"] as ProductCategory[]).map(item=><button key={item} className={category===item?"active":""} role="tab" aria-selected={category===item} onClick={()=>setCategory(item)}>{item}</button>)}</div>
    <div className="products-workspace">
      <section className="panel products-catalogue"><div className="analytics-panel-heading"><div><span className="eyebrow">PRODUCT REGISTER</span><h2>Catalogue library</h2><p>{visible.length} matching product concepts</p></div><span className="analytics-funnel-tag">Sample library</span></div>
        <div className="products-list">{visible.map(item=><button key={item.id} className={selected.id===item.id?"products-list-item selected":"products-list-item"} onClick={()=>setSelectedId(item.id)}><span className={"products-product-icon "+item.category.toLowerCase()}>{item.category==="Business"?<BriefcaseBusiness size={18}/>:item.category==="Property"?<Home size={18}/>:item.category==="Vehicle"?<WalletCards size={18}/>:item.category==="Education"?<FileText size={18}/>:item.category==="Healthcare"?<ShieldCheck size={18}/>:<HandCoins size={18}/>}</span><span className="products-list-copy"><strong>{item.name}</strong><small>{item.category} finance · {item.id}</small><em>{item.summary}</em></span><span className={"products-status "+item.status.toLowerCase()}>{item.status}</span><ArrowRight size={14}/></button>)}{visible.length===0&&<div className="communications-empty"><Search size={19}/><strong>No matching products</strong><span>Try another search or category.</span></div>}</div>
        <div className="products-list-foot"><ShieldCheck size={14}/> Product catalogue content is illustrative and held in this preview only</div>
      </section>
      <section className="panel products-detail"><div className="products-detail-top"><div><span className="eyebrow">PRODUCT PROFILE · {selected.id}</span><h2>{selected.name}</h2><p>{selected.summary}</p></div><span className={"products-status "+selected.status.toLowerCase()}>{selected.status}</span></div>
        <div className="products-detail-facts"><div><small>PRODUCT FAMILY</small><strong>{selected.category}</strong></div><div><small>ILLUSTRATIVE TERM</small><strong>{selected.term}</strong></div><div><small>AMOUNT GUIDANCE</small><strong>{selected.amount}</strong></div><div><small>INTENDED AUDIENCE</small><strong>{selected.audience}</strong></div></div>
        <div className="products-detail-section"><span className="eyebrow">SUGGESTED REQUIREMENT THEMES</span><div className="products-highlight-list">{selected.highlights.map(item=><div key={item}><CheckCircle2 size={14}/>{item}</div>)}</div></div>
        <div className="products-customer-preview"><div><span className="eyebrow">CUSTOMER PORTAL PRESENTATION</span><h3>How this product could appear</h3><p>Clear product summary, audience description and a transparent list of information a customer may need to prepare.</p></div><button onClick={()=>setShowCustomerPreview(value=>!value)}>{showCustomerPreview?"Hide":"Show"} preview <ArrowRight size={13}/></button></div>
        {showCustomerPreview&&<div className="products-customer-card"><span className="products-product-icon personal"><Landmark size={18}/></span><div><small>NORTHLINE · PRODUCT CONCEPT</small><strong>{selected.name}</strong><p>{selected.summary}</p><span>{selected.term} · Non-binding example</span></div><button onClick={()=>previewAction("Customer product application journey")} disabled>Application unavailable</button></div>}
        <div className="products-detail-actions"><button className="analytics-export-button" onClick={()=>previewAction("Product editing")}><SlidersHorizontal size={14}/> Edit configuration preview</button><button className="products-archive-button" onClick={()=>previewAction("Product status change")}><Save size={14}/> Save draft preview</button></div>
      </section>
    </div>
    <section className="products-governance"><div><span className="eyebrow">PRODUCTION GOVERNANCE</span><h3>Product terms need controlled approval.</h3><p>Before any catalogue item can be published, connect an authenticated product service and complete jurisdiction-specific legal, risk, pricing and compliance review. Maintain version history and an auditable approval record.</p></div><div className="products-governance-grid"><span><ShieldCheck size={14}/> Approved legal disclosures</span><span><Globe2 size={14}/> Country-specific product rules</span><span><FileCheck2 size={14}/> Versioned terms and conditions</span><span><Users size={14}/> Permissioned approvals</span><span><Activity size={14}/> Auditable change history</span><span><KeyRound size={14}/> Secure catalogue API</span></div></section>
  </section>;
}


const eligibilityExamples=[["Identity information","Describe identity evidence required by the approved product policy."],["Income evidence","Document acceptable income information and evidence standards."],["Address information","Specify acceptable address evidence for the reviewed market."],["Purpose and supporting details","Explain what supporting context may be requested."],["Affordability assessment","Requires a separately approved, explainable assessment policy."]];
function PricingEligibilityWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [product,setProduct]=useState("Personal Flex");
 const [market,setMarket]=useState("Nigeria · sample market");
 const [required,setRequired]=useState(["Identity information","Income evidence","Purpose and supporting details","Affordability assessment"]);
 const [panel,setPanel]=useState<"pricing"|"eligibility"|"disclosures">("pricing");
 const [preview,setPreview]=useState(false);
 const [revision,setRevision]=useState("Draft v0.1");
 const notice=(name:string)=>onNotice(name+" is a local preview only. No financial terms or eligibility decisions are saved or applied.");
 return <section className="operations-page pricing-page">
 <div className="page-heading staff-heading"><div><div className="eyebrow">PRODUCT GOVERNANCE / POLICY CONTROLS</div><h1>Pricing clarity.<br className="mobile-break"/> Eligibility with guardrails.</h1><p>Structure the information and approvals a governed product policy needs before customer publication.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
 <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Illustrative policy workspace — no rates or eligibility decisions</strong><p>All controls are local previews. No APR, fee, repayment quote, credit score, approval outcome or customer-specific assessment is calculated.</p></div></div>
 <div className="pricing-context-bar"><label><span>PRODUCT CONCEPT</span><select value={product} onChange={e=>setProduct(e.target.value)}>{["Personal Flex","Small Business Growth","Property Development","Vehicle Finance","Education Support","Healthcare Access"].map(x=><option key={x}>{x}</option>)}</select></label><label><span>POLICY MARKET</span><select value={market} onChange={e=>setMarket(e.target.value)}>{["Nigeria · sample market","Ghana · sample market","Kenya · sample market","United Kingdom · sample market","Global template · illustrative"].map(x=><option key={x}>{x}</option>)}</select></label><div className="pricing-revision"><span>WORKING REVISION</span><strong>{revision}</strong></div></div>
 <div className="pricing-metric-grid"><article><span><SlidersHorizontal size={16}/></span><small>Policy dimensions</small><strong>03</strong><em>Pricing · eligibility · disclosures</em></article><article><span><ListChecks size={16}/></span><small>Required themes</small><strong>{required.length.toString().padStart(2,"0")}</strong><em>Preview checklist only</em></article><article><span><Globe2 size={16}/></span><small>Market context</small><strong>01</strong><em>Selected sample context</em></article><article><span><ShieldCheck size={16}/></span><small>Approval state</small><strong>Draft</strong><em>Not approved or published</em></article></div>
 <div className="pricing-tabs" role="tablist" aria-label="Policy configuration sections"><button role="tab" aria-selected={panel==="pricing"} className={panel==="pricing"?"active":""} onClick={()=>setPanel("pricing")}><Banknote size={15}/> Pricing structure</button><button role="tab" aria-selected={panel==="eligibility"} className={panel==="eligibility"?"active":""} onClick={()=>setPanel("eligibility")}><ListChecks size={15}/> Eligibility framework</button><button role="tab" aria-selected={panel==="disclosures"} className={panel==="disclosures"?"active":""} onClick={()=>setPanel("disclosures")}><FileCheck2 size={15}/> Customer disclosures</button></div>
 <div className="pricing-panel">
 {panel==="pricing"&&<div className="pricing-content"><div className="pricing-section-heading"><div><span className="eyebrow">01 / PRICING GOVERNANCE</span><h2>Define the structure, not an unapproved rate.</h2><p>Document the components that require review. Values are intentionally not populated.</p></div><span className="pricing-lock"><ShieldCheck size={14}/> Approval required</span></div><div className="pricing-component-grid">{[["Interest methodology","Fixed, variable or another approved structure",<Activity size={17}/>],["Fees and charges","Itemised fees, triggers and applicable taxes",<Banknote size={17}/>],["Repayment frequency","Permitted schedule options and due-date rules",<Clock3 size={17}/>],["Early settlement","Prepayment treatment and customer explanation",<CheckCircle2 size={17}/>],["Late payment policy","Fair treatment, notices and lawful fee handling",<ShieldCheck size={17}/>],["Disclosure version","Versioned documents and effective-date controls",<FileText size={17}/>]].map(x=><article key={x[0] as string}><span>{x[2]}</span><div><strong>{x[0]}</strong><p>{x[1]}</p></div><em>Not configured</em></article>)}</div><div className="pricing-empty-state"><Globe2 size={18}/><div><strong>No pricing values configured</strong><p>Market-specific values must come from a governed product service after legal, compliance and risk review.</p></div></div></div>}
 {panel==="eligibility"&&<div className="pricing-content"><div className="pricing-section-heading"><div><span className="eyebrow">02 / ELIGIBILITY FRAMEWORK</span><h2>Document requirements transparently.</h2><p>Toggle information themes in this local preview. This does not assess a person or determine eligibility.</p></div><span className="pricing-lock"><ShieldCheck size={14}/> Preview only</span></div><div className="criteria-list">{eligibilityExamples.map(([name,desc])=><label key={name} className="criteria-row"><span className="criteria-check"><input type="checkbox" checked={required.includes(name)} onChange={e=>setRequired(items=>e.target.checked?[...items,name]:items.filter(x=>x!==name))}/></span><span className="criteria-copy"><strong>{name}</strong><small>{desc}</small></span><span className={required.includes(name)?"criteria-required":"criteria-optional"}>{required.includes(name)?"Required":"Optional"}</span></label>)}</div><div className="pricing-empty-state"><CircleHelp size={18}/><div><strong>Human review and explainability are mandatory</strong><p>Production policy must define lawful criteria, evidence standards, exception handling, accessibility and a clear review path. Avoid protected traits and opaque automated decisions.</p></div></div></div>}
 {panel==="disclosures"&&<div className="pricing-content"><div className="pricing-section-heading"><div><span className="eyebrow">03 / CUSTOMER TRANSPARENCY</span><h2>Make important information understandable.</h2><p>Disclosure topics a customer-facing product page should explain before an application journey.</p></div><span className="pricing-lock"><FileCheck2 size={14}/> Legal review pending</span></div><div className="disclosure-list">{[["Total cost explanation","Explain the full cost structure, assumptions and variable components."],["Repayment schedule","Show timing, payment method and what happens if a due date changes."],["Fees and charges","List each fee, when it applies and relevant taxes or third-party costs."],["Risks and limitations","Explain important risks, eligibility limitations and no guarantee of approval."],["Complaints and support","Provide accessible contact routes and escalation details."],["Privacy and data use","Describe what information is collected, why and how it is protected."]].map(x=><article key={x[0]}><span><CheckCircle2 size={15}/></span><div><strong>{x[0]}</strong><p>{x[1]}</p></div><em>Review required</em></article>)}</div></div>}
 </div>
 <div className="pricing-bottom-grid"><section className="pricing-approval-card"><span className="eyebrow">CONTROLLED APPROVAL PATH</span><h3>Separate configuration from approval.</h3><div className="approval-steps"><span><i>1</i> Product owner drafts policy</span><span><i>2</i> Risk and compliance review</span><span><i>3</i> Legal and market approval</span><span><i>4</i> Authorised publication</span></div><p>Publishing requires authenticated permissions, maker-checker controls, immutable version history and an auditable approval record.</p></section><section className="pricing-preview-card"><span className="eyebrow">CUSTOMER EXPERIENCE CHECK</span><h3>Preview policy information</h3><p>Review how public product information could be presented without unapproved financial values.</p><button onClick={()=>setPreview(x=>!x)}>{preview?"Hide customer preview":"Open customer preview"} <ArrowRight size={14}/></button>{preview&&<div className="pricing-customer-preview"><small>PRODUCT INFORMATION · SAMPLE</small><strong>{product}</strong><p>Clear explanation of product purpose, required information, costs and important conditions will appear here once approved.</p><span>No rates or approval promises are displayed.</span></div>}</section></div>
 <div className="pricing-footer-actions"><span><ShieldCheck size={14}/> Changes remain in this browser preview only.</span><button className="analytics-export-button" onClick={()=>notice("Policy validation")}>Validate preview</button><button className="analytics-export-button" onClick={()=>{setRevision("Draft v0.2");notice("Revision update");}}><Save size={14}/> Save revision preview</button><button className="products-archive-button" onClick={()=>notice("Policy submission")}>Submit for approval <ArrowRight size={13}/></button></div>
 </section>;
}


type MarketSample={code:string;name:string;currency:string;currencyName:string;region:string;banks:string[];status:"Preview"|"Planned"};
const currencySymbols:Record<string,string>={
 NGN:"₦",GHS:"GH₵",KES:"KSh",ZAR:"R",GBP:"£",USD:"$",CAD:"C$",INR:"₹",AUD:"A$",NZD:"NZ$",EUR:"€",CHF:"CHF",SEK:"kr",DKK:"kr",PLN:"zł",JPY:"¥",SGD:"S$",MYR:"RM",PHP:"₱",BRL:"R$",MXN:"MX$",AED:"د.إ",SAR:"ر.س",EGP:"E£",MAD:"DH",TRY:"₺",IDR:"Rp",THB:"฿",VND:"₫",KRW:"₩",CNY:"¥",HKD:"HK$",TWD:"NT$",PKR:"Rs",BDT:"৳",LKR:"Rs",UGX:"USh",TZS:"TSh",RWF:"RF",ZMW:"ZK",XOF:"CFA",XAF:"FCFA",BWP:"P",NAD:"N$",ETB:"Br",ILS:"₪",QAR:"ر.ق",BHD:"BD",KWD:"KD",OMR:"ر.ع",JOD:"JD",ARS:"$",CLP:"$",COP:"$",PEN:"S/",UYU:"$U"
};
const digitalBankNames=new Set([
 "Kuda","Moniepoint","Monzo","Starling Bank","Capital One","N26","bunq","Revolut","Up Bank","Macquarie Bank",
 "Trust Bank","GXS Bank","GXBank","Nubank","Wio Bank","KakaoBank","Toss Bank","LINE Bank Taiwan",
 "Easypaisa","JazzCash","bKash","Orange Bank Africa","ONE ZERO","ila Bank","Ualá","Nequi"
]);
const marketSamples:MarketSample[]=[
 {code:"NG",name:"Nigeria",currency:"NGN",currencyName:"Naira",region:"West Africa",banks:["Access Bank","First Bank of Nigeria","GTBank","United Bank for Africa","Zenith Bank","Kuda","Moniepoint"],status:"Preview"},
 {code:"GH",name:"Ghana",currency:"GHS",currencyName:"Ghanaian cedi",region:"West Africa",banks:["GCB Bank","Ecobank Ghana","Absa Bank Ghana","Fidelity Bank Ghana"],status:"Preview"},
 {code:"KE",name:"Kenya",currency:"KES",currencyName:"Kenyan shilling",region:"East Africa",banks:["Equity Bank","KCB Bank","Co-operative Bank","Absa Bank Kenya"],status:"Preview"},
 {code:"ZA",name:"South Africa",currency:"ZAR",currencyName:"Rand",region:"Southern Africa",banks:["Standard Bank","FNB","Absa","Nedbank","Capitec"],status:"Planned"},
 {code:"GB",name:"United Kingdom",currency:"GBP",currencyName:"Pound sterling",region:"Europe",banks:["Barclays","HSBC","Lloyds Bank","NatWest","Monzo","Starling Bank"],status:"Planned"},
 {code:"US",name:"United States",currency:"USD",currencyName:"US dollar",region:"North America",banks:["JPMorgan Chase","Bank of America","Wells Fargo","Citibank","Capital One"],status:"Planned"},
 {code:"CA",name:"Canada",currency:"CAD",currencyName:"Canadian dollar",region:"North America",banks:["RBC","TD Canada Trust","Scotiabank","BMO","CIBC"],status:"Planned"},
 {code:"IN",name:"India",currency:"INR",currencyName:"Indian rupee",region:"South Asia",banks:["State Bank of India","HDFC Bank","ICICI Bank","Axis Bank"],status:"Planned"},
 {code:"AU",name:"Australia",currency:"AUD",currencyName:"Australian dollar",region:"Oceania",banks:["Commonwealth Bank","Westpac","National Australia Bank","ANZ","Macquarie Bank","ING Australia","Up Bank"],status:"Planned"},
 {code:"NZ",name:"New Zealand",currency:"NZD",currencyName:"New Zealand dollar",region:"Oceania",banks:["ANZ New Zealand","ASB Bank","Bank of New Zealand","Westpac New Zealand","Kiwibank"],status:"Planned"},
 {code:"DE",name:"Germany",currency:"EUR",currencyName:"Euro",region:"Europe",banks:["Deutsche Bank","Commerzbank","ING Germany","DKB","N26"],status:"Planned"},
 {code:"FR",name:"France",currency:"EUR",currencyName:"Euro",region:"Europe",banks:["BNP Paribas","Crédit Agricole","Société Générale","Groupe BPCE","La Banque Postale"],status:"Planned"},
 {code:"NL",name:"Netherlands",currency:"EUR",currencyName:"Euro",region:"Europe",banks:["ING","ABN AMRO","Rabobank","bunq"],status:"Planned"},
 {code:"ES",name:"Spain",currency:"EUR",currencyName:"Euro",region:"Europe",banks:["Banco Santander","BBVA","CaixaBank","Banco Sabadell"],status:"Planned"},
 {code:"IT",name:"Italy",currency:"EUR",currencyName:"Euro",region:"Europe",banks:["Intesa Sanpaolo","UniCredit","Banco BPM","BPER Banca"],status:"Planned"},
 {code:"CH",name:"Switzerland",currency:"CHF",currencyName:"Swiss franc",region:"Europe",banks:["UBS","PostFinance","Raiffeisen Switzerland","Zürcher Kantonalbank"],status:"Planned"},
 {code:"SE",name:"Sweden",currency:"SEK",currencyName:"Swedish krona",region:"Europe",banks:["Swedbank","SEB","Handelsbanken","Nordea"],status:"Planned"},
 {code:"DK",name:"Denmark",currency:"DKK",currencyName:"Danish krone",region:"Europe",banks:["Danske Bank","Nordea Denmark","Jyske Bank","Nykredit"],status:"Planned"},
 {code:"IE",name:"Ireland",currency:"EUR",currencyName:"Euro",region:"Europe",banks:["AIB","Bank of Ireland","Permanent TSB","Revolut"],status:"Planned"},
 {code:"PL",name:"Poland",currency:"PLN",currencyName:"Polish złoty",region:"Europe",banks:["PKO Bank Polski","Bank Pekao","Santander Bank Polska","mBank"],status:"Planned"},
 {code:"JP",name:"Japan",currency:"JPY",currencyName:"Japanese yen",region:"East Asia",banks:["MUFG Bank","Mizuho Bank","Sumitomo Mitsui Banking Corporation","Resona Bank","SBI Shinsei Bank"],status:"Planned"},
 {code:"SG",name:"Singapore",currency:"SGD",currencyName:"Singapore dollar",region:"Southeast Asia",banks:["DBS","OCBC","UOB","Standard Chartered Singapore","Trust Bank","GXS Bank"],status:"Planned"},
 {code:"MY",name:"Malaysia",currency:"MYR",currencyName:"Malaysian ringgit",region:"Southeast Asia",banks:["Maybank","CIMB Bank","Public Bank","RHB Bank","Hong Leong Bank","GXBank"],status:"Planned"},
 {code:"PH",name:"Philippines",currency:"PHP",currencyName:"Philippine peso",region:"Southeast Asia",banks:["BDO Unibank","Bank of the Philippine Islands","Metrobank","UnionBank","Land Bank of the Philippines"],status:"Planned"},
 {code:"BR",name:"Brazil",currency:"BRL",currencyName:"Brazilian real",region:"South America",banks:["Itaú Unibanco","Banco do Brasil","Caixa Econômica Federal","Bradesco","Santander Brasil","Nubank"],status:"Planned"},
 {code:"MX",name:"Mexico",currency:"MXN",currencyName:"Mexican peso",region:"North America",banks:["BBVA México","Banamex","Santander México","HSBC México","Scotiabank México"],status:"Planned"},
 {code:"AE",name:"United Arab Emirates",currency:"AED",currencyName:"UAE dirham",region:"Middle East",banks:["First Abu Dhabi Bank","Emirates NBD","Abu Dhabi Commercial Bank","Dubai Islamic Bank","Mashreq","Wio Bank"],status:"Planned"},
 {code:"SA",name:"Saudi Arabia",currency:"SAR",currencyName:"Saudi riyal",region:"Middle East",banks:["Saudi National Bank","Al Rajhi Bank","Riyad Bank","Saudi Awwal Bank","Alinma Bank"],status:"Planned"},
 {code:"EG",name:"Egypt",currency:"EGP",currencyName:"Egyptian pound",region:"North Africa",banks:["National Bank of Egypt","Banque Misr","Commercial International Bank","QNB Alahli","AlexBank"],status:"Planned"},
 {code:"MA",name:"Morocco",currency:"MAD",currencyName:"Moroccan dirham",region:"North Africa",banks:["Attijariwafa Bank","Bank of Africa","Banque Centrale Populaire","CIH Bank"],status:"Planned"},
 {code:"TR",name:"Türkiye",currency:"TRY",currencyName:"Turkish lira",region:"West Asia",banks:["Ziraat Bankası","Türkiye İş Bankası","VakıfBank","Garanti BBVA","Akbank"],status:"Planned"},
 {code:"ID",name:"Indonesia",currency:"IDR",currencyName:"Indonesian rupiah",region:"Southeast Asia",banks:["Bank Central Asia","Bank Mandiri","Bank Rakyat Indonesia","Bank Negara Indonesia","Bank Syariah Indonesia","Bank Jago","SeaBank Indonesia"],status:"Planned"},
 {code:"TH",name:"Thailand",currency:"THB",currencyName:"Thai baht",region:"Southeast Asia",banks:["Bangkok Bank","Kasikornbank","Siam Commercial Bank","Krungthai Bank","Krungsri","ttb"],status:"Planned"},
 {code:"VN",name:"Vietnam",currency:"VND",currencyName:"Vietnamese đồng",region:"Southeast Asia",banks:["Vietcombank","BIDV","VietinBank","MB Bank","Techcombank","TPBank"],status:"Planned"},
 {code:"KR",name:"South Korea",currency:"KRW",currencyName:"South Korean won",region:"East Asia",banks:["KB Kookmin Bank","Shinhan Bank","Hana Bank","Woori Bank","KakaoBank","Toss Bank"],status:"Planned"},
 {code:"CN",name:"China",currency:"CNY",currencyName:"Renminbi",region:"East Asia",banks:["Industrial and Commercial Bank of China","China Construction Bank","Agricultural Bank of China","Bank of China","China Merchants Bank"],status:"Planned"},
 {code:"HK",name:"Hong Kong",currency:"HKD",currencyName:"Hong Kong dollar",region:"East Asia",banks:["HSBC Hong Kong","Bank of China (Hong Kong)","Hang Seng Bank","Standard Chartered Hong Kong","ZA Bank","Mox Bank"],status:"Planned"},
 {code:"TW",name:"Taiwan",currency:"TWD",currencyName:"New Taiwan dollar",region:"East Asia",banks:["CTBC Bank","Cathay United Bank","Taiwan Cooperative Bank","E.SUN Bank","LINE Bank Taiwan"],status:"Planned"},
 {code:"PK",name:"Pakistan",currency:"PKR",currencyName:"Pakistani rupee",region:"South Asia",banks:["HBL","National Bank of Pakistan","United Bank Limited","Meezan Bank","MCB Bank","Easypaisa","JazzCash"],status:"Planned"},
 {code:"BD",name:"Bangladesh",currency:"BDT",currencyName:"Bangladeshi taka",region:"South Asia",banks:["Dutch-Bangla Bank","BRAC Bank","The City Bank","Eastern Bank","Islami Bank Bangladesh","bKash"],status:"Planned"},
 {code:"LK",name:"Sri Lanka",currency:"LKR",currencyName:"Sri Lankan rupee",region:"South Asia",banks:["Bank of Ceylon","People's Bank","Commercial Bank of Ceylon","Hatton National Bank","Sampath Bank"],status:"Planned"},
 {code:"UG",name:"Uganda",currency:"UGX",currencyName:"Ugandan shilling",region:"East Africa",banks:["Stanbic Bank Uganda","Centenary Bank","Absa Bank Uganda","DFCU Bank","Equity Bank Uganda"],status:"Planned"},
 {code:"TZ",name:"Tanzania",currency:"TZS",currencyName:"Tanzanian shilling",region:"East Africa",banks:["CRDB Bank","NMB Bank","NBC Tanzania","Absa Bank Tanzania","Stanbic Bank Tanzania"],status:"Planned"},
 {code:"RW",name:"Rwanda",currency:"RWF",currencyName:"Rwandan franc",region:"East Africa",banks:["Bank of Kigali","I&M Bank Rwanda","Equity Bank Rwanda","Cogebanque","BK Group"],status:"Planned"},
 {code:"ZM",name:"Zambia",currency:"ZMW",currencyName:"Zambian kwacha",region:"Southern Africa",banks:["Zanaco","Stanbic Bank Zambia","Absa Bank Zambia","First National Bank Zambia","Indo Zambia Bank"],status:"Planned"},
 {code:"SN",name:"Senegal",currency:"XOF",currencyName:"West African CFA franc",region:"West Africa",banks:["CBAO Groupe Attijariwafa","Société Générale Sénégal","Ecobank Sénégal","Banque Atlantique Sénégal","Orabank Sénégal"],status:"Planned"},
 {code:"CI",name:"Côte d’Ivoire",currency:"XOF",currencyName:"West African CFA franc",region:"West Africa",banks:["Société Générale Côte d’Ivoire","Ecobank Côte d’Ivoire","NSIA Banque","Orange Bank Africa","Banque Atlantique"],status:"Planned"},
 {code:"CM",name:"Cameroon",currency:"XAF",currencyName:"Central African CFA franc",region:"Central Africa",banks:["Afriland First Bank","Société Générale Cameroun","BICEC","Ecobank Cameroon","UBA Cameroon"],status:"Planned"},
 {code:"BW",name:"Botswana",currency:"BWP",currencyName:"Botswana pula",region:"Southern Africa",banks:["First National Bank Botswana","Stanbic Bank Botswana","Absa Bank Botswana","Bank Gaborone"],status:"Planned"},
 {code:"NA",name:"Namibia",currency:"NAD",currencyName:"Namibian dollar",region:"Southern Africa",banks:["Bank Windhoek","FNB Namibia","Standard Bank Namibia","Nedbank Namibia"],status:"Planned"},
 {code:"ET",name:"Ethiopia",currency:"ETB",currencyName:"Ethiopian birr",region:"East Africa",banks:["Commercial Bank of Ethiopia","Awash Bank","Dashen Bank","Bank of Abyssinia","Cooperative Bank of Oromia"],status:"Planned"},
 {code:"QA",name:"Qatar",currency:"QAR",currencyName:"Qatari riyal",region:"Middle East",banks:["Qatar National Bank","Commercial Bank of Qatar","Doha Bank","Qatar Islamic Bank","Dukhan Bank"],status:"Planned"},
 {code:"BH",name:"Bahrain",currency:"BHD",currencyName:"Bahraini dinar",region:"Middle East",banks:["National Bank of Bahrain","Bank of Bahrain and Kuwait","Ahli United Bank","Bahrain Islamic Bank","ila Bank"],status:"Planned"},
 {code:"KW",name:"Kuwait",currency:"KWD",currencyName:"Kuwaiti dinar",region:"Middle East",banks:["National Bank of Kuwait","Kuwait Finance House","Gulf Bank","Burgan Bank","Boubyan Bank"],status:"Planned"},
 {code:"OM",name:"Oman",currency:"OMR",currencyName:"Omani rial",region:"Middle East",banks:["Bank Muscat","National Bank of Oman","Bank Dhofar","Sohar International","Ahli Bank"],status:"Planned"},
 {code:"JO",name:"Jordan",currency:"JOD",currencyName:"Jordanian dinar",region:"West Asia",banks:["Arab Bank","Housing Bank for Trade and Finance","Jordan Kuwait Bank","Bank al Etihad","Cairo Amman Bank"],status:"Planned"},
 {code:"IL",name:"Israel",currency:"ILS",currencyName:"Israeli new shekel",region:"West Asia",banks:["Bank Leumi","Bank Hapoalim","Israel Discount Bank","Mizrahi-Tefahot Bank","ONE ZERO"],status:"Planned"},
 {code:"AR",name:"Argentina",currency:"ARS",currencyName:"Argentine peso",region:"South America",banks:["Banco Nación","Banco Galicia","Banco Santander Argentina","BBVA Argentina","Ualá"],status:"Planned"},
 {code:"CL",name:"Chile",currency:"CLP",currencyName:"Chilean peso",region:"South America",banks:["BancoEstado","Banco de Chile","Banco Santander Chile","BCI","Banco Falabella"],status:"Planned"},
 {code:"CO",name:"Colombia",currency:"COP",currencyName:"Colombian peso",region:"South America",banks:["Bancolombia","Banco de Bogotá","Davivienda","BBVA Colombia","Nequi"],status:"Planned"},
 {code:"PE",name:"Peru",currency:"PEN",currencyName:"Peruvian sol",region:"South America",banks:["BCP","BBVA Perú","Interbank","Scotiabank Perú","Banco Pichincha"],status:"Planned"},
 {code:"UY",name:"Uruguay",currency:"UYU",currencyName:"Uruguayan peso",region:"South America",banks:["Banco República","Banco Itaú Uruguay","Santander Uruguay","Scotiabank Uruguay"],status:"Planned"}
];
function BankingCountryWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [search,setSearch]=useState("");
 const [region,setRegion]=useState("All regions");
 const [selected,setSelected]=useState("NG");
 const [bankSearch,setBankSearch]=useState("");
 const [showDetails,setShowDetails]=useState(false);
 const current=marketSamples.find(x=>x.code===selected)||marketSamples[0];
 const regions=["All regions",...Array.from(new Set(marketSamples.map(x=>x.region)))];
 const visible=marketSamples.filter(x=>(region==="All regions"||x.region===region)&&[x.name,x.code,x.currency].join(" ").toLowerCase().includes(search.toLowerCase()));
 const banks=current.banks.filter(x=>x.toLowerCase().includes(bankSearch.toLowerCase()));
 return <section className="operations-page markets-page">
 <div className="page-heading staff-heading"><div><div className="eyebrow">GLOBAL OPERATIONS / MARKET DIRECTORY</div><h1>Banking across borders.<br className="mobile-break"/> One governed directory.</h1><p>Organise supported markets, local currencies and bank directory concepts for a future customer experience.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
 <div className="sample-notice"><span className="sample-mark"><Globe2 size={16}/></span><div><strong>Illustrative market directory — no banking connection</strong><p>Country and institution names are reference examples only. No bank accounts, payment rails, account numbers, balances or verification are accessed.</p></div></div>
 <div className="markets-hero"><div><span className="eyebrow">MARKET COVERAGE PREVIEW</span><h2>Build a consistent global banking experience.</h2><p>Explore sample markets, currencies and institution names. Production coverage requires verified institution data and compliant integrations in each jurisdiction.</p><div className="markets-hero-stats"><span><strong>{marketSamples.length.toString().padStart(2,"0")}</strong> sample markets</span><span><strong>{marketSamples.reduce((n,x)=>n+x.banks.length,0)}</strong> directory examples</span><span><strong>{new Set(marketSamples.map(x=>x.region)).size}</strong> regions</span></div></div><div className="markets-globe-art"><div className="globe-ring"><Globe2 size={62}/><span className="globe-dot dot-one"/><span className="globe-dot dot-two"/><span className="globe-dot dot-three"/></div><div className="globe-caption">CONNECTED MARKET CONCEPT</div></div></div>
 <div className="markets-layout"><section className="markets-directory"><div className="markets-section-title"><div><span className="eyebrow">01 / COUNTRY DIRECTORY</span><h2>Markets and currencies</h2></div><span>{visible.length} shown</span></div><div className="markets-filters"><label className="markets-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search country or currency"/></label><select value={region} onChange={e=>setRegion(e.target.value)} aria-label="Filter by region">{regions.map(x=><option key={x}>{x}</option>)}</select></div><div className="market-list">{visible.map(item=><button key={item.code} className={selected===item.code?"market-row selected":"market-row"} onClick={()=>{setSelected(item.code);setBankSearch("");setShowDetails(false);}}><span className="market-flag">{item.code}</span><span className="market-name"><strong>{item.name}</strong><small>{item.region} · {item.currency}</small></span><span className={item.status==="Preview"?"market-status preview":"market-status planned"}>{item.status}</span><ChevronRight size={15}/></button>)}{visible.length===0&&<div className="markets-empty">No sample markets match this search.</div>}</div></section>
 <section className="market-detail"><div className="markets-section-title"><div><span className="eyebrow">02 / MARKET PROFILE</span><h2>{current.name}</h2></div><span className={current.status==="Preview"?"market-status preview":"market-status planned"}>{current.status}</span></div><div className="market-currency-card"><div className="currency-symbol">{currencySymbols[current.currency]||current.currency}</div><div><small>OFFICIAL CURRENCY CODE</small><strong>{current.currency}</strong><span>{current.currencyName}</span></div><span className="currency-region">{current.region}</span></div><div className="markets-section-title banks-title"><div><span className="eyebrow">03 / INSTITUTION DIRECTORY</span><h3>Banking institutions</h3></div><span>{current.banks.length} examples</span></div><label className="markets-search bank-search"><Search size={14}/><input value={bankSearch} onChange={e=>setBankSearch(e.target.value)} placeholder="Search institutions"/></label><div className="bank-list">{banks.map(bank=><div className="bank-row" key={bank}><span className="bank-monogram">{bank.split(/\s+/).map(x=>x[0]).slice(0,2).join("")}</span><span><strong>{bank}</strong><small>Institution example · not connected</small></span><span className={digitalBankNames.has(bank)?"bank-preview-tag digital":"bank-preview-tag"}>{digitalBankNames.has(bank)?"Digital-first":"Directory"}</span></div>)}{banks.length===0&&<div className="markets-empty">No institutions match this search.</div>}</div><button className="market-detail-toggle" onClick={()=>setShowDetails(x=>!x)}>{showDetails?"Hide":"View"} market configuration notes <ChevronDown size={14}/></button>{showDetails&&<div className="market-notes"><strong>Future configuration requirements</strong><ul><li>Verified country and currency reference source</li><li>Institution identifiers and supported account types</li><li>Regulated open-banking or payment provider integration</li><li>Local consent, privacy, retention and audit controls</li><li>Market-specific product and disclosure approval</li></ul></div>}</section></div>
 <section className="markets-governance"><div><span className="eyebrow">GLOBAL DATA GOVERNANCE</span><h3>Reliable directory data before live banking connections.</h3><p>Names and availability must be validated against authoritative local sources. Institution logos and account verification require licensed data providers or approved institution assets; sample monograms here are placeholders.</p></div><div className="markets-governance-grid"><span><ShieldCheck size={14}/> Verified institution sources</span><span><KeyRound size={14}/> Secure provider credentials</span><span><FileCheck2 size={14}/> Explicit customer consent</span><span><Globe2 size={14}/> Country-specific compliance</span><span><Activity size={14}/> Provider health monitoring</span><span><Lock size={14}/> Encrypted data handling</span></div></section>
 <div className="pricing-footer-actions"><span><ShieldCheck size={14}/> Directory examples only. No bank connection is active.</span><button className="analytics-export-button" onClick={()=>onNotice("Institution verification")}>Review data readiness</button><button className="products-archive-button" onClick={()=>onNotice("Market configuration")}>Configure market preview <ArrowRight size={13}/></button></div>
 </section>;
}




type RepaymentSample={id:string;caseId:string;product:string;period:string;due:string;amount:string;currency:string;status:"Scheduled"|"Awaiting review"|"Recorded"|"Past due (sample)";channel:string};
const repaymentSamples:RepaymentSample[]=[
 {id:"RP-2048",caseId:"LN-1042",product:"Personal Flex · demo",period:"01 / 12",due:"04 Dec 2026",amount:"₦145,000",currency:"NGN",status:"Scheduled",channel:"Bank transfer · not connected"},
 {id:"RP-2047",caseId:"LN-1038",product:"Small Business · demo",period:"03 / 18",due:"02 Dec 2026",amount:"₦280,000",currency:"NGN",status:"Awaiting review",channel:"Manual review example"},
 {id:"RP-2046",caseId:"LN-1031",product:"Vehicle Finance · demo",period:"06 / 24",due:"28 Nov 2026",amount:"₦196,500",currency:"NGN",status:"Recorded",channel:"Sample ledger entry"},
 {id:"RP-2045",caseId:"LN-1029",product:"Education Support · demo",period:"02 / 10",due:"25 Nov 2026",amount:"₦82,000",currency:"NGN",status:"Past due (sample)",channel:"No payment event"},
 {id:"RP-2044",caseId:"LN-1024",product:"Property Development · demo",period:"04 / 36",due:"18 Dec 2026",amount:"₦540,000",currency:"NGN",status:"Scheduled",channel:"Bank transfer · not connected"},
 {id:"RP-2043",caseId:"LN-1017",product:"Healthcare Access · demo",period:"01 / 08",due:"15 Dec 2026",amount:"₦64,000",currency:"NGN",status:"Scheduled",channel:"Not configured"}
];
function RepaymentOversightWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [filter,setFilter]=useState("All items");
 const [query,setQuery]=useState("");
 const [selected,setSelected]=useState("RP-2048");
 const [tab,setTab]=useState<"schedule"|"activity"|"controls">("schedule");
 const [showSchedule,setShowSchedule]=useState(false);
 const rows=repaymentSamples.filter(x=>(filter==="All items"||x.status===filter)&&[x.id,x.caseId,x.product,x.status].join(" ").toLowerCase().includes(query.toLowerCase()));
 const current=repaymentSamples.find(x=>x.id===selected)||repaymentSamples[0];
 const counts={scheduled:repaymentSamples.filter(x=>x.status==="Scheduled").length,review:repaymentSamples.filter(x=>x.status==="Awaiting review").length,recorded:repaymentSamples.filter(x=>x.status==="Recorded").length,exceptions:repaymentSamples.filter(x=>x.status==="Past due (sample)").length};
 const statusClass=(status:string)=>status==="Recorded"?"recorded":status==="Awaiting review"?"review":status==="Past due (sample)"?"exception":"scheduled";
 const notice=(action:string)=>onNotice(action+" is disabled in this demonstration. No repayment, collection, balance or account record was changed.");
 return <section className="operations-page repayments-page">
 <div className="page-heading staff-heading"><div><div className="eyebrow">SERVICING OPERATIONS / REPAYMENT OVERSIGHT</div><h1>Repayment visibility.<br className="mobile-break"/> Controlled servicing.</h1><p>Review illustrative repayment schedules, servicing events and operational controls in one workspace.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
 <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Fictional repayment data — no payment processing</strong><p>Every account, amount, due date and status below is synthetic. No collections, bank transfers, payment initiation, customer balance or ledger activity is available.</p></div></div>
 <div className="repayment-hero"><div><span className="eyebrow">SERVICING CONTROL CENTRE</span><h2>Keep every servicing event visible.</h2><p>Separate schedule monitoring from payment execution. Future production servicing requires secure ledger reconciliation, authorised access and customer-protection controls.</p><div className="repayment-hero-pills"><span><i className="repay-pulse"/> Monitoring preview</span><span><ShieldCheck size={12}/> Read-only sample</span></div></div><div className="repayment-hero-art"><div className="repayment-orbit"><WalletCards size={44}/><span className="orbit-check"><CheckCircle2 size={15}/></span></div><small>CONTROLLED SERVICING</small></div></div>
 <div className="repayment-metrics"><article><span className="repay-metric-icon blue"><CalendarDays size={16}/></span><small>Scheduled examples</small><strong>{counts.scheduled.toString().padStart(2,"0")}</strong><em>Future schedule rows</em></article><article><span className="repay-metric-icon amber"><Clock3 size={16}/></span><small>Awaiting review</small><strong>{counts.review.toString().padStart(2,"0")}</strong><em>Manual review examples</em></article><article><span className="repay-metric-icon green"><CheckCircle2 size={16}/></span><small>Recorded examples</small><strong>{counts.recorded.toString().padStart(2,"0")}</strong><em>Not a live ledger</em></article><article><span className="repay-metric-icon red"><AlertCircle size={16}/></span><small>Exceptions (sample)</small><strong>{counts.exceptions.toString().padStart(2,"0")}</strong><em>Illustrative only</em></article></div>
 <div className="repayment-tabs" role="tablist" aria-label="Repayment workspace sections"><button role="tab" aria-selected={tab==="schedule"} className={tab==="schedule"?"active":""} onClick={()=>setTab("schedule")}><CalendarDays size={14}/> Schedule overview</button><button role="tab" aria-selected={tab==="activity"} className={tab==="activity"?"active":""} onClick={()=>setTab("activity")}><Activity size={14}/> Servicing activity</button><button role="tab" aria-selected={tab==="controls"} className={tab==="controls"?"active":""} onClick={()=>setTab("controls")}><ShieldCheck size={14}/> Governance controls</button></div>
 {tab==="schedule"&&<div className="repayment-workspace-grid"><section className="repayment-queue"><div className="repayment-section-head"><div><span className="eyebrow">01 / REPAYMENT REGISTER</span><h2>Schedule register</h2></div><span>{rows.length} records</span></div><div className="repayment-filters"><label className="markets-search"><Search size={14}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search reference or product"/></label><select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Filter repayment status">{["All items","Scheduled","Awaiting review","Recorded","Past due (sample)"].map(x=><option key={x}>{x}</option>)}</select></div><div className="repayment-table-wrap"><table className="repayment-table"><thead><tr><th>REFERENCE</th><th>DUE DATE</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{rows.map(item=><tr key={item.id} className={selected===item.id?"selected":""} onClick={()=>setSelected(item.id)}><td><strong>{item.id}</strong><small>{item.caseId} · {item.product}</small></td><td>{item.due}</td><td>{item.amount}</td><td><span className={"repayment-status "+statusClass(item.status)}>{item.status}</span></td></tr>)}{rows.length===0&&<tr><td colSpan={4} className="repayment-no-results">No sample entries match this filter.</td></tr>}</tbody></table></div><div className="repayment-table-foot"><span>All amounts are fictional examples</span><button onClick={()=>notice("Schedule export")}>Export preview <ArrowDownRight size={13}/></button></div></section>
 <aside className="repayment-detail"><div className="repayment-section-head"><div><span className="eyebrow">02 / SELECTED SCHEDULE</span><h2>Repayment detail</h2></div><span className="repayment-ref">{current.id}</span></div><div className="repayment-amount-card"><small>ILLUSTRATIVE SCHEDULE AMOUNT</small><strong>{current.amount}</strong><span>{current.currency} · {current.period} instalment</span></div><div className="repayment-detail-list"><div><span>Application reference</span><strong>{current.caseId}</strong></div><div><span>Product concept</span><strong>{current.product}</strong></div><div><span>Scheduled date</span><strong>{current.due}</strong></div><div><span>Schedule status</span><strong><i className={"repayment-status-dot "+statusClass(current.status)}/>{current.status}</strong></div><div><span>Recorded channel</span><strong>{current.channel}</strong></div></div><button className="repayment-schedule-toggle" onClick={()=>setShowSchedule(x=>!x)}>{showSchedule?"Hide":"View"} sample schedule breakdown <ChevronDown size={14}/></button>{showSchedule&&<div className="repayment-mini-schedule"><span><i/>Previous period <strong>Illustrative</strong></span><span><i/>Selected period <strong>{current.amount}</strong></span><span><i/>Next period <strong>Not calculated</strong></span></div>}<div className="repayment-disabled-actions"><button disabled title="Payment execution is not configured"><Banknote size={14}/> Record payment</button><button disabled title="Collections are not configured"><Bell size={14}/> Send reminder</button></div><small className="repayment-disabled-note">Actions disabled until regulated servicing, consent and audit services exist.</small></aside></div>}
 {tab==="activity"&&<section className="repayment-activity-panel"><div className="repayment-section-head"><div><span className="eyebrow">03 / EVENT TRACE</span><h2>Servicing activity timeline</h2></div><span>Sample events</span></div><div className="repayment-timeline"><article><span className="timeline-marker blue"><CalendarDays size={14}/></span><div><strong>Schedule created · sample</strong><p>RP-2048 was added to the illustrative schedule register.</p><small>01 Dec 2026 · Demo event</small></div><span className="repayment-status scheduled">Preview</span></article><article><span className="timeline-marker amber"><Clock3 size={14}/></span><div><strong>Manual review requested · sample</strong><p>RP-2047 is awaiting a hypothetical reconciliation review.</p><small>30 Nov 2026 · Demo event</small></div><span className="repayment-status review">Preview</span></article><article><span className="timeline-marker green"><CheckCircle2 size={14}/></span><div><strong>Entry marked recorded · sample</strong><p>RP-2046 illustrates a reconciled ledger event without any underlying payment.</p><small>28 Nov 2026 · Demo event</small></div><span className="repayment-status recorded">Preview</span></article><article><span className="timeline-marker red"><AlertCircle size={14}/></span><div><strong>Schedule exception · sample</strong><p>RP-2045 demonstrates how a servicing exception could be surfaced for review.</p><small>25 Nov 2026 · Demo event</small></div><span className="repayment-status exception">Preview</span></article></div></section>}
 {tab==="controls"&&<section className="repayment-controls-panel"><div className="repayment-section-head"><div><span className="eyebrow">04 / PRODUCTION READINESS</span><h2>Safeguards before servicing goes live</h2></div><span className="repayment-status review">Not configured</span></div><div className="repayment-control-grid">{[["Ledger integrity","Immutable double-entry ledger, reconciliation and correction controls"],["Payment provider security","Approved providers, secure credential vault and signed webhooks"],["Customer consent","Clear payment authorisation, revocation and communication preferences"],["Access governance","Least privilege, maker-checker approvals and staff audit trail"],["Customer protection","Transparent schedules, accessible support and fair exception handling"],["Operational resilience","Idempotency, retries, monitoring and dispute escalation"]].map(x=><article key={x[0]}><span><ShieldCheck size={16}/></span><div><strong>{x[0]}</strong><p>{x[1]}</p></div><em>Required</em></article>)}</div><div className="repayment-control-warning"><Lock size={16}/><p><strong>No live financial operations are enabled.</strong> Do not add customer account details or provider credentials to this preview. Production services need a separate security and compliance implementation.</p></div></section>}
 <div className="repayment-footer"><span><ShieldCheck size={14}/> Read-only demonstration using synthetic data</span><button onClick={()=>notice("Servicing configuration")}>Review servicing readiness</button></div>
 </section>;
}


type FundingSample={id:string;caseId:string;product:string;market:string;amount:string;currency:string;requested:string;status:"Draft"|"Awaiting dual approval"|"Ready for review"|"Released · sample"|"Exception · sample";owner:string;purpose:string};
const fundingSamples:FundingSample[]=[
 {id:"DS-3084",caseId:"LN-1042",product:"Personal Flex · demo",market:"Nigeria · NGN",amount:"₦2,400,000",currency:"NGN",requested:"29 Nov 2026",status:"Awaiting dual approval",owner:"Funding desk A",purpose:"Illustrative personal finance"},
 {id:"DS-3083",caseId:"LN-1038",product:"Small Business · demo",market:"Nigeria · NGN",amount:"₦8,750,000",currency:"NGN",requested:"28 Nov 2026",status:"Ready for review",owner:"Funding desk B",purpose:"Illustrative business working capital"},
 {id:"DS-3082",caseId:"LN-1031",product:"Vehicle Finance · demo",market:"Ghana · GHS",amount:"GH₵185,000",currency:"GHS",requested:"27 Nov 2026",status:"Released · sample",owner:"Funding desk A",purpose:"Illustrative vehicle purchase"},
 {id:"DS-3081",caseId:"LN-1029",product:"Education Support · demo",market:"Kenya · KES",amount:"KSh 640,000",currency:"KES",requested:"26 Nov 2026",status:"Exception · sample",owner:"Funding desk C",purpose:"Illustrative education expenses"},
 {id:"DS-3080",caseId:"LN-1024",product:"Property Development · demo",market:"Nigeria · NGN",amount:"₦24,000,000",currency:"NGN",requested:"24 Nov 2026",status:"Draft",owner:"Funding desk B",purpose:"Illustrative property project"},
 {id:"DS-3079",caseId:"LN-1017",product:"Healthcare Access · demo",market:"South Africa · ZAR",amount:"R92,000",currency:"ZAR",requested:"22 Nov 2026",status:"Awaiting dual approval",owner:"Funding desk C",purpose:"Illustrative healthcare expenses"}
];
function DisbursementManagementWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [filter,setFilter]=useState("All requests");
 const [query,setQuery]=useState("");
 const [selected,setSelected]=useState("DS-3084");
 const [tab,setTab]=useState<"pipeline"|"controls"|"audit">("pipeline");
 const [showChecklist,setShowChecklist]=useState(false);
 const rows=fundingSamples.filter(x=>(filter==="All requests"||x.status===filter)&&[x.id,x.caseId,x.product,x.market,x.status,x.owner].join(" ").toLowerCase().includes(query.toLowerCase()));
 const current=fundingSamples.find(x=>x.id===selected)||fundingSamples[0];
 const counts={draft:fundingSamples.filter(x=>x.status==="Draft").length,approval:fundingSamples.filter(x=>x.status==="Awaiting dual approval").length,ready:fundingSamples.filter(x=>x.status==="Ready for review").length,released:fundingSamples.filter(x=>x.status==="Released · sample").length};
 const statusClass=(status:string)=>status.startsWith("Released")?"released":status.startsWith("Exception")?"exception":status==="Ready for review"?"ready":status==="Awaiting dual approval"?"approval":"draft";
 const notice=(action:string)=>onNotice(action+" is disabled in this demonstration. No funds, bank instructions, customer accounts or financial records were changed.");
 return <section className="operations-page disbursements-page">
 <div className="page-heading staff-heading"><div><div className="eyebrow">FINANCIAL OPERATIONS / FUNDING CONTROL</div><h1>Funding with oversight.<br className="mobile-break"/> Disbursement with control.</h1><p>Review the illustrative funding pipeline, approval checkpoints and release governance in one operational workspace.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
 <div className="sample-notice"><span className="sample-mark"><ShieldCheck size={16}/></span><div><strong>Funding pipeline preview — no funds are transferred</strong><p>All applications, values, staff assignments and statuses are synthetic. There are no beneficiary details, bank instructions, payment integrations, loan balances or disbursement transactions.</p></div></div>
 <div className="funding-hero"><div><span className="eyebrow">DISBURSEMENT CONTROL CENTRE</span><h2>From approval to accountable release.</h2><p>A funding request should only progress after independent approval, verified documentation, confirmed terms and a traceable authorisation record.</p><div className="funding-hero-tags"><span><i/> Maker-checker model</span><span><ShieldCheck size={12}/> Read-only preview</span></div></div><div className="funding-hero-graphic"><div className="funding-orbit"><Banknote size={43}/><span><CheckCircle2 size={15}/></span></div><small>CONTROLLED FUNDING FLOW</small></div></div>
 <div className="funding-metrics"><article><span className="funding-metric-icon blue"><ClipboardCheck size={16}/></span><small>Draft requests</small><strong>{counts.draft.toString().padStart(2,"0")}</strong><em>Not submitted</em></article><article><span className="funding-metric-icon amber"><Users size={16}/></span><small>Dual approval</small><strong>{counts.approval.toString().padStart(2,"0")}</strong><em>Independent review</em></article><article><span className="funding-metric-icon violet"><Clock3 size={16}/></span><small>Ready for review</small><strong>{counts.ready.toString().padStart(2,"0")}</strong><em>Release checks pending</em></article><article><span className="funding-metric-icon green"><CheckCircle2 size={16}/></span><small>Released examples</small><strong>{counts.released.toString().padStart(2,"0")}</strong><em>No real transaction</em></article></div>
 <div className="funding-tabs" role="tablist" aria-label="Disbursement workspace sections"><button role="tab" aria-selected={tab==="pipeline"} className={tab==="pipeline"?"active":""} onClick={()=>setTab("pipeline")}><ClipboardCheck size={14}/> Funding pipeline</button><button role="tab" aria-selected={tab==="controls"} className={tab==="controls"?"active":""} onClick={()=>setTab("controls")}><ShieldCheck size={14}/> Release controls</button><button role="tab" aria-selected={tab==="audit"} className={tab==="audit"?"active":""} onClick={()=>setTab("audit")}><Activity size={14}/> Audit trail</button></div>
 {tab==="pipeline"&&<div className="funding-work-grid"><section className="funding-queue"><div className="funding-section-head"><div><span className="eyebrow">01 / FUNDING REGISTER</span><h2>Disbursement requests</h2></div><span>{rows.length} examples</span></div><div className="funding-filters"><label className="markets-search"><Search size={14}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search reference, product or market"/></label><select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Filter funding request status">{["All requests","Draft","Awaiting dual approval","Ready for review","Released · sample","Exception · sample"].map(x=><option key={x}>{x}</option>)}</select></div><div className="funding-table-wrap"><table className="funding-table"><thead><tr><th>REQUEST</th><th>MARKET</th><th>AMOUNT</th><th>STAGE</th></tr></thead><tbody>{rows.map(item=><tr key={item.id} className={selected===item.id?"selected":""} onClick={()=>setSelected(item.id)}><td><strong>{item.id}</strong><small>{item.caseId} · {item.product}</small></td><td>{item.market}</td><td>{item.amount}</td><td><span className={"funding-status "+statusClass(item.status)}>{item.status}</span></td></tr>)}{rows.length===0&&<tr><td colSpan={4} className="funding-empty">No sample requests match this filter.</td></tr>}</tbody></table></div><div className="funding-table-foot"><span>Amounts are fictitious planning examples</span><button onClick={()=>notice("Funding register export")}>Export preview <ArrowDownRight size={13}/></button></div></section>
 <aside className="funding-detail"><div className="funding-section-head"><div><span className="eyebrow">02 / REQUEST PROFILE</span><h2>Funding request</h2></div><span className="funding-ref">{current.id}</span></div><div className="funding-amount-card"><small>ILLUSTRATIVE REQUEST VALUE</small><strong>{current.amount}</strong><span>{current.currency} · {current.market}</span></div><div className="funding-detail-list"><div><span>Application reference</span><strong>{current.caseId}</strong></div><div><span>Product concept</span><strong>{current.product}</strong></div><div><span>Funding purpose</span><strong>{current.purpose}</strong></div><div><span>Request date</span><strong>{current.requested}</strong></div><div><span>Assigned desk</span><strong>{current.owner}</strong></div><div><span>Current stage</span><strong><i className={"funding-status-dot "+statusClass(current.status)}/>{current.status}</strong></div></div><button className="funding-checklist-toggle" onClick={()=>setShowChecklist(x=>!x)}>{showChecklist?"Hide":"View"} pre-release checklist <ChevronDown size={14}/></button>{showChecklist&&<div className="funding-checklist"><span><i/>Approved offer and signed agreement <b>Required</b></span><span><i/>Identity and ownership verification <b>Required</b></span><span><i/>Independent dual authorisation <b>Required</b></span><span><i/>Beneficiary verification by approved provider <b>Required</b></span><span><i/>Funding source and limits validation <b>Required</b></span><span><i/>Idempotent provider confirmation and ledger posting <b>Required</b></span></div>}<div className="funding-disabled-actions"><button disabled title="Release workflow is not connected"><Banknote size={14}/> Release funds</button><button disabled title="Approval workflow is not connected"><ClipboardCheck size={14}/> Approve request</button></div><small className="funding-disabled-note">No release or approval actions are active in this preview.</small></aside></div>}
 {tab==="controls"&&<section className="funding-controls-panel"><div className="funding-section-head"><div><span className="eyebrow">03 / RELEASE GOVERNANCE</span><h2>Pre-release control framework</h2></div><span className="funding-status approval">Not configured</span></div><div className="funding-stage-flow"><article><span>01</span><strong>Terms confirmed</strong><small>Approved offer, fees and customer acceptance</small></article><i/><article><span>02</span><strong>Evidence cleared</strong><small>Required documents and identity checks</small></article><i/><article><span>03</span><strong>Dual authorisation</strong><small>Separate preparer and approver roles</small></article><i/><article><span>04</span><strong>Provider confirmation</strong><small>Signed status callback and reconciliation</small></article></div><div className="funding-control-grid">{[["Segregation of duties","A request creator cannot approve their own funding instruction"],["Limit and exposure controls","Approved product, currency, country and funding limits"],["Beneficiary protection","Verified destination through an approved, regulated provider"],["Provider integrity","Secure credential vault, signed webhooks and idempotency"],["Ledger reconciliation","Immutable entries, settlement matching and exception handling"],["Customer communication","Clear notice, consent and traceable customer support"]].map(x=><article key={x[0]}><span><ShieldCheck size={16}/></span><div><strong>{x[0]}</strong><p>{x[1]}</p></div><em>Required</em></article>)}</div><div className="funding-control-warning"><Lock size={16}/><p><strong>Production funding is not configured.</strong> This workspace does not store beneficiary information, generate bank instructions or connect to a payment provider. Live disbursement requires separately reviewed financial, security and legal controls.</p></div></section>}
 {tab==="audit"&&<section className="funding-audit-panel"><div className="funding-section-head"><div><span className="eyebrow">04 / GOVERNED EVENT HISTORY</span><h2>Illustrative approval trail</h2></div><span>Sample events only</span></div><div className="funding-audit-list"><article><span className="funding-audit-icon blue"><FileCheck2 size={15}/></span><div><strong>Funding request prepared</strong><p>DS-3084 created as a synthetic example with a fictional amount and product reference.</p><small>29 Nov 2026 · Demo event · Funding desk A</small></div><span className="funding-status draft">Preview</span></article><article><span className="funding-audit-icon amber"><Users size={15}/></span><div><strong>Independent approval requested</strong><p>The example request illustrates a second-person review checkpoint before any release instruction.</p><small>29 Nov 2026 · Demo event · Control checkpoint</small></div><span className="funding-status approval">Preview</span></article><article><span className="funding-audit-icon green"><CheckCircle2 size={15}/></span><div><strong>Sample release event</strong><p>DS-3082 demonstrates a completed visual state only; no payment or bank transfer occurred.</p><small>27 Nov 2026 · Demo event · No settlement record</small></div><span className="funding-status released">Preview</span></article></div></section>}
 <div className="funding-footer"><span><ShieldCheck size={14}/> Synthetic funding examples · no live financial operations</span><button onClick={()=>notice("Funding governance review")}>Review funding readiness</button></div>
 </section>;
}

type RiskAlert = {
  id: string;
  caseRef: string;
  title: string;
  category: string;
  priority: "Priority review" | "Review" | "Informational";
  status: "New" | "In review" | "Escalated" | "Closed · sample";
  opened: string;
  source: string;
  summary: string;
  rationale: string;
};

const riskAlertSamples: RiskAlert[] = [
  {
    id: "RA-2408", caseRef: "CASE-1042", title: "Application velocity pattern",
    category: "Application behaviour", priority: "Priority review", status: "New",
    opened: "29 Nov 2026 · 09:42", source: "Synthetic application events",
    summary: "A demonstration event sequence crosses a configurable sample threshold.",
    rationale: "The example is shown to demonstrate how an explainable alert can point reviewers to a specific event pattern. It is not a conclusion about a person or application."
  },
  {
    id: "RA-2407", caseRef: "CASE-1038", title: "Document consistency flag",
    category: "Evidence consistency", priority: "Review", status: "In review",
    opened: "29 Nov 2026 · 08:16", source: "Synthetic evidence metadata",
    summary: "Illustrative document metadata does not align with a sample application field.",
    rationale: "The preview highlights a record-to-record inconsistency for human review. No document has been read, verified or rejected."
  },
  {
    id: "RA-2406", caseRef: "CASE-1031", title: "Repeated application pattern",
    category: "Application behaviour", priority: "Priority review", status: "Escalated",
    opened: "28 Nov 2026 · 16:35", source: "Synthetic application events",
    summary: "A fictional sequence contains repeated submissions within a sample time window.",
    rationale: "Repeated events may have legitimate explanations. A reviewer should check the source context and avoid treating the pattern as evidence of wrongdoing."
  },
  {
    id: "RA-2405", caseRef: "CASE-1029", title: "Session context changed",
    category: "Session integrity", priority: "Informational", status: "New",
    opened: "28 Nov 2026 · 13:08", source: "Synthetic session event",
    summary: "A sample session changed context during a demonstration journey.",
    rationale: "Session changes can occur for ordinary reasons. This informational example demonstrates careful triage without device fingerprinting or surveillance."
  },
  {
    id: "RA-2404", caseRef: "CASE-1024", title: "Profile field inconsistency",
    category: "Record consistency", priority: "Review", status: "Closed · sample",
    opened: "27 Nov 2026 · 11:24", source: "Synthetic profile metadata",
    summary: "Two fictional fields in the sample record use different formatting.",
    rationale: "The sample illustrates how a reviewer can document a benign explanation and close an alert without making a customer decision."
  }
];

const riskReviewSteps = [
  "Confirm the source event and its timestamp",
  "Check whether the sample signal has a valid explanation",
  "Compare only records the reviewer is authorised to access",
  "Record the rationale and any unresolved uncertainty",
  "Escalate to an appropriately authorised human reviewer when needed"
];

function FraudRiskWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
  const [query,setQuery] = useState("");
  const [priorityFilter,setPriorityFilter] = useState("All priorities");
  const [statusFilter,setStatusFilter] = useState("All statuses");
  const [selectedId,setSelectedId] = useState("RA-2408");
  const [tab,setTab] = useState<"overview"|"investigation"|"audit">("overview");
  const [checkedSteps,setCheckedSteps] = useState<string[]>([]);
  const current = riskAlertSamples.find(item=>item.id===selectedId) || riskAlertSamples[0];
  const filtered = riskAlertSamples.filter(item =>
    (priorityFilter==="All priorities" || item.priority===priorityFilter) &&
    (statusFilter==="All statuses" || item.status===statusFilter) &&
    [item.id,item.caseRef,item.title,item.category,item.status].join(" ").toLowerCase().includes(query.toLowerCase())
  );
  const counts = {
    priority: riskAlertSamples.filter(item=>item.priority==="Priority review").length,
    review: riskAlertSamples.filter(item=>item.priority==="Review").length,
    newItems: riskAlertSamples.filter(item=>item.status==="New").length,
    escalated: riskAlertSamples.filter(item=>item.status==="Escalated").length
  };
  const priorityClass = (value:string) => value==="Priority review" ? "priority" : value==="Review" ? "review" : "informational";
  const statusClass = (value:string) => value==="Escalated" ? "escalated" : value==="In review" ? "in-review" : value.startsWith("Closed") ? "closed" : "new";
  const previewAction = (action:string) => onNotice(action+" is a preview only. No alert, case, customer record or notification was changed.");
  const toggleStep = (step:string) => setCheckedSteps(previous=>previous.includes(step) ? previous.filter(item=>item!==step) : [...previous,step]);

  return <section className="operations-page risk-page">
    <div className="page-heading staff-heading">
      <div><div className="eyebrow">RISK & GOVERNANCE / INVESTIGATION OVERSIGHT</div><h1>Signals worth reviewing.<br className="mobile-break"/> Decisions kept human.</h1><p>Organise explainable operational alerts, review their source context and record a careful investigation path.</p></div>
      <button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button>
    </div>
    <div className="risk-preview-notice">
      <span><ShieldCheck size={17}/></span>
      <div><strong>Demonstration workspace — not a fraud detector</strong><p>Every alert and event below is synthetic. There is no live monitoring, customer profiling, credit score, automated fraud finding, account restriction or customer decision.</p></div>
      <b>PREVIEW ONLY</b>
    </div>
    <div className="risk-hero">
      <div className="risk-hero-copy"><span className="eyebrow">EXPLAINABLE ALERT MANAGEMENT</span><h2>Context before conclusions.</h2><p>Use clear event references, consistent review steps and accountable human oversight. An alert is a prompt to investigate, never proof of misconduct.</p>
        <div className="risk-hero-tags"><span><ShieldCheck size={13}/> Human-led review</span><span><FileSearch size={13}/> Traceable evidence</span><span><Lock size={13}/> Least-privilege access</span></div>
      </div>
      <div className="risk-hero-art"><div className="risk-shield"><ShieldCheck size={43}/><i/></div><small>GOVERNANCE FIRST</small></div>
    </div>
    <div className="risk-metrics">
      <article><span className="risk-metric-icon red"><AlertCircle size={17}/></span><small>Priority review examples</small><strong>{counts.priority}</strong><em>Synthetic high-attention patterns</em></article>
      <article><span className="risk-metric-icon amber"><FileSearch size={17}/></span><small>Review examples</small><strong>{counts.review}</strong><em>Require context, not assumptions</em></article>
      <article><span className="risk-metric-icon blue"><Clock3 size={17}/></span><small>New sample alerts</small><strong>{counts.newItems}</strong><em>Illustrative queue state</em></article>
      <article><span className="risk-metric-icon violet"><Users size={17}/></span><small>Escalated examples</small><strong>{counts.escalated}</strong><em>Human review path preview</em></article>
    </div>
    <div className="risk-tabs" role="tablist" aria-label="Risk workspace sections">
      <button className={tab==="overview"?"active":""} onClick={()=>setTab("overview")}><LayoutDashboard size={14}/> Alert overview</button>
      <button className={tab==="investigation"?"active":""} onClick={()=>setTab("investigation")}><ClipboardCheck size={14}/> Investigation checklist</button>
      <button className={tab==="audit"?"active":""} onClick={()=>setTab("audit")}><Activity size={14}/> Review history</button>
    </div>
    {tab==="overview" && <div className="risk-work-grid">
      <section className="risk-queue">
        <div className="risk-section-head"><div><span className="eyebrow">SAMPLE ALERT REGISTER</span><h2>Review queue</h2></div><span>{filtered.length} of {riskAlertSamples.length} examples</span></div>
        <div className="risk-filters">
          <div className="risk-search"><Search size={14}/><input aria-label="Search alerts" placeholder="Search reference, event or category" value={query} onChange={event=>setQuery(event.target.value)}/></div>
          <select aria-label="Filter by priority" value={priorityFilter} onChange={event=>setPriorityFilter(event.target.value)}><option>All priorities</option><option>Priority review</option><option>Review</option><option>Informational</option></select>
          <select aria-label="Filter by status" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option>All statuses</option><option>New</option><option>In review</option><option>Escalated</option><option>Closed · sample</option></select>
        </div>
        <div className="risk-alert-list">
          {filtered.map(item=><button key={item.id} className={selectedId===item.id?"risk-alert-row selected":"risk-alert-row"} onClick={()=>{setSelectedId(item.id);setCheckedSteps([]);}}>
            <span className={"risk-alert-symbol "+priorityClass(item.priority)}><AlertCircle size={15}/></span>
            <span className="risk-alert-main"><strong>{item.title}</strong><small>{item.id} · {item.caseRef} · {item.category}</small><em>{item.opened}</em></span>
            <span className="risk-alert-meta"><b className={"risk-priority "+priorityClass(item.priority)}>{item.priority}</b><i className={"risk-status "+statusClass(item.status)}>{item.status}</i></span>
            <ChevronRight size={15}/>
          </button>)}
          {filtered.length===0 && <div className="risk-empty"><Search size={19}/><strong>No matching sample alerts</strong><span>Change the search term or filters to view the demonstration queue.</span></div>}
        </div>
        <div className="risk-queue-foot"><span><ShieldCheck size={13}/> Synthetic records only</span><span>Latest sample event: 29 Nov 2026</span></div>
      </section>
      <aside className="risk-detail">
        <div className="risk-section-head"><div><span className="eyebrow">SELECTED ALERT</span><h2>{current.id}</h2></div><b className={"risk-status "+statusClass(current.status)}>{current.status}</b></div>
        <div className="risk-detail-title"><span className={"risk-alert-symbol "+priorityClass(current.priority)}><AlertCircle size={17}/></span><div><h3>{current.title}</h3><span>{current.category}</span></div></div>
        <div className="risk-detail-priority"><span>Demonstration priority</span><b className={"risk-priority "+priorityClass(current.priority)}>{current.priority}</b></div>
        <p className="risk-summary">{current.summary}</p>
        <div className="risk-detail-fields"><div><span>Linked sample case</span><strong>{current.caseRef}</strong></div><div><span>Opened</span><strong>{current.opened}</strong></div><div><span>Event source</span><strong>{current.source}</strong></div></div>
        <div className="risk-rationale"><strong><ShieldCheck size={14}/> Why this example is flagged</strong><p>{current.rationale}</p></div>
        <div className="risk-detail-actions"><button onClick={()=>previewAction("Assign to reviewer")}><UserRound size={13}/> Assign for review</button><button onClick={()=>previewAction("Escalate alert")}><ArrowRight size={13}/> Escalate</button></div>
        <small className="risk-disabled-note">Assignment and escalation are not connected to a live case system.</small>
      </aside>
    </div>}
    {tab==="investigation" && <section className="risk-investigation">
      <div className="risk-section-head"><div><span className="eyebrow">HUMAN REVIEW FRAMEWORK</span><h2>Structured investigation checklist</h2></div><span>{checkedSteps.length} of {riskReviewSteps.length} reviewed</span></div>
      <p className="risk-investigation-intro">Use a consistent, evidence-led process. Reviewers should be able to explain what was checked, what remains uncertain and why an alert was closed or escalated.</p>
      <div className="risk-checklist">
        {riskReviewSteps.map((step,index)=><button key={step} className={checkedSteps.includes(step)?"risk-check-step checked":"risk-check-step"} onClick={()=>toggleStep(step)}><span>{checkedSteps.includes(step)?<CheckCircle2 size={17}/>:<span>{index+1}</span>}</span><strong>{step}</strong><i>{checkedSteps.includes(step)?"Marked in this preview":"Mark reviewed"}</i></button>)}
      </div>
      <div className="risk-investigation-grid">
        <article><span><FileSearch size={16}/></span><div><strong>Source integrity</strong><p>Preserve a traceable reference to the original event and verify its provenance before drawing conclusions.</p></div></article>
        <article><span><Users size={16}/></span><div><strong>Human accountability</strong><p>Require an authorised reviewer, separation of duties and a documented rationale for any real-world action.</p></div></article>
        <article><span><ShieldCheck size={16}/></span><div><strong>Fair treatment</strong><p>Do not use protected traits, proxies or opaque behavioural scores to make credit or service decisions.</p></div></article>
        <article><span><Lock size={16}/></span><div><strong>Privacy boundaries</strong><p>Limit access to necessary records. Avoid invasive surveillance and unrelated personal data collection.</p></div></article>
      </div>
      <div className="risk-governance-note"><AlertCircle size={16}/><p><strong>Review is not a finding.</strong> A signal can be inaccurate or have a legitimate explanation. Any production decision needs lawful criteria, evidence, a reviewable rationale and an appropriate appeal or correction route.</p></div>
      <button className="risk-review-button" onClick={()=>previewAction("Save investigation checklist")}>Save checklist preview <ArrowRight size={14}/></button>
    </section>}
    {tab==="audit" && <section className="risk-audit">
      <div className="risk-section-head"><div><span className="eyebrow">ILLUSTRATIVE EVENT HISTORY</span><h2>Review history</h2></div><span>Sample timeline · not an immutable audit log</span></div>
      <div className="risk-timeline">
        <article><span className="risk-timeline-icon blue"><Activity size={14}/></span><div><strong>Sample event created</strong><p>RA-2408 was added to demonstrate a traceable alert reference.</p><small>29 Nov 2026 · 09:42 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="risk-timeline-icon amber"><UserRound size={14}/></span><div><strong>Human review checkpoint shown</strong><p>RA-2407 demonstrates a reviewer context step; no evidence decision was made.</p><small>29 Nov 2026 · 08:16 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="risk-timeline-icon violet"><ArrowRight size={14}/></span><div><strong>Escalation path illustrated</strong><p>RA-2406 shows how an unresolved sample could be referred for a second opinion.</p><small>28 Nov 2026 · 16:35 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="risk-timeline-icon green"><CheckCircle2 size={14}/></span><div><strong>Benign explanation documented</strong><p>RA-2404 demonstrates a closed sample state with an explanatory note.</p><small>27 Nov 2026 · 11:24 · Synthetic event</small></div><b>Preview</b></article>
      </div>
      <div className="risk-governance-note"><Lock size={16}/><p><strong>Production audit controls are not present.</strong> A real implementation needs tamper-evident event storage, actor identity, timestamps, versioned reasons, access controls, retention rules and independent review.</p></div>
    </section>}
    <div className="risk-footer"><span><ShieldCheck size={14}/> Explainable examples · synthetic data · human-led review</span><button onClick={()=>previewAction("Risk governance readiness review")}>Review governance readiness</button></div>
  </section>;
}

type ComplaintCase = {
  id: string;
  reference: string;
  subject: string;
  category: "Service experience" | "Payment query" | "Documentation" | "Communication" | "Application handling";
  channel: "In-app · demo" | "Email · demo" | "Phone · demo";
  received: string;
  status: "Acknowledged" | "Investigating" | "Awaiting response" | "Resolved · sample" | "Appeal requested";
  priority: "Priority" | "Standard" | "Low";
  target: string;
  owner: string;
  summary: string;
  nextStep: string;
};

const complaintSamples: ComplaintCase[] = [
  {
    id: "CP-4108", reference: "CASE-1042", subject: "Request for a clearer application update",
    category: "Communication", channel: "In-app · demo", received: "29 Nov 2026 · 09:18",
    status: "Acknowledged", priority: "Standard", target: "2 business days",
    owner: "Customer care desk A",
    summary: "A fictional customer asks for a clearer explanation of the current application stage and what happens next.",
    nextStep: "Prepare a plain-language status explanation and confirm the information is consistent with the case record."
  },
  {
    id: "CP-4107", reference: "CASE-1038", subject: "Question about an illustrative repayment entry",
    category: "Payment query", channel: "Email · demo", received: "28 Nov 2026 · 14:32",
    status: "Investigating", priority: "Priority", target: "1 business day",
    owner: "Servicing review desk",
    summary: "A sample query asks how a demonstration repayment line should be interpreted. No live payment or account record exists.",
    nextStep: "Check the source information in an authorised servicing system before preparing a response."
  },
  {
    id: "CP-4106", reference: "CASE-1031", subject: "Document requirement needs clarification",
    category: "Documentation", channel: "In-app · demo", received: "27 Nov 2026 · 11:06",
    status: "Awaiting response", priority: "Standard", target: "3 business days",
    owner: "Customer care desk B",
    summary: "A fictional customer requests clarification about an example evidence requirement shown in the portal.",
    nextStep: "Explain the purpose of the requirement and offer an accessible alternative route where policy permits."
  },
  {
    id: "CP-4105", reference: "CASE-1029", subject: "Request to review a previous service response",
    category: "Service experience", channel: "Phone · demo", received: "26 Nov 2026 · 16:20",
    status: "Appeal requested", priority: "Priority", target: "Independent review",
    owner: "Resolution oversight",
    summary: "A sample customer requests a second review after an illustrative response did not address the original concern.",
    nextStep: "Route the case to a reviewer who was not responsible for the original response and preserve both explanations."
  },
  {
    id: "CP-4104", reference: "CASE-1024", subject: "Application handling query closed with explanation",
    category: "Application handling", channel: "Email · demo", received: "25 Nov 2026 · 10:44",
    status: "Resolved · sample", priority: "Low", target: "Completed · sample",
    owner: "Customer care desk C",
    summary: "A fictional example was closed after a plain-language explanation and a documented confirmation step.",
    nextStep: "Retain the example resolution record and leave the customer's access to the review route visible."
  }
];

const complaintReviewSteps = [
  "Acknowledge receipt and explain the available contact route",
  "Restate the concern in neutral language and confirm the scope",
  "Check relevant records using authorised, minimum-necessary access",
  "Explain findings, uncertainty and any proposed corrective action",
  "Offer independent review or appeal where the person remains dissatisfied",
  "Record the outcome, rationale and any follow-up commitment"
];

function ComplaintsDisputesWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
  const [query,setQuery] = useState("");
  const [statusFilter,setStatusFilter] = useState("All statuses");
  const [categoryFilter,setCategoryFilter] = useState("All categories");
  const [selectedId,setSelectedId] = useState("CP-4108");
  const [tab,setTab] = useState<"queue"|"resolution"|"history">("queue");
  const [reviewed,setReviewed] = useState<string[]>([]);
  const current = complaintSamples.find(item=>item.id===selectedId) || complaintSamples[0];
  const filtered = complaintSamples.filter(item =>
    (statusFilter==="All statuses" || item.status===statusFilter) &&
    (categoryFilter==="All categories" || item.category===categoryFilter) &&
    [item.id,item.reference,item.subject,item.category,item.channel,item.owner,item.status].join(" ").toLowerCase().includes(query.toLowerCase())
  );
  const counts = {
    open: complaintSamples.filter(item=>item.status==="Acknowledged" || item.status==="Investigating" || item.status==="Awaiting response").length,
    priority: complaintSamples.filter(item=>item.priority==="Priority").length,
    appeals: complaintSamples.filter(item=>item.status==="Appeal requested").length,
    resolved: complaintSamples.filter(item=>item.status.startsWith("Resolved")).length
  };
  const statusClass = (value:string) => value==="Appeal requested" ? "appeal" : value==="Investigating" ? "investigating" : value==="Awaiting response" ? "waiting" : value.startsWith("Resolved") ? "resolved" : "acknowledged";
  const priorityClass = (value:string) => value==="Priority" ? "priority" : value==="Standard" ? "standard" : "low";
  const previewAction = (action:string) => onNotice(action+" is a preview only. No complaint, customer record, response or notification was changed.");
  const toggleReviewed = (step:string) => setReviewed(previous=>previous.includes(step) ? previous.filter(item=>item!==step) : [...previous,step]);

  return <section className="operations-page complaints-page">
    <div className="page-heading staff-heading">
      <div><div className="eyebrow">CUSTOMER PROTECTION / SERVICE RESOLUTION</div><h1>Every concern deserves<br className="mobile-break"/> a fair review.</h1><p>Organise customer concerns, preserve a clear case history and make independent review routes visible at every stage.</p></div>
      <button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button>
    </div>
    <div className="complaint-preview-notice">
      <span><ShieldCheck size={17}/></span>
      <div><strong>Illustrative complaints workspace — no live cases</strong><p>All cases, messages, dates and staff names are fictional. No customer correspondence, regulatory submission, payment dispute or service action is connected.</p></div>
      <b>DEMO DATA</b>
    </div>
    <div className="complaint-hero">
      <div className="complaint-hero-copy"><span className="eyebrow">CUSTOMER CARE & RESOLUTION CENTRE</span><h2>Listen carefully. Resolve fairly.</h2><p>A structured process keeps the concern, evidence, explanation and outcome connected — with clear ownership and a route to independent review.</p>
        <div className="complaint-hero-tags"><span><MessageSquare size={13}/> Clear acknowledgement</span><span><Clock3 size={13}/> Visible service targets</span><span><ShieldCheck size={13}/> Independent review path</span></div>
      </div>
      <div className="complaint-hero-art"><div className="complaint-orbit"><MessageSquare size={39}/><i><CheckCircle2 size={13}/></i></div><small>FAIRNESS BY DESIGN</small></div>
    </div>
    <div className="complaint-metrics">
      <article><span className="complaint-metric-icon blue"><MessageSquare size={17}/></span><small>Open sample cases</small><strong>{counts.open}</strong><em>Not live customer complaints</em></article>
      <article><span className="complaint-metric-icon amber"><Clock3 size={17}/></span><small>Priority examples</small><strong>{counts.priority}</strong><em>Illustrative internal attention flags</em></article>
      <article><span className="complaint-metric-icon violet"><Users size={17}/></span><small>Appeal requested</small><strong>{counts.appeals}</strong><em>Independent review pathway</em></article>
      <article><span className="complaint-metric-icon green"><CheckCircle2 size={17}/></span><small>Resolved examples</small><strong>{counts.resolved}</strong><em>Sample state only</em></article>
    </div>
    <div className="complaint-tabs" role="tablist" aria-label="Complaints workspace sections">
      <button className={tab==="queue"?"active":""} onClick={()=>setTab("queue")}><LayoutDashboard size={14}/> Case queue</button>
      <button className={tab==="resolution"?"active":""} onClick={()=>setTab("resolution")}><ClipboardCheck size={14}/> Resolution framework</button>
      <button className={tab==="history"?"active":""} onClick={()=>setTab("history")}><Activity size={14}/> Case history</button>
    </div>
    {tab==="queue" && <div className="complaint-work-grid">
      <section className="complaint-queue">
        <div className="complaint-section-head"><div><span className="eyebrow">SAMPLE COMPLAINT REGISTER</span><h2>Customer concern queue</h2></div><span>{filtered.length} of {complaintSamples.length} examples</span></div>
        <div className="complaint-filters">
          <div className="complaint-search"><Search size={14}/><input aria-label="Search complaint cases" placeholder="Search case, concern or owner" value={query} onChange={event=>setQuery(event.target.value)}/></div>
          <select aria-label="Filter complaint status" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option>All statuses</option><option>Acknowledged</option><option>Investigating</option><option>Awaiting response</option><option>Appeal requested</option><option>Resolved · sample</option></select>
          <select aria-label="Filter complaint category" value={categoryFilter} onChange={event=>setCategoryFilter(event.target.value)}><option>All categories</option><option>Service experience</option><option>Payment query</option><option>Documentation</option><option>Communication</option><option>Application handling</option></select>
        </div>
        <div className="complaint-list">
          {filtered.map(item=><button key={item.id} className={selectedId===item.id?"complaint-row selected":"complaint-row"} onClick={()=>{setSelectedId(item.id);setReviewed([]);}}>
            <span className="complaint-row-icon"><MessageSquare size={15}/></span>
            <span className="complaint-row-main"><strong>{item.subject}</strong><small>{item.id} · {item.reference} · {item.category}</small><em>{item.received} · {item.channel}</em></span>
            <span className="complaint-row-meta"><b className={"complaint-priority "+priorityClass(item.priority)}>{item.priority}</b><i className={"complaint-status "+statusClass(item.status)}>{item.status}</i></span>
            <ChevronRight size={15}/>
          </button>)}
          {filtered.length===0 && <div className="complaint-empty"><Search size={19}/><strong>No matching sample cases</strong><span>Change the search term or filters to see the demonstration queue.</span></div>}
        </div>
        <div className="complaint-queue-foot"><span><ShieldCheck size={13}/> Fictional case records only</span><span>Sample queue · 29 Nov 2026</span></div>
      </section>
      <aside className="complaint-detail">
        <div className="complaint-section-head"><div><span className="eyebrow">SELECTED SAMPLE CASE</span><h2>{current.id}</h2></div><b className={"complaint-status "+statusClass(current.status)}>{current.status}</b></div>
        <div className="complaint-detail-title"><span className="complaint-title-icon"><MessageSquare size={17}/></span><div><h3>{current.subject}</h3><span>{current.category} · {current.channel}</span></div></div>
        <div className="complaint-detail-priority"><span>Attention level</span><b className={"complaint-priority "+priorityClass(current.priority)}>{current.priority}</b></div>
        <p className="complaint-summary">{current.summary}</p>
        <div className="complaint-detail-fields">
          <div><span>Linked sample case</span><strong>{current.reference}</strong></div>
          <div><span>Received</span><strong>{current.received}</strong></div>
          <div><span>Assigned desk</span><strong>{current.owner}</strong></div>
          <div><span>Service target</span><strong>{current.target}</strong></div>
        </div>
        <div className="complaint-next-step"><strong><ArrowRight size={14}/> Suggested next step</strong><p>{current.nextStep}</p></div>
        <div className="complaint-detail-actions"><button onClick={()=>previewAction("Assign complaint owner")}><UserRound size={13}/> Assign owner</button><button onClick={()=>previewAction("Open independent review")}><ShieldCheck size={13}/> Request review</button></div>
        <small className="complaint-disabled-note">Ownership, case updates, customer replies and review decisions are not connected.</small>
      </aside>
    </div>}
    {tab==="resolution" && <section className="complaint-resolution">
      <div className="complaint-section-head"><div><span className="eyebrow">CONSISTENT CUSTOMER CARE</span><h2>Resolution checklist</h2></div><span>{reviewed.length} of {complaintReviewSteps.length} reviewed in this preview</span></div>
      <p className="complaint-resolution-intro">A fair process records what the customer raised, what was checked, the explanation provided and how the person can challenge an outcome.</p>
      <div className="complaint-checklist">
        {complaintReviewSteps.map((step,index)=><button key={step} className={reviewed.includes(step)?"complaint-check-step checked":"complaint-check-step"} onClick={()=>toggleReviewed(step)}><span>{reviewed.includes(step)?<CheckCircle2 size={17}/>:<span>{index+1}</span>}</span><strong>{step}</strong><i>{reviewed.includes(step)?"Marked in this preview":"Mark reviewed"}</i></button>)}
      </div>
      <div className="complaint-principles">
        <article><span><Users size={16}/></span><div><strong>Independent handling</strong><p>Where appropriate, a second reviewer should not be the person whose earlier action is being challenged.</p></div></article>
        <article><span><FileSearch size={16}/></span><div><strong>Evidence and explanation</strong><p>Separate verified facts from assumptions and explain the outcome in language the customer can understand.</p></div></article>
        <article><span><Clock3 size={16}/></span><div><strong>Clear service targets</strong><p>Track internal response goals transparently. Applicable legal deadlines must be configured and reviewed for each market.</p></div></article>
        <article><span><ShieldCheck size={16}/></span><div><strong>Accessible review route</strong><p>Make correction, appeal and external escalation information easy to find without discouraging a complaint.</p></div></article>
      </div>
      <div className="complaint-governance-note"><AlertCircle size={16}/><p><strong>Do not close by default.</strong> A case should not be marked resolved merely because a target date passed. Record the customer's concern, the reason for the outcome and any remaining disagreement.</p></div>
      <button className="complaint-review-button" onClick={()=>previewAction("Save resolution checklist")}>Save checklist preview <ArrowRight size={14}/></button>
    </section>}
    {tab==="history" && <section className="complaint-history">
      <div className="complaint-section-head"><div><span className="eyebrow">ILLUSTRATIVE CASE EVENTS</span><h2>Customer care timeline</h2></div><span>Sample events · not an immutable audit log</span></div>
      <div className="complaint-timeline">
        <article><span className="complaint-timeline-icon blue"><MessageSquare size={14}/></span><div><strong>Concern received</strong><p>CP-4108 was created to demonstrate a traceable acknowledgement path.</p><small>29 Nov 2026 · 09:18 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="complaint-timeline-icon amber"><FileSearch size={14}/></span><div><strong>Source context requested</strong><p>CP-4107 demonstrates a servicing-information review checkpoint.</p><small>28 Nov 2026 · 14:32 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="complaint-timeline-icon violet"><Users size={14}/></span><div><strong>Independent review requested</strong><p>CP-4105 illustrates a second-review path for an unresolved concern.</p><small>26 Nov 2026 · 16:20 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="complaint-timeline-icon green"><CheckCircle2 size={14}/></span><div><strong>Sample resolution recorded</strong><p>CP-4104 demonstrates an explained outcome and a visible continuing review route.</p><small>25 Nov 2026 · 10:44 · Synthetic event</small></div><b>Preview</b></article>
      </div>
      <div className="complaint-governance-note"><Lock size={16}/><p><strong>Production recordkeeping is not present.</strong> A real service needs authenticated case ownership, secure correspondence, access controls, retention rules, a durable event history and market-specific complaint reporting.</p></div>
    </section>}
    <div className="complaint-footer"><span><ShieldCheck size={14}/> Customer protection · sample cases · fair review principles</span><button onClick={()=>previewAction("Complaints governance readiness review")}>Review governance readiness</button></div>
  </section>;
}

type ReconciliationSample = {
  id: string;
  batch: string;
  date: string;
  source: string;
  reference: string;
  currency: string;
  amount: string;
  status: "Matched · sample" | "Unmatched · sample" | "Variance review" | "Pending source";
  description: string;
  note: string;
};

const reconciliationSamples: ReconciliationSample[] = [
  {id:"RC-8208",batch:"RB-2026-1129",date:"29 Nov 2026",source:"Demo ledger feed",reference:"LED-884210",currency:"NGN",amount:"₦2,400,000",status:"Matched · sample",description:"Illustrative repayment allocation",note:"The demonstration ledger and clearing-feed references align. No actual account or settlement was checked."},
  {id:"RC-8207",batch:"RB-2026-1129",date:"29 Nov 2026",source:"Synthetic clearing feed",reference:"CLR-884208",currency:"NGN",amount:"₦875,000",status:"Unmatched · sample",description:"Illustrative receipt with no paired ledger row",note:"This sample item has no matching ledger reference in the fixture. A real reviewer would confirm source completeness before investigating."},
  {id:"RC-8206",batch:"RB-2026-1129",date:"29 Nov 2026",source:"Demo ledger feed",reference:"LED-884206",currency:"NGN",amount:"₦640,000",status:"Variance review",description:"Illustrative fee allocation difference",note:"The example displays a difference for review only. No fee was charged, collected or recalculated."},
  {id:"RC-8205",batch:"RB-2026-1128",date:"28 Nov 2026",source:"Synthetic clearing feed",reference:"CLR-884105",currency:"GHS",amount:"GH₵185,000",status:"Matched · sample",description:"Illustrative vehicle finance funding record",note:"A sample pair demonstrates the matched state. No funds were sent and no bank statement was imported."},
  {id:"RC-8204",batch:"RB-2026-1128",date:"28 Nov 2026",source:"Demo ledger feed",reference:"LED-884104",currency:"KES",amount:"KSh 64,000",status:"Pending source",description:"Illustrative source file not yet represented",note:"The sample waits for a second source. A real process must preserve the original file and identify its provenance."},
  {id:"RC-8203",batch:"RB-2026-1127",date:"27 Nov 2026",source:"Synthetic clearing feed",reference:"CLR-883972",currency:"ZAR",amount:"R92,000",status:"Unmatched · sample",description:"Illustrative clearing entry awaiting review",note:"This is a deliberately unmatched example, not a failed or delayed customer payment."}
];

const reconciliationChecks = [
  "Confirm the source, reporting period and file integrity",
  "Verify currency, sign conventions and opening / closing balances",
  "Match using approved references and documented tolerances",
  "Investigate unmatched items without creating unsupported entries",
  "Require independent review for adjustments and write-offs",
  "Preserve the source, reviewer rationale and reconciliation history"
];

function ReconciliationWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
  const [query,setQuery] = useState("");
  const [statusFilter,setStatusFilter] = useState("All states");
  const [selectedId,setSelectedId] = useState("RC-8208");
  const [tab,setTab] = useState<"matching"|"controls"|"history">("matching");
  const [checked,setChecked] = useState<string[]>([]);
  const current = reconciliationSamples.find(item=>item.id===selectedId) || reconciliationSamples[0];
  const filtered = reconciliationSamples.filter(item =>
    (statusFilter==="All states" || item.status===statusFilter) &&
    [item.id,item.batch,item.source,item.reference,item.currency,item.status,item.description].join(" ").toLowerCase().includes(query.toLowerCase())
  );
  const counts = {
    matched: reconciliationSamples.filter(item=>item.status.startsWith("Matched")).length,
    unmatched: reconciliationSamples.filter(item=>item.status.startsWith("Unmatched")).length,
    variance: reconciliationSamples.filter(item=>item.status==="Variance review").length,
    pending: reconciliationSamples.filter(item=>item.status==="Pending source").length
  };
  const statusClass = (value:string) => value.startsWith("Matched") ? "matched" : value.startsWith("Unmatched") ? "unmatched" : value==="Variance review" ? "variance" : "pending";
  const previewAction = (action:string) => onNotice(action+" is disabled in this preview. No ledger, bank feed, payment or settlement data was changed.");
  const toggleCheck = (step:string) => setChecked(previous=>previous.includes(step) ? previous.filter(item=>item!==step) : [...previous,step]);

  return <section className="operations-page reconciliation-page">
    <div className="page-heading staff-heading">
      <div><div className="eyebrow">FINANCIAL CONTROL / LEDGER INTEGRITY</div><h1>Every entry accounted for.<br className="mobile-break"/> Every difference explained.</h1><p>Review illustrative reconciliation batches, trace source references and keep unmatched items visible until independently resolved.</p></div>
      <button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button>
    </div>
    <div className="recon-preview-notice"><span><Lock size={17}/></span><div><strong>Read-only reconciliation preview — no live financial data</strong><p>All batches, amounts, references and source feeds are synthetic. No bank connection, ledger posting, settlement, fee adjustment or customer balance is available here.</p></div><b>DEMO FEEDS</b></div>
    <div className="recon-hero">
      <div className="recon-hero-copy"><span className="eyebrow">RECONCILIATION CONTROL CENTRE</span><h2>Match with evidence, not assumption.</h2><p>A trustworthy close process separates source capture, matching, exception investigation and approval — while preserving a traceable path back to the original records.</p>
        <div className="recon-hero-tags"><span><Landmark size={13}/> Source traceability</span><span><ShieldCheck size={13}/> Independent controls</span><span><FileSearch size={13}/> Exception visibility</span></div>
      </div>
      <div className="recon-hero-art"><div className="recon-orbit"><Landmark size={38}/><i><CheckCircle2 size={13}/></i></div><small>CONTROLLED CLOSE</small></div>
    </div>
    <div className="recon-metrics">
      <article><span className="recon-metric-icon green"><CheckCircle2 size={17}/></span><small>Matched examples</small><strong>{counts.matched}</strong><em>Illustrative pairs only</em></article>
      <article><span className="recon-metric-icon red"><AlertCircle size={17}/></span><small>Unmatched examples</small><strong>{counts.unmatched}</strong><em>Remain visible for review</em></article>
      <article><span className="recon-metric-icon amber"><Activity size={17}/></span><small>Variance reviews</small><strong>{counts.variance}</strong><em>No automatic adjustment</em></article>
      <article><span className="recon-metric-icon blue"><Clock3 size={17}/></span><small>Pending source</small><strong>{counts.pending}</strong><em>Waiting for a second fixture</em></article>
    </div>
    <div className="recon-tabs" role="tablist" aria-label="Reconciliation workspace sections">
      <button className={tab==="matching"?"active":""} onClick={()=>setTab("matching")}><LayoutDashboard size={14}/> Matching queue</button>
      <button className={tab==="controls"?"active":""} onClick={()=>setTab("controls")}><ClipboardCheck size={14}/> Control checklist</button>
      <button className={tab==="history"?"active":""} onClick={()=>setTab("history")}><Activity size={14}/> Batch history</button>
    </div>
    {tab==="matching" && <div className="recon-work-grid">
      <section className="recon-queue">
        <div className="recon-section-head"><div><span className="eyebrow">SAMPLE RECONCILIATION REGISTER</span><h2>Exceptions and matching</h2></div><span>{filtered.length} of {reconciliationSamples.length} examples</span></div>
        <div className="recon-filters">
          <div className="recon-search"><Search size={14}/><input aria-label="Search reconciliation entries" placeholder="Search batch, reference or source" value={query} onChange={event=>setQuery(event.target.value)}/></div>
          <select aria-label="Filter reconciliation status" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option>All states</option><option>Matched · sample</option><option>Unmatched · sample</option><option>Variance review</option><option>Pending source</option></select>
        </div>
        <div className="recon-table-wrap"><table className="recon-table"><thead><tr><th>ENTRY / BATCH</th><th>AMOUNT</th><th>STATE</th></tr></thead><tbody>
          {filtered.map(item=><tr key={item.id} className={selectedId===item.id?"selected":""} onClick={()=>{setSelectedId(item.id);setChecked([]);}}><td><strong>{item.id}</strong><small>{item.batch} · {item.reference}</small><small>{item.source}</small></td><td><strong>{item.amount}</strong><small>{item.currency}</small></td><td><span className={"recon-status "+statusClass(item.status)}>{item.status}</span></td></tr>)}
          {filtered.length===0 && <tr><td colSpan={3} className="recon-empty">No matching sample entries. Adjust the filter or search term.</td></tr>}
        </tbody></table></div>
        <div className="recon-queue-foot"><span><ShieldCheck size={13}/> Synthetic source records only</span><span>Batch sample · RB-2026-1129</span></div>
      </section>
      <aside className="recon-detail">
        <div className="recon-section-head"><div><span className="eyebrow">SELECTED SAMPLE ENTRY</span><h2>{current.id}</h2></div><b className={"recon-status "+statusClass(current.status)}>{current.status}</b></div>
        <div className="recon-entry-title"><span><Banknote size={17}/></span><div><h3>{current.description}</h3><small>{current.batch} · {current.date}</small></div></div>
        <div className="recon-amount-card"><small>ILLUSTRATIVE VALUE · {current.currency}</small><strong>{current.amount}</strong><span>Display only · not an account balance</span></div>
        <div className="recon-detail-fields"><div><span>Source feed</span><strong>{current.source}</strong></div><div><span>Source reference</span><strong>{current.reference}</strong></div><div><span>Batch date</span><strong>{current.date}</strong></div><div><span>Review state</span><strong>{current.status}</strong></div></div>
        <div className="recon-rationale"><strong><FileSearch size={14}/> Reviewer context</strong><p>{current.note}</p></div>
        <div className="recon-disabled-actions"><button onClick={()=>previewAction("Investigate unmatched item")}>Investigate item</button><button onClick={()=>previewAction("Request independent approval")}>Request approval</button></div>
        <small className="recon-disabled-note">Matching, adjustment, approval and ledger posting are not connected.</small>
      </aside>
    </div>}
    {tab==="controls" && <section className="recon-controls">
      <div className="recon-section-head"><div><span className="eyebrow">CLOSE CONTROL FRAMEWORK</span><h2>Reconciliation readiness checklist</h2></div><span>{checked.length} of {reconciliationChecks.length} reviewed</span></div>
      <p className="recon-controls-intro">A complete reconciliation needs two independently sourced views, clear matching rules, a documented exception path and accountable sign-off.</p>
      <div className="recon-checklist">{reconciliationChecks.map((step,index)=><button key={step} className={checked.includes(step)?"recon-check-step checked":"recon-check-step"} onClick={()=>toggleCheck(step)}><span>{checked.includes(step)?<CheckCircle2 size={17}/>:<span>{index+1}</span>}</span><strong>{step}</strong><i>{checked.includes(step)?"Marked in this preview":"Mark reviewed"}</i></button>)}</div>
      <div className="recon-principles">
        <article><span><Lock size={16}/></span><div><strong>Immutable source capture</strong><p>Keep the original source file, checksum, import metadata and a durable link to every derived entry.</p></div></article>
        <article><span><Users size={16}/></span><div><strong>Maker-checker separation</strong><p>The person preparing a correction should not independently approve the same financial adjustment.</p></div></article>
        <article><span><ShieldCheck size={16}/></span><div><strong>Controlled adjustments</strong><p>Every adjustment needs a permitted reason, supporting evidence, delegated authority and audit event.</p></div></article>
        <article><span><Activity size={16}/></span><div><strong>Exception ageing</strong><p>Track the age and owner of unresolved differences. Never hide, net off or auto-write-off an unmatched item.</p></div></article>
      </div>
      <div className="recon-governance-note"><AlertCircle size={16}/><p><strong>No plug entries.</strong> Differences must be investigated against authorised evidence. Do not invent balancing values or post an adjustment solely to make a batch appear complete.</p></div>
      <button className="recon-review-button" onClick={()=>previewAction("Save reconciliation checklist")}>Save checklist preview <ArrowRight size={14}/></button>
    </section>}
    {tab==="history" && <section className="recon-history">
      <div className="recon-section-head"><div><span className="eyebrow">ILLUSTRATIVE BATCH EVENTS</span><h2>Reconciliation run history</h2></div><span>Sample events · no live settlement history</span></div>
      <div className="recon-timeline">
        <article><span className="recon-timeline-icon blue"><FileSearch size={14}/></span><div><strong>Sample source batch received</strong><p>RB-2026-1129 demonstrates a source-capture event with a traceable batch reference.</p><small>29 Nov 2026 · 09:05 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="recon-timeline-icon amber"><AlertCircle size={14}/></span><div><strong>Unmatched sample identified</strong><p>RC-8207 remains visible for investigation; no ledger entry was created to force a match.</p><small>29 Nov 2026 · 09:14 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="recon-timeline-icon violet"><Users size={14}/></span><div><strong>Independent review requested</strong><p>RC-8206 demonstrates a second-person review checkpoint for a sample variance.</p><small>29 Nov 2026 · 09:22 · Synthetic event</small></div><b>Preview</b></article>
        <article><span className="recon-timeline-icon green"><CheckCircle2 size={14}/></span><div><strong>Sample pair matched</strong><p>RC-8208 demonstrates a matched display state; no statement or ledger was accessed.</p><small>29 Nov 2026 · 09:30 · Synthetic event</small></div><b>Preview</b></article>
      </div>
      <div className="recon-governance-note"><Lock size={16}/><p><strong>Production reconciliation is not enabled.</strong> A real implementation needs authenticated source integrations, transaction-level idempotency, currency-aware balancing, approved tolerances, durable journal controls and independent financial sign-off.</p></div>
    </section>}
    <div className="recon-footer"><span><ShieldCheck size={14}/> Read-only sample data · controlled reconciliation principles</span><button onClick={()=>previewAction("Reconciliation governance review")}>Review close readiness</button></div>
  </section>;
}

type AuditSample = {
  id: string;
  time: string;
  actor: string;
  role: string;
  action: string;
  area: string;
  reference: string;
  level: "Control event" | "Review event" | "Information";
  result: string;
  detail: string;
  reason: string;
};

const auditSamples: AuditSample[] = [
  {id:"EVT-9008",time:"29 Nov 2026 · 10:22:14",actor:"Operator A · sample",role:"Operations manager · demo",action:"Workflow stage configuration previewed",area:"Workflow Studio",reference:"WF-DEMO-006",level:"Control event",result:"Preview only · no configuration published",detail:"A sample workflow stage was reordered in a local demonstration state.",reason:"Illustrates versioned workflow governance and the need to record who proposed and approved a change."},
  {id:"EVT-9007",time:"29 Nov 2026 · 09:54:02",actor:"Reviewer B · sample",role:"Document reviewer · demo",action:"Evidence record opened",area:"Document Oversight",reference:"DOC-DEMO-014",level:"Review event",result:"Read-only sample view",detail:"A fictional evidence metadata record was opened in the review workspace.",reason:"Shows how a production audit should capture purpose-limited access to sensitive evidence without copying document contents into logs."},
  {id:"EVT-9006",time:"29 Nov 2026 · 09:31:48",actor:"Operator C · sample",role:"Case reviewer · demo",action:"Permission boundary displayed",area:"Staff & Roles",reference:"ROLE-DEMO-003",level:"Control event",result:"No role or permission changed",detail:"The role matrix displayed a restricted funding capability for demonstration.",reason:"Privileged access should be granted only to an authorised role, for a defined purpose and with reviewable approval."},
  {id:"EVT-9005",time:"29 Nov 2026 · 09:08:16",actor:"Operator A · sample",role:"Operations manager · demo",action:"Notification template previewed",area:"Communications",reference:"MSG-DEMO-021",level:"Information",result:"No message sent",detail:"A sample notification template was opened without activating a provider or delivery route.",reason:"Communication previews should remain distinct from actual sends and should preserve customer consent and channel preferences."},
  {id:"EVT-9004",time:"28 Nov 2026 · 16:45:30",actor:"Funding desk A · sample",role:"Funding preparer · demo",action:"Dual-approval checkpoint displayed",area:"Disbursement Management",reference:"FUND-DEMO-008",level:"Control event",result:"No approval or release occurred",detail:"A fictional funding request displayed the required independent approval path.",reason:"Preparation, approval and release should be separated; sensitive actions need verified identity and auditable authorisation."},
  {id:"EVT-9003",time:"28 Nov 2026 · 14:12:09",actor:"Finance reviewer · sample",role:"Reconciliation reviewer · demo",action:"Unmatched item highlighted",area:"Reconciliation",reference:"RC-DEMO-027",level:"Review event",result:"No ledger adjustment created",detail:"A sample unmatched entry was selected for investigation.",reason:"A mismatch must remain visible until source evidence is checked and an authorised reviewer documents the resolution."}
];

const auditSafeguards = [
  {name:"Strong actor identity",description:"Bind each event to a verified person or service identity and preserve the authentication context.",state:"Production prerequisite"},
  {name:"Least-privilege access",description:"Grant only the minimum capability required for a defined role and purpose.",state:"Policy baseline"},
  {name:"Maker-checker separation",description:"Prevent one person from preparing and approving the same privileged financial change.",state:"Control requirement"},
  {name:"Tamper-evident history",description:"Protect event ordering, integrity evidence, retention and independent access to audit records.",state:"Production prerequisite"},
  {name:"Privacy-aware event detail",description:"Record references and outcomes without placing identity documents, credentials or unnecessary personal data in logs.",state:"Policy baseline"},
  {name:"Monitored exceptions",description:"Review unusual access, failed authorisation and emergency access through a documented incident process.",state:"Control requirement"}
];

function AuditGovernanceWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
  const [query,setQuery] = useState("");
  const [levelFilter,setLevelFilter] = useState("All event levels");
  const [areaFilter,setAreaFilter] = useState("All areas");
  const [selectedId,setSelectedId] = useState("EVT-9008");
  const [tab,setTab] = useState<"events"|"access"|"controls">("events");
  const current = auditSamples.find(item=>item.id===selectedId) || auditSamples[0];
  const filtered = auditSamples.filter(item =>
    (levelFilter==="All event levels" || item.level===levelFilter) &&
    (areaFilter==="All areas" || item.area===areaFilter) &&
    [item.id,item.actor,item.role,item.action,item.area,item.reference,item.result].join(" ").toLowerCase().includes(query.toLowerCase())
  );
  const counts = {
    control: auditSamples.filter(item=>item.level==="Control event").length,
    review: auditSamples.filter(item=>item.level==="Review event").length,
    information: auditSamples.filter(item=>item.level==="Information").length,
    areas: new Set(auditSamples.map(item=>item.area)).size
  };
  const levelClass = (value:string) => value==="Control event" ? "control" : value==="Review event" ? "review" : "information";
  const previewAction = (action:string) => onNotice(action+" is a preview only. No user, permission, event log or security setting was changed.");

  return <section className="operations-page audit-page">
    <div className="page-heading staff-heading">
      <div><div className="eyebrow">PLATFORM GOVERNANCE / ACCESS ASSURANCE</div><h1>Accountability at every<br className="mobile-break"/> privileged action.</h1><p>Review illustrative activity, understand access boundaries and map the controls required for a defensible audit trail.</p></div>
      <button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button>
    </div>
    <div className="audit-preview-notice"><span><ShieldCheck size={17}/></span><div><strong>Governance preview — not a production audit log</strong><p>Every actor, reference and event is fictional. This screen does not prove immutable logging, enforce permissions or show live account activity.</p></div><b>ILLUSTRATIVE</b></div>
    <div className="audit-hero">
      <div className="audit-hero-copy"><span className="eyebrow">ACCESS & AUDIT GOVERNANCE CENTRE</span><h2>Know who did what, why and under whose authority.</h2><p>Effective governance connects identity, role permissions, approvals, event history and independent oversight — without exposing unnecessary customer information.</p>
        <div className="audit-hero-tags"><span><Lock size={13}/> Least privilege</span><span><Users size={13}/> Role separation</span><span><FileSearch size={13}/> Evidence traceability</span></div>
      </div>
      <div className="audit-hero-art"><div className="audit-emblem"><ShieldCheck size={42}/><i><CheckCircle2 size={13}/></i></div><small>TRUST THROUGH CONTROL</small></div>
    </div>
    <div className="audit-metrics">
      <article><span className="audit-metric-icon blue"><ShieldCheck size={17}/></span><small>Control examples</small><strong>{counts.control}</strong><em>Governance checkpoints</em></article>
      <article><span className="audit-metric-icon amber"><FileSearch size={17}/></span><small>Review examples</small><strong>{counts.review}</strong><em>Human review events</em></article>
      <article><span className="audit-metric-icon violet"><Activity size={17}/></span><small>Information events</small><strong>{counts.information}</strong><em>Demonstration activity</em></article>
      <article><span className="audit-metric-icon green"><LayoutDashboard size={17}/></span><small>Areas represented</small><strong>{counts.areas}</strong><em>Sample workspaces</em></article>
    </div>
    <div className="audit-tabs" role="tablist" aria-label="Audit governance sections">
      <button className={tab==="events"?"active":""} onClick={()=>setTab("events")}><Activity size={14}/> Event register</button>
      <button className={tab==="access"?"active":""} onClick={()=>setTab("access")}><Users size={14}/> Access review</button>
      <button className={tab==="controls"?"active":""} onClick={()=>setTab("controls")}><ClipboardCheck size={14}/> Control framework</button>
    </div>
    {tab==="events" && <div className="audit-work-grid">
      <section className="audit-queue">
        <div className="audit-section-head"><div><span className="eyebrow">SAMPLE ACTIVITY REGISTER</span><h2>Governance event stream</h2></div><span>{filtered.length} of {auditSamples.length} events</span></div>
        <div className="audit-filters">
          <div className="audit-search"><Search size={14}/><input aria-label="Search audit events" placeholder="Search actor, action or reference" value={query} onChange={event=>setQuery(event.target.value)}/></div>
          <select aria-label="Filter event level" value={levelFilter} onChange={event=>setLevelFilter(event.target.value)}><option>All event levels</option><option>Control event</option><option>Review event</option><option>Information</option></select>
          <select aria-label="Filter by workspace" value={areaFilter} onChange={event=>setAreaFilter(event.target.value)}><option>All areas</option>{Array.from(new Set(auditSamples.map(item=>item.area))).map(area=><option key={area}>{area}</option>)}</select>
        </div>
        <div className="audit-event-list">
          {filtered.map(item=><button key={item.id} className={selectedId===item.id?"audit-event-row selected":"audit-event-row"} onClick={()=>setSelectedId(item.id)}>
            <span className={"audit-event-icon "+levelClass(item.level)}><Activity size={15}/></span>
            <span className="audit-event-main"><strong>{item.action}</strong><small>{item.id} · {item.area} · {item.reference}</small><em>{item.time} · {item.actor}</em></span>
            <span className={"audit-event-level "+levelClass(item.level)}>{item.level}</span><ChevronRight size={15}/>
          </button>)}
          {filtered.length===0 && <div className="audit-empty"><Search size={19}/><strong>No matching sample events</strong><span>Change the search term or filters to inspect the demonstration log.</span></div>}
        </div>
        <div className="audit-queue-foot"><span><Lock size={13}/> Sample event data only</span><span>Not a tamper-evident record</span></div>
      </section>
      <aside className="audit-detail">
        <div className="audit-section-head"><div><span className="eyebrow">SELECTED SAMPLE EVENT</span><h2>{current.id}</h2></div><b className={"audit-event-level "+levelClass(current.level)}>{current.level}</b></div>
        <h3 className="audit-detail-title">{current.action}</h3>
        <div className="audit-detail-fields"><div><span>Actor</span><strong>{current.actor}</strong></div><div><span>Role context</span><strong>{current.role}</strong></div><div><span>Workspace</span><strong>{current.area}</strong></div><div><span>Reference</span><strong>{current.reference}</strong></div><div><span>Event time</span><strong>{current.time}</strong></div></div>
        <div className="audit-result-card"><small>DEMONSTRATION RESULT</small><strong>{current.result}</strong><p>{current.detail}</p></div>
        <div className="audit-reason"><strong><ShieldCheck size={14}/> Governance rationale</strong><p>{current.reason}</p></div>
        <button className="audit-detail-action" onClick={()=>previewAction("Open event evidence")}>Open evidence reference <ArrowRight size={13}/></button>
        <small className="audit-disabled-note">No raw customer documents, credentials or live security events are exposed.</small>
      </aside>
    </div>}
    {tab==="access" && <section className="audit-access">
      <div className="audit-section-head"><div><span className="eyebrow">ROLE ASSURANCE</span><h2>Access review matrix</h2></div><span>Illustrative capability map</span></div>
      <p className="audit-section-intro">Access should be reviewed against actual job responsibility, conflicts of interest and the sensitivity of each operation. These examples do not represent active permissions.</p>
      <div className="audit-role-table-wrap"><table className="audit-role-table"><thead><tr><th>CAPABILITY</th><th>ADMINISTRATOR</th><th>OPERATIONS</th><th>REVIEWER</th><th>ANALYST</th></tr></thead><tbody>
        <tr><td><strong>View case overview</strong><small>Purpose-scoped access</small></td><td><b className="audit-allowed">Illustrative</b></td><td><b className="audit-allowed">Illustrative</b></td><td><b className="audit-allowed">Illustrative</b></td><td><b className="audit-limited">Limited</b></td></tr>
        <tr><td><strong>Review evidence</strong><small>Authorised case assignment</small></td><td><b className="audit-allowed">Illustrative</b></td><td><b className="audit-limited">Scoped</b></td><td><b className="audit-allowed">Illustrative</b></td><td><b className="audit-denied">No</b></td></tr>
        <tr><td><strong>Change workflow policy</strong><small>Versioned approval required</small></td><td><b className="audit-limited">Propose</b></td><td><b className="audit-limited">Propose</b></td><td><b className="audit-denied">No</b></td><td><b className="audit-denied">No</b></td></tr>
        <tr><td><strong>Approve funding release</strong><small>Independent authority required</small></td><td><b className="audit-denied">Separate role</b></td><td><b className="audit-denied">Separate role</b></td><td><b className="audit-denied">No</b></td><td><b className="audit-denied">No</b></td></tr>
        <tr><td><strong>Read aggregated reports</strong><small>Minimised, non-identifying data</small></td><td><b className="audit-allowed">Illustrative</b></td><td><b className="audit-allowed">Illustrative</b></td><td><b className="audit-limited">Scoped</b></td><td><b className="audit-allowed">Illustrative</b></td></tr>
      </tbody></table></div>
      <div className="audit-access-grid">
        <article><span><KeyRound size={16}/></span><div><strong>Privileged access</strong><p>Require strong authentication, short-lived elevation and recorded purpose for sensitive administrative access.</p><em>Production prerequisite</em></div></article>
        <article><span><Users size={16}/></span><div><strong>Periodic recertification</strong><p>Role owners should confirm access remains necessary and remove obsolete grants promptly.</p><em>Governance control</em></div></article>
        <article><span><ShieldCheck size={16}/></span><div><strong>Conflict management</strong><p>Separate case review, policy authoring, financial approval and independent audit responsibilities.</p><em>Governance control</em></div></article>
        <article><span><Clock3 size={16}/></span><div><strong>Emergency access</strong><p>Use time-limited break-glass access with an incident reference and mandatory retrospective review.</p><em>Production prerequisite</em></div></article>
      </div>
      <div className="audit-governance-note"><AlertCircle size={16}/><p><strong>No active permission can be changed here.</strong> The matrix is a design reference. A production access review must read from the authoritative identity provider and permission service.</p></div>
      <button className="audit-review-button" onClick={()=>previewAction("Start access recertification")}>Start access review preview <ArrowRight size={14}/></button>
    </section>}
    {tab==="controls" && <section className="audit-controls">
      <div className="audit-section-head"><div><span className="eyebrow">GOVERNANCE BASELINE</span><h2>Production control requirements</h2></div><span>{auditSafeguards.length} control themes</span></div>
      <p className="audit-section-intro">The preview is not itself a security control. These requirements describe the safeguards that must exist in the identity, authorization, audit and operational services before sensitive actions are enabled.</p>
      <div className="audit-control-list">{auditSafeguards.map((item,index)=><article key={item.name}><span>{index+1}</span><div><strong>{item.name}</strong><p>{item.description}</p></div><b>{item.state}</b></article>)}</div>
      <div className="audit-governance-note"><Lock size={16}/><p><strong>Integrity is a system property.</strong> A screen that displays an event list is not proof of immutability. Production readiness requires protected event storage, verified actors, retention enforcement, monitoring and independent testing.</p></div>
    </section>}
    <div className="audit-footer"><span><ShieldCheck size={14}/> Governance patterns · sample events · no live access controls</span><button onClick={()=>previewAction("Audit readiness review")}>Review audit readiness</button></div>
  </section>;
}

type LoanAccountSample = {
  id:string;
  caseRef:string;
  product:string;
  market:string;
  facility:string;
  opened:string;
  status:"Active · sample"|"Payment query"|"Review required"|"Closed · sample";
  term:string;
  instalment:string;
  nextDue:string;
  note:string;
};

const loanAccountSamples:LoanAccountSample[]=[
 {id:"LN-AC-2208",caseRef:"CASE-1042",product:"Personal Flex · demo",market:"Nigeria · NGN",facility:"₦2,400,000",opened:"12 Jun 2026",status:"Active · sample",term:"24 months · sample",instalment:"₦124,000 · sample",nextDue:"12 Dec 2026 · illustrative",note:"A fictional account overview to demonstrate navigation from application approval into servicing. No actual loan was created or funded."},
 {id:"LN-AC-2207",caseRef:"CASE-1038",product:"Small Business · demo",market:"Nigeria · NGN",facility:"₦8,750,000",opened:"03 Sep 2026",status:"Payment query",term:"36 months · sample",instalment:"₦318,000 · sample",nextDue:"18 Dec 2026 · illustrative",note:"This example links a payment query to an account reference without displaying a real payment, bank feed or customer balance."},
 {id:"LN-AC-2206",caseRef:"CASE-1031",product:"Vehicle Finance · demo",market:"Ghana · GHS",facility:"GH₵185,000",opened:"21 Jul 2026",status:"Review required",term:"30 months · sample",instalment:"GH₵7,450 · sample",nextDue:"05 Dec 2026 · illustrative",note:"A review-required label is a sample servicing status only. It does not indicate missed payments or a customer credit assessment."},
 {id:"LN-AC-2205",caseRef:"CASE-1029",product:"Education Support · demo",market:"Kenya · KES",facility:"KSh 640,000",opened:"14 Feb 2026",status:"Active · sample",term:"18 months · sample",instalment:"KSh 39,000 · sample",nextDue:"14 Dec 2026 · illustrative",note:"A sample education finance account used to demonstrate multi-market servicing labels and an illustrative schedule."},
 {id:"LN-AC-2204",caseRef:"CASE-1024",product:"Healthcare Access · demo",market:"South Africa · ZAR",facility:"R92,000",opened:"08 Jan 2026",status:"Closed · sample",term:"12 months · sample",instalment:"R8,200 · sample",nextDue:"Closed · sample",note:"A closed sample state demonstrates the account lifecycle. It does not confirm that a real obligation has been settled."}
];

const servicingControls=[
 {title:"Statement integrity",detail:"Generate statements from a reconciled ledger snapshot, retain the source version and make corrections traceable."},
 {title:"Repayment allocation",detail:"Use documented allocation rules and preserve the original transaction and every approved reallocation event."},
 {title:"Customer notices",detail:"Explain payment dates, fees, changes and disputes in clear language using the customer's permitted channel."},
 {title:"Account amendments",detail:"Require verified authority, appropriate customer consent, versioned terms and independent review for sensitive changes."},
 {title:"Dispute handling",detail:"Keep payment queries and disputed entries visible until the evidence and customer explanation are recorded."},
 {title:"Access and retention",detail:"Limit statement access to authorised roles and enforce market-specific retention and privacy rules."}
];

function LoanServicingWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [query,setQuery]=useState("");
 const [statusFilter,setStatusFilter]=useState("All account states");
 const [selectedId,setSelectedId]=useState("LN-AC-2208");
 const [tab,setTab]=useState<"accounts"|"statement"|"controls">("accounts");
 const current=loanAccountSamples.find(item=>item.id===selectedId)||loanAccountSamples[0];
 const filtered=loanAccountSamples.filter(item=>(statusFilter==="All account states"||item.status===statusFilter)&&[item.id,item.caseRef,item.product,item.market,item.status].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={
  active:loanAccountSamples.filter(item=>item.status==="Active · sample").length,
  queries:loanAccountSamples.filter(item=>item.status==="Payment query").length,
  review:loanAccountSamples.filter(item=>item.status==="Review required").length,
  closed:loanAccountSamples.filter(item=>item.status==="Closed · sample").length
 };
 const statusClass=(value:string)=>value.startsWith("Active")?"active":value==="Payment query"?"query":value==="Review required"?"review":"closed";
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No loan account, balance, statement or repayment record was changed.");
 return <section className="operations-page loan-servicing-page">
  <div className="page-heading staff-heading"><div><div className="eyebrow">FINANCIAL OPERATIONS / ACCOUNT SERVICING</div><h1>Clear account information.<br className="mobile-break"/> Controlled servicing.</h1><p>Review the illustrative loan register, inspect sample statement layouts and understand the controls required for safe account servicing.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="loan-service-notice"><span><Lock size={17}/></span><div><strong>Account servicing preview — no live balances or statements</strong><p>All facilities, dates, values and schedules are fictional. No credit agreements, customer balances, interest calculations, payment records or account changes are connected.</p></div><b>SAMPLE DATA</b></div>
  <div className="loan-service-hero"><div className="loan-service-copy"><span className="eyebrow">LOAN ACCOUNT SERVICING CENTRE</span><h2>One account view, with a traceable history.</h2><p>Keep account terms, customer questions, statements and servicing events connected — with corrections governed by evidence, consent and independent approval.</p><div className="loan-service-tags"><span><WalletCards size={13}/> Account lifecycle</span><span><FileText size={13}/> Statement preview</span><span><ShieldCheck size={13}/> Controlled changes</span></div></div><div className="loan-service-art"><div className="loan-service-orbit"><WalletCards size={38}/><i><CheckCircle2 size={13}/></i></div><small>SERVICING WITH CARE</small></div></div>
  <div className="loan-service-metrics">
   <article><span className="loan-service-metric-icon blue"><WalletCards size={17}/></span><small>Active examples</small><strong>{counts.active}</strong><em>Sample lifecycle state</em></article>
   <article><span className="loan-service-metric-icon amber"><MessageSquare size={17}/></span><small>Payment query</small><strong>{counts.queries}</strong><em>Support example only</em></article>
   <article><span className="loan-service-metric-icon violet"><FileSearch size={17}/></span><small>Review required</small><strong>{counts.review}</strong><em>No adverse decision implied</em></article>
   <article><span className="loan-service-metric-icon green"><CheckCircle2 size={17}/></span><small>Closed examples</small><strong>{counts.closed}</strong><em>Sample status only</em></article>
  </div>
  <div className="loan-service-tabs" role="tablist" aria-label="Loan servicing sections">
   <button className={tab==="accounts"?"active":""} onClick={()=>setTab("accounts")}><LayoutDashboard size={14}/> Account register</button>
   <button className={tab==="statement"?"active":""} onClick={()=>setTab("statement")}><FileText size={14}/> Statement preview</button>
   <button className={tab==="controls"?"active":""} onClick={()=>setTab("controls")}><ClipboardCheck size={14}/> Servicing controls</button>
  </div>
  {tab==="accounts"&&<div className="loan-service-grid">
   <section className="loan-account-queue"><div className="loan-service-section-head"><div><span className="eyebrow">SAMPLE ACCOUNT REGISTER</span><h2>Loan accounts</h2></div><span>{filtered.length} of {loanAccountSamples.length} examples</span></div>
    <div className="loan-account-filters"><div className="loan-account-search"><Search size={14}/><input aria-label="Search loan accounts" placeholder="Search account, product or case" value={query} onChange={event=>setQuery(event.target.value)}/></div><select aria-label="Filter account state" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option>All account states</option><option>Active · sample</option><option>Payment query</option><option>Review required</option><option>Closed · sample</option></select></div>
    <div className="loan-account-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"loan-account-row selected":"loan-account-row"} onClick={()=>setSelectedId(item.id)}><span className="loan-account-icon"><WalletCards size={15}/></span><span className="loan-account-main"><strong>{item.product}</strong><small>{item.id} · {item.caseRef} · {item.market}</small><em>Opened {item.opened}</em></span><span className={"loan-account-status "+statusClass(item.status)}>{item.status}</span><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="loan-account-empty"><Search size={19}/><strong>No matching sample accounts</strong><span>Adjust the search or state filter.</span></div>}</div>
    <div className="loan-account-queue-foot"><span><ShieldCheck size={13}/> Synthetic account references only</span><span>Not connected to a ledger</span></div>
   </section>
   <aside className="loan-account-detail"><div className="loan-service-section-head"><div><span className="eyebrow">SELECTED SAMPLE ACCOUNT</span><h2>{current.id}</h2></div><b className={"loan-account-status "+statusClass(current.status)}>{current.status}</b></div>
    <div className="loan-account-title"><span><Landmark size={17}/></span><div><h3>{current.product}</h3><small>{current.market} · {current.caseRef}</small></div></div>
    <div className="loan-facility-card"><small>ILLUSTRATIVE FACILITY VALUE</small><strong>{current.facility}</strong><span>Original example amount · not an outstanding balance</span></div>
    <div className="loan-account-fields"><div><span>Opened</span><strong>{current.opened}</strong></div><div><span>Sample term</span><strong>{current.term}</strong></div><div><span>Illustrative instalment</span><strong>{current.instalment}</strong></div><div><span>Next sample due date</span><strong>{current.nextDue}</strong></div></div>
    <p className="loan-account-note">{current.note}</p>
    <div className="loan-account-actions"><button onClick={()=>setTab("statement")}><FileText size={13}/> Statement preview</button><button onClick={()=>previewAction("Open servicing case")}><MessageSquare size={13}/> Servicing query</button></div>
    <small className="loan-account-disabled">No account actions, payments, balance changes or customer notices are enabled.</small>
   </aside>
  </div>}
  {tab==="statement"&&<section className="loan-statement-panel"><div className="loan-service-section-head"><div><span className="eyebrow">STATEMENT LAYOUT PREVIEW</span><h2>Illustrative account statement</h2></div><span>Static sample · not a financial statement</span></div>
   <div className="loan-statement-sheet"><div className="loan-statement-brand"><span><Landmark size={19}/> NORTHLINE</span><b>DEMONSTRATION DOCUMENT</b></div><div className="loan-statement-title"><div><h3>Account activity summary</h3><p>Sample account reference: {current.id}</p><p>Product: {current.product} · {current.market}</p></div><span>PERIOD<br/>NOV 2026 · SAMPLE</span></div>
    <div className="loan-statement-warning"><ShieldCheck size={14}/><span>Illustrative entries only. This preview is not an account statement, balance confirmation or evidence of payment.</span></div>
    <div className="loan-statement-meta"><div><small>FACILITY VALUE</small><strong>{current.facility}</strong></div><div><small>ACCOUNT STATUS</small><strong>{current.status}</strong></div><div><small>OPENED</small><strong>{current.opened}</strong></div></div>
    <div className="loan-statement-table-wrap"><table className="loan-statement-table"><thead><tr><th>DATE</th><th>DESCRIPTION</th><th>REFERENCE</th><th>AMOUNT · SAMPLE</th></tr></thead><tbody><tr><td>03 Nov 2026</td><td>Illustrative instalment entry</td><td>STMT-DEMO-01</td><td>124,000.00</td></tr><tr><td>14 Nov 2026</td><td>Illustrative allocation example</td><td>STMT-DEMO-02</td><td>0.00</td></tr><tr><td>27 Nov 2026</td><td>Service information event</td><td>STMT-DEMO-03</td><td>—</td></tr></tbody></table></div>
    <div className="loan-statement-footer"><span>Northline product concept · generated from fictional fixture data</span><strong>NOT VALID FOR FINANCIAL USE</strong></div>
   </div>
   <div className="loan-statement-actions"><button onClick={()=>previewAction("Download statement PDF")}>Download disabled · preview only</button><button onClick={()=>previewAction("Request statement correction")}>Request correction preview</button></div>
  </section>}
  {tab==="controls"&&<section className="loan-servicing-controls"><div className="loan-service-section-head"><div><span className="eyebrow">ACCOUNT SERVICING GOVERNANCE</span><h2>Safe servicing requirements</h2></div><span>{servicingControls.length} control themes</span></div>
   <p className="loan-servicing-intro">Account information must be consistent with the authoritative ledger and contractual terms. A visual preview cannot substitute for verified records or an authorised servicing system.</p>
   <div className="loan-servicing-control-grid">{servicingControls.map((item,index)=><article key={item.title}><span>{index+1}</span><div><strong>{item.title}</strong><p>{item.detail}</p></div><b>Required</b></article>)}</div>
   <div className="loan-servicing-warning"><AlertCircle size={16}/><p><strong>Do not infer a balance from a display value.</strong> Production statements and repayment histories must come from a reconciled ledger with approved calculation rules, effective dates and traceable corrections.</p></div>
   <button className="loan-servicing-review" onClick={()=>previewAction("Review account servicing readiness")}>Review servicing readiness <ArrowRight size={14}/></button>
  </section>}
  <div className="loan-service-footer"><span><ShieldCheck size={14}/> Synthetic account data · read-only servicing preview</span><button onClick={()=>previewAction("Account servicing governance review")}>Review controls</button></div>
 </section>;
}

type RepaymentSupportCase = {
 id:string;
 caseRef:string;
 topic:string;
 category:"Payment information"|"Temporary difficulty"|"Contact preference"|"Account clarification"|"Disputed entry";
 received:string;
 status:"New request"|"In review"|"Awaiting customer"|"Support option review"|"Closed · sample";
 priority:"Priority review"|"Standard";
 owner:string;
 summary:string;
 next:string;
};

const repaymentSupportSamples:RepaymentSupportCase[]=[
 {id:"RS-5308",caseRef:"CASE-1042",topic:"Request for a clearer repayment date explanation",category:"Payment information",received:"29 Nov 2026 · 10:06",status:"New request",priority:"Standard",owner:"Customer support desk A",summary:"A fictional customer asks how the example repayment date is determined and where to find the relevant account information.",next:"Provide a clear explanation based on the authoritative agreement and servicing record, if available in a real deployment."},
 {id:"RS-5307",caseRef:"CASE-1038",topic:"Request to discuss a temporary change in circumstances",category:"Temporary difficulty",received:"28 Nov 2026 · 15:18",status:"In review",priority:"Priority review",owner:"Specialist support desk",summary:"A demonstration request asks for a conversation about available support after a temporary change in circumstances.",next:"Route to a trained human support specialist and explain the locally available assistance process without making assumptions."},
 {id:"RS-5306",caseRef:"CASE-1031",topic:"Preferred contact channel needs updating",category:"Contact preference",received:"28 Nov 2026 · 11:42",status:"Awaiting customer",priority:"Standard",owner:"Customer support desk B",summary:"A sample customer asks for a more accessible way to receive service information.",next:"Explain the supported contact choices and obtain the customer's explicit preference before changing any real setting."},
 {id:"RS-5305",caseRef:"CASE-1029",topic:"Clarification requested for an account information entry",category:"Account clarification",received:"27 Nov 2026 · 13:26",status:"Support option review",priority:"Standard",owner:"Account support desk",summary:"A fictional query asks for a plain-language explanation of a sample account entry.",next:"Check the source ledger and statement version through authorised servicing tools before responding."},
 {id:"RS-5304",caseRef:"CASE-1024",topic:"Request to review a disputed sample entry",category:"Disputed entry",received:"26 Nov 2026 · 09:14",status:"Closed · sample",priority:"Priority review",owner:"Resolution support",summary:"A demonstration dispute was resolved after a second review of the fictional source information.",next:"Preserve the explanation and keep the complaints or independent-review route visible if the person remains dissatisfied."}
];

const supportPrinciples=[
 {title:"Listen without assumptions",detail:"Record the customer's stated concern in neutral language. Do not infer ability, intent or circumstances from a label or missed event."},
 {title:"Human-led assistance",detail:"Refer sensitive or complex circumstances to a trained reviewer who can explain locally available options and limitations."},
 {title:"Respect contact choices",detail:"Use only authorised contact channels and preferences. Keep opt-out, accessibility and privacy requirements visible."},
 {title:"Disputes stay distinct",detail:"Do not treat a disputed amount or unresolved complaint as an established fact. Route it through the appropriate review path."},
 {title:"No coercive conduct",detail:"Avoid threats, shame, repeated pressure or disclosure to unrelated third parties. Require lawful and respectful customer treatment."},
 {title:"Explain the outcome",detail:"Document what was considered, what can and cannot be offered, and how to request another review."}
];

function RepaymentSupportWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [query,setQuery]=useState("");
 const [statusFilter,setStatusFilter]=useState("All request states");
 const [categoryFilter,setCategoryFilter]=useState("All topics");
 const [selectedId,setSelectedId]=useState("RS-5308");
 const [tab,setTab]=useState<"requests"|"options"|"conduct">("requests");
 const current=repaymentSupportSamples.find(item=>item.id===selectedId)||repaymentSupportSamples[0];
 const filtered=repaymentSupportSamples.filter(item=>(statusFilter==="All request states"||item.status===statusFilter)&&(categoryFilter==="All topics"||item.category===categoryFilter)&&[item.id,item.caseRef,item.topic,item.category,item.status,item.owner].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={
  open:repaymentSupportSamples.filter(item=>item.status!=="Closed · sample").length,
  priority:repaymentSupportSamples.filter(item=>item.priority==="Priority review").length,
  awaiting:repaymentSupportSamples.filter(item=>item.status==="Awaiting customer").length,
  closed:repaymentSupportSamples.filter(item=>item.status==="Closed · sample").length
 };
 const statusClass=(value:string)=>value==="New request"?"new":value==="In review"?"review":value==="Awaiting customer"?"waiting":value==="Support option review"?"options":"closed";
 const priorityClass=(value:string)=>value==="Priority review"?"priority":"standard";
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No contact, collection, repayment arrangement or account setting was changed.");
 return <section className="operations-page support-page">
  <div className="page-heading staff-heading"><div><div className="eyebrow">CUSTOMER CARE / REPAYMENT ASSISTANCE</div><h1>Support first.<br className="mobile-break"/> Respect at every step.</h1><p>Review assistance requests, make support routes clear and keep repayment conversations human, private and well documented.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="support-preview-notice"><span><HeartHandshake size={17}/></span><div><strong>Customer assistance preview — no collection activity</strong><p>All requests and account references are fictional. No payment demand, collection contact, repayment arrangement, credit reporting or customer communication is enabled.</p></div><b>SUPPORT DEMO</b></div>
  <div className="support-hero"><div className="support-hero-copy"><span className="eyebrow">REPAYMENT SUPPORT & ASSISTANCE CENTRE</span><h2>Make the next step understandable.</h2><p>Offer a respectful route to clarification and human support. Keep customer choice, privacy, dispute handling and clear explanations at the centre of every interaction.</p><div className="support-hero-tags"><span><HeartHandshake size={13}/> Human assistance</span><span><MessageSquare size={13}/> Clear conversations</span><span><ShieldCheck size={13}/> Fair-treatment safeguards</span></div></div><div className="support-hero-art"><div className="support-emblem"><HeartHandshake size={40}/><i><CheckCircle2 size={13}/></i></div><small>SUPPORT WITH DIGNITY</small></div></div>
  <div className="support-metrics">
   <article><span className="support-metric-icon blue"><MessageSquare size={17}/></span><small>Open requests</small><strong>{counts.open}</strong><em>Fictional assistance cases</em></article>
   <article><span className="support-metric-icon amber"><Clock3 size={17}/></span><small>Priority reviews</small><strong>{counts.priority}</strong><em>Human attention examples</em></article>
   <article><span className="support-metric-icon violet"><Users size={17}/></span><small>Awaiting response</small><strong>{counts.awaiting}</strong><em>Sample request state</em></article>
   <article><span className="support-metric-icon green"><CheckCircle2 size={17}/></span><small>Closed examples</small><strong>{counts.closed}</strong><em>Illustrative outcomes</em></article>
  </div>
  <div className="support-tabs" role="tablist" aria-label="Repayment support sections">
   <button className={tab==="requests"?"active":""} onClick={()=>setTab("requests")}><LayoutDashboard size={14}/> Assistance queue</button>
   <button className={tab==="options"?"active":""} onClick={()=>setTab("options")}><ClipboardCheck size={14}/> Support pathways</button>
   <button className={tab==="conduct"?"active":""} onClick={()=>setTab("conduct")}><ShieldCheck size={14}/> Fair-treatment standards</button>
  </div>
  {tab==="requests"&&<div className="support-work-grid">
   <section className="support-queue"><div className="support-section-head"><div><span className="eyebrow">SAMPLE ASSISTANCE REGISTER</span><h2>Customer support requests</h2></div><span>{filtered.length} of {repaymentSupportSamples.length} examples</span></div>
    <div className="support-filters"><div className="support-search"><Search size={14}/><input aria-label="Search support requests" placeholder="Search request, category or owner" value={query} onChange={event=>setQuery(event.target.value)}/></div><select aria-label="Filter support request state" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option>All request states</option><option>New request</option><option>In review</option><option>Awaiting customer</option><option>Support option review</option><option>Closed · sample</option></select><select aria-label="Filter support topic" value={categoryFilter} onChange={event=>setCategoryFilter(event.target.value)}><option>All topics</option><option>Payment information</option><option>Temporary difficulty</option><option>Contact preference</option><option>Account clarification</option><option>Disputed entry</option></select></div>
    <div className="support-request-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"support-request-row selected":"support-request-row"} onClick={()=>setSelectedId(item.id)}><span className="support-request-icon"><HeartHandshake size={15}/></span><span className="support-request-main"><strong>{item.topic}</strong><small>{item.id} · {item.caseRef} · {item.category}</small><em>{item.received}</em></span><span className="support-request-meta"><b className={"support-priority "+priorityClass(item.priority)}>{item.priority}</b><i className={"support-status "+statusClass(item.status)}>{item.status}</i></span><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="support-empty"><Search size={19}/><strong>No matching sample requests</strong><span>Change the search or filters to view the demonstration queue.</span></div>}</div>
    <div className="support-queue-foot"><span><ShieldCheck size={13}/> Fictional cases only</span><span>No collection or contact actions</span></div>
   </section>
   <aside className="support-detail"><div className="support-section-head"><div><span className="eyebrow">SELECTED SAMPLE REQUEST</span><h2>{current.id}</h2></div><b className={"support-status "+statusClass(current.status)}>{current.status}</b></div>
    <div className="support-detail-title"><span><HeartHandshake size={17}/></span><div><h3>{current.topic}</h3><small>{current.category} · {current.caseRef}</small></div></div>
    <div className="support-detail-level"><span>Review attention</span><b className={"support-priority "+priorityClass(current.priority)}>{current.priority}</b></div>
    <p className="support-summary">{current.summary}</p>
    <div className="support-detail-fields"><div><span>Received</span><strong>{current.received}</strong></div><div><span>Assigned team</span><strong>{current.owner}</strong></div><div><span>Request reference</span><strong>{current.id}</strong></div></div>
    <div className="support-next-step"><strong><ArrowRight size={14}/> Suggested support step</strong><p>{current.next}</p></div>
    <div className="support-detail-actions"><button onClick={()=>previewAction("Refer to human specialist")}><Users size={13}/> Refer to specialist</button><button onClick={()=>previewAction("Prepare support response")}><MessageSquare size={13}/> Prepare response</button></div>
    <small className="support-disabled-note">No messages, payment requests, contact attempts or arrangement changes are performed.</small>
   </aside>
  </div>}
  {tab==="options"&&<section className="support-pathways"><div className="support-section-head"><div><span className="eyebrow">ASSISTANCE ROUTING MODEL</span><h2>Support pathways</h2></div><span>Illustrative guidance only</span></div>
   <p className="support-intro">A support request should lead to the right explanation or specialist—not an automatic adverse action. Options must be confirmed against the customer's agreement, applicable rules and authorised servicing capabilities.</p>
   <div className="support-pathway-grid">
    <article><span><FileText size={17}/></span><div><strong>Information and clarification</strong><p>Explain account terms, dates, statement entries and where to find the relevant documents.</p><b>Plain-language support</b></div></article>
    <article><span><HeartHandshake size={17}/></span><div><strong>Temporary difficulty conversation</strong><p>Offer a private conversation with a trained specialist to understand the request and explain applicable support routes.</p><b>Human-led assistance</b></div></article>
    <article><span><MessageSquare size={17}/></span><div><strong>Accessible contact preferences</strong><p>Explain permitted channels and formats, then record the person's explicit preference through a secure service.</p><b>Customer choice</b></div></article>
    <article><span><ShieldCheck size={17}/></span><div><strong>Dispute and complaint referral</strong><p>Keep disputed entries separate from routine support and preserve access to independent review.</p><b>Fair process</b></div></article>
   </div>
   <div className="support-pathway-flow"><article><span>01</span><strong>Listen</strong><small>Understand the request</small></article><i/><article><span>02</span><strong>Verify</strong><small>Check authorised records</small></article><i/><article><span>03</span><strong>Explain</strong><small>Describe available options</small></article><i/><article><span>04</span><strong>Review</strong><small>Record the agreed next step</small></article></div>
   <div className="support-governance-note"><AlertCircle size={16}/><p><strong>No automatic payment plan or debt decision.</strong> Any real variation, fee waiver, repayment arrangement or other contractual change requires applicable policy, customer agreement, delegated approval and a clear written record.</p></div>
  </section>}
  {tab==="conduct"&&<section className="support-conduct"><div className="support-section-head"><div><span className="eyebrow">CUSTOMER TREATMENT STANDARD</span><h2>Respectful servicing safeguards</h2></div><span>{supportPrinciples.length} principles</span></div>
   <div className="support-conduct-list">{supportPrinciples.map((item,index)=><article key={item.title}><span>{index+1}</span><div><strong>{item.title}</strong><p>{item.detail}</p></div><b>Required standard</b></article>)}</div>
   <div className="support-governance-note"><Lock size={16}/><p><strong>Support is not collection enforcement.</strong> This workspace does not send demands, apply penalties, contact third parties, restrict accounts or report credit events. Production features need legal review, trained staff, complaint routes and monitoring for customer harm.</p></div>
  </section>}
  <div className="support-footer"><span><HeartHandshake size={14}/> Human support · synthetic cases · respectful servicing</span><button onClick={()=>previewAction("Customer treatment readiness review")}>Review support standards</button></div>
 </section>;
}

type ComplianceSample = {
 id:string;
 title:string;
 category:"Customer due diligence"|"Data protection"|"Consumer disclosure"|"Complaints oversight"|"Records governance";
 market:string;
 received:string;
 status:"Open for review"|"Evidence requested"|"Monitoring"|"Closed · sample";
 priority:"Priority review"|"Standard";
 owner:string;
 reference:string;
 summary:string;
 next:string;
};

const complianceSamples:ComplianceSample[]=[
 {id:"CO-7108",title:"Customer evidence exception review",category:"Customer due diligence",market:"Nigeria · demo",received:"29 Nov 2026 · 10:42",status:"Open for review",priority:"Priority review",owner:"Compliance review desk",reference:"CTRL-DEMO-108",summary:"A fictional evidence review has been referred for a second-line control check. No identity document or customer record is available in this preview.",next:"Confirm the relevant policy version, source provenance and authorised reviewer before recording a control outcome."},
 {id:"CO-7107",title:"Data access request workflow check",category:"Data protection",market:"Ghana · demo",received:"28 Nov 2026 · 15:06",status:"Evidence requested",priority:"Standard",owner:"Privacy support desk",reference:"CTRL-DEMO-107",summary:"A sample privacy request is used to demonstrate ownership, response tracking and restricted evidence access.",next:"Verify identity through the approved secure process and route the request under the applicable market policy."},
 {id:"CO-7106",title:"Product disclosure wording review",category:"Consumer disclosure",market:"Kenya · demo",received:"28 Nov 2026 · 12:24",status:"Monitoring",priority:"Standard",owner:"Product compliance",reference:"CTRL-DEMO-106",summary:"A fictional disclosure revision is shown awaiting a legal and product review checkpoint.",next:"Compare the proposed customer wording against approved product terms and the applicable local requirements."},
 {id:"CO-7105",title:"Complaint trend control sample",category:"Complaints oversight",market:"South Africa · demo",received:"27 Nov 2026 · 13:11",status:"Open for review",priority:"Priority review",owner:"Conduct oversight",reference:"CTRL-DEMO-105",summary:"A synthetic cluster of complaint examples is included to show how recurring service themes can be escalated for oversight.",next:"Review the underlying case references and document whether a process issue or customer harm concern requires follow-up."},
 {id:"CO-7104",title:"Retention schedule governance check",category:"Records governance",market:"Multi-market · demo",received:"26 Nov 2026 · 09:32",status:"Closed · sample",priority:"Standard",owner:"Records governance",reference:"CTRL-DEMO-104",summary:"A sample retention-control review was closed after its fictional evidence checklist was completed.",next:"Keep the approved retention policy version and future review date traceable in the production governance system."}
];

const complianceThemes=[
 {name:"Customer due diligence",description:"Document the applicable checks, reviewer authority, evidence source and exception handling for each market.",status:"Market mapping required"},
 {name:"Privacy and data rights",description:"Define lawful processing, purpose limitation, access rights, correction routes, retention and incident escalation.",status:"Market mapping required"},
 {name:"Consumer information",description:"Maintain approved product terms, total-cost disclosures, customer notices and accessible explanations.",status:"Policy review required"},
 {name:"Complaints and conduct",description:"Track complaint ownership, fair treatment, escalation, independent review and reporting obligations.",status:"Oversight required"},
 {name:"Recordkeeping",description:"Set retention schedules, evidence provenance, correction history and controlled disposal requirements.",status:"Market mapping required"},
 {name:"Financial crime governance",description:"Define accountable policy ownership, escalation and independent oversight without exposing sensitive screening outcomes.",status:"Specialist review required"}
];

function ComplianceCaseWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [query,setQuery]=useState("");
 const [statusFilter,setStatusFilter]=useState("All states");
 const [categoryFilter,setCategoryFilter]=useState("All themes");
 const [selectedId,setSelectedId]=useState("CO-7108");
 const [tab,setTab]=useState<"cases"|"themes"|"controls">("cases");
 const current=complianceSamples.find(item=>item.id===selectedId)||complianceSamples[0];
 const filtered=complianceSamples.filter(item=>(statusFilter==="All states"||item.status===statusFilter)&&(categoryFilter==="All themes"||item.category===categoryFilter)&&[item.id,item.title,item.category,item.market,item.owner,item.reference,item.status].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={
  open:complianceSamples.filter(item=>item.status==="Open for review").length,
  evidence:complianceSamples.filter(item=>item.status==="Evidence requested").length,
  monitoring:complianceSamples.filter(item=>item.status==="Monitoring").length,
  closed:complianceSamples.filter(item=>item.status==="Closed · sample").length
 };
 const statusClass=(value:string)=>value==="Open for review"?"open":value==="Evidence requested"?"evidence":value==="Monitoring"?"monitoring":"closed";
 const priorityClass=(value:string)=>value==="Priority review"?"priority":"standard";
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No regulatory case, filing, customer record or compliance status was changed.");
 return <section className="operations-page compliance-page">
  <div className="page-heading staff-heading"><div><div className="eyebrow">RISK & COMPLIANCE / CONTROL OVERSIGHT</div><h1>Clear obligations.<br className="mobile-break"/> Traceable accountability.</h1><p>Organise compliance issues, connect them to the right policy owner and preserve an evidence-led review path across markets.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="compliance-preview-notice"><span><ShieldCheck size={17}/></span><div><strong>Compliance preview — no regulatory determinations</strong><p>All cases and market labels are fictional. No regulator, legal obligation, filing calendar, screening result or compliance decision is connected or configured.</p></div><b>DEMO ONLY</b></div>
  <div className="compliance-hero"><div className="compliance-hero-copy"><span className="eyebrow">COMPLIANCE CASE & CONTROL CENTRE</span><h2>One accountable path from issue to evidence.</h2><p>Connect control ownership, policy versions, review evidence and corrective actions. Every obligation must be mapped by qualified specialists for the relevant market.</p><div className="compliance-hero-tags"><span><Globe2 size={13}/> Market-aware governance</span><span><FileCheck2 size={13}/> Evidence-led review</span><span><Users size={13}/> Named control ownership</span></div></div><div className="compliance-hero-art"><div className="compliance-emblem"><ShieldCheck size={41}/><i><CheckCircle2 size={13}/></i></div><small>CONTROLLED COMPLIANCE</small></div></div>
  <div className="compliance-metrics">
   <article><span className="compliance-metric-icon amber"><AlertCircle size={17}/></span><small>Open for review</small><strong>{counts.open}</strong><em>Sample control cases</em></article>
   <article><span className="compliance-metric-icon blue"><FileSearch size={17}/></span><small>Evidence requested</small><strong>{counts.evidence}</strong><em>Awaiting sample evidence</em></article>
   <article><span className="compliance-metric-icon violet"><Activity size={17}/></span><small>Monitoring examples</small><strong>{counts.monitoring}</strong><em>Illustrative control state</em></article>
   <article><span className="compliance-metric-icon green"><CheckCircle2 size={17}/></span><small>Closed examples</small><strong>{counts.closed}</strong><em>No real compliance outcome</em></article>
  </div>
  <div className="compliance-tabs" role="tablist" aria-label="Compliance workspace sections">
   <button className={tab==="cases"?"active":""} onClick={()=>setTab("cases")}><LayoutDashboard size={14}/> Case register</button>
   <button className={tab==="themes"?"active":""} onClick={()=>setTab("themes")}><Globe2 size={14}/> Obligation themes</button>
   <button className={tab==="controls"?"active":""} onClick={()=>setTab("controls")}><ClipboardCheck size={14}/> Control framework</button>
  </div>
  {tab==="cases"&&<div className="compliance-work-grid">
   <section className="compliance-queue"><div className="compliance-section-head"><div><span className="eyebrow">SAMPLE CONTROL REGISTER</span><h2>Compliance case queue</h2></div><span>{filtered.length} of {complianceSamples.length} examples</span></div>
    <div className="compliance-filters"><div className="compliance-search"><Search size={14}/><input aria-label="Search compliance cases" placeholder="Search case, market or owner" value={query} onChange={event=>setQuery(event.target.value)}/></div><select aria-label="Filter compliance state" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option>All states</option><option>Open for review</option><option>Evidence requested</option><option>Monitoring</option><option>Closed · sample</option></select><select aria-label="Filter compliance theme" value={categoryFilter} onChange={event=>setCategoryFilter(event.target.value)}><option>All themes</option><option>Customer due diligence</option><option>Data protection</option><option>Consumer disclosure</option><option>Complaints oversight</option><option>Records governance</option></select></div>
    <div className="compliance-case-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"compliance-case-row selected":"compliance-case-row"} onClick={()=>setSelectedId(item.id)}><span className="compliance-case-icon"><ShieldCheck size={15}/></span><span className="compliance-case-main"><strong>{item.title}</strong><small>{item.id} · {item.category} · {item.market}</small><em>{item.received}</em></span><span className="compliance-case-meta"><b className={"compliance-priority "+priorityClass(item.priority)}>{item.priority}</b><i className={"compliance-status "+statusClass(item.status)}>{item.status}</i></span><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="compliance-empty"><Search size={19}/><strong>No matching sample cases</strong><span>Adjust the query or filters to inspect the fictional queue.</span></div>}</div>
    <div className="compliance-queue-foot"><span><ShieldCheck size={13}/> Synthetic cases only</span><span>Market labels are illustrative</span></div>
   </section>
   <aside className="compliance-detail"><div className="compliance-section-head"><div><span className="eyebrow">SELECTED SAMPLE CASE</span><h2>{current.id}</h2></div><b className={"compliance-status "+statusClass(current.status)}>{current.status}</b></div>
    <div className="compliance-detail-title"><span><FileCheck2 size={17}/></span><div><h3>{current.title}</h3><small>{current.category} · {current.market}</small></div></div>
    <div className="compliance-detail-fields"><div><span>Control reference</span><strong>{current.reference}</strong></div><div><span>Received</span><strong>{current.received}</strong></div><div><span>Assigned owner</span><strong>{current.owner}</strong></div><div><span>Review attention</span><strong>{current.priority}</strong></div></div>
    <p className="compliance-summary">{current.summary}</p>
    <div className="compliance-next-step"><strong><ArrowRight size={14}/> Recommended review step</strong><p>{current.next}</p></div>
    <div className="compliance-detail-actions"><button onClick={()=>previewAction("Assign control owner")}><UserRound size={13}/> Assign owner</button><button onClick={()=>previewAction("Escalate compliance case")}><ArrowRight size={13}/> Escalate</button></div>
    <small className="compliance-disabled-note">No regulatory filings, identity checks or compliance determinations can be made.</small>
   </aside>
  </div>}
  {tab==="themes"&&<section className="compliance-themes"><div className="compliance-section-head"><div><span className="eyebrow">CROSS-MARKET OBLIGATION CATALOGUE</span><h2>Compliance themes to map</h2></div><span>{complianceThemes.length} governance areas</span></div>
   <p className="compliance-intro">These are broad control themes, not a jurisdiction-specific legal checklist. Qualified local specialists must identify applicable laws, regulatory guidance, deadlines, evidence and responsible entities before any production use.</p>
   <div className="compliance-theme-grid">{complianceThemes.map((item,index)=><article key={item.name}><span>{index+1}</span><div><strong>{item.name}</strong><p>{item.description}</p><b>{item.status}</b></div></article>)}</div>
   <div className="compliance-governance-note"><AlertCircle size={16}/><p><strong>No legal interpretation is embedded.</strong> Do not treat the themes, labels or sample markets as complete regulatory coverage. Each product, entity and country requires a reviewed obligations register.</p></div>
  </section>}
  {tab==="controls"&&<section className="compliance-controls"><div className="compliance-section-head"><div><span className="eyebrow">CONTROL ASSURANCE MODEL</span><h2>Evidence and remediation framework</h2></div><span>Six control steps</span></div>
   <div className="compliance-control-flow">{["Identify applicable obligation","Assign accountable owner","Define evidence and control test","Record gap and remediation","Obtain independent validation","Schedule the next review"].map((step,index)=><article key={step}><span>{index+1}</span><strong>{step}</strong></article>)}</div>
   <div className="compliance-control-grid">
    <article><span><FileSearch size={16}/></span><div><strong>Evidence provenance</strong><p>Retain a source reference, policy version, review date and permitted access history for each control test.</p></div></article>
    <article><span><Users size={16}/></span><div><strong>Accountability</strong><p>Assign control owners, independent reviewers and escalation responsibility with clear separation of duties.</p></div></article>
    <article><span><Clock3 size={16}/></span><div><strong>Obligation calendar</strong><p>Configure deadlines from verified market-specific sources and monitor changes through accountable policy owners.</p></div></article>
    <article><span><ShieldCheck size={16}/></span><div><strong>Issue remediation</strong><p>Track root cause, corrective action, validation evidence and residual risk until independently accepted.</p></div></article>
   </div>
   <div className="compliance-governance-note"><Lock size={16}/><p><strong>Preview only.</strong> Regulatory reporting, suspicious-activity submissions, legal conclusions, screening outcomes and policy sign-off require separate authorised production services and qualified oversight.</p></div>
   <button className="compliance-review-button" onClick={()=>previewAction("Start compliance control review")}>Start control review preview <ArrowRight size={14}/></button>
  </section>}
  <div className="compliance-footer"><span><ShieldCheck size={14}/> Market-aware governance · sample cases · no filings or legal decisions</span><button onClick={()=>previewAction("Compliance readiness review")}>Review compliance readiness</button></div>
 </section>;
}

type CustomerDirectorySample={
 id:string;
 label:string;
 market:string;
 product:string;
 status:"Application in review"|"Customer support"|"Active sample"|"Closed sample"|"Follow-up required";
 caseRef:string;
 owner:string;
 lastActivity:string;
 applications:string;
 summary:string;
};

const customerDirectorySamples:CustomerDirectorySample[]=[
 {id:"CU-DEMO-1042",label:"Sample customer A",market:"Nigeria · demo",product:"Personal Flex · demo",status:"Application in review",caseRef:"CASE-1042",owner:"Customer desk A",lastActivity:"29 Nov 2026 · 09:18",applications:"1 sample application",summary:"A fictional customer relationship record used to demonstrate a consolidated service view and application context."},
 {id:"CU-DEMO-1038",label:"Sample customer B",market:"Nigeria · demo",product:"Small Business · demo",status:"Customer support",caseRef:"CASE-1038",owner:"Customer desk B",lastActivity:"28 Nov 2026 · 15:18",applications:"1 sample application",summary:"A demonstration record with a support request linked to an illustrative business finance application."},
 {id:"CU-DEMO-1031",label:"Sample customer C",market:"Ghana · demo",product:"Vehicle Finance · demo",status:"Follow-up required",caseRef:"CASE-1031",owner:"Customer desk A",lastActivity:"28 Nov 2026 · 11:42",applications:"1 sample application",summary:"A fictional relationship record demonstrating how an application follow-up can be kept separate from identity or credit decisions."},
 {id:"CU-DEMO-1029",label:"Sample customer D",market:"Kenya · demo",product:"Education Support · demo",status:"Active sample",caseRef:"CASE-1029",owner:"Customer desk C",lastActivity:"27 Nov 2026 · 13:26",applications:"1 sample application",summary:"An illustrative customer relationship record with a sample service touchpoint and a clear record reference."},
 {id:"CU-DEMO-1024",label:"Sample customer E",market:"South Africa · demo",product:"Healthcare Access · demo",status:"Closed sample",caseRef:"CASE-1024",owner:"Customer desk B",lastActivity:"26 Nov 2026 · 09:14",applications:"1 sample application",summary:"A closed sample relationship record used to demonstrate history visibility and retained access governance."}
];

const customerPrivacyControls=[
 {title:"Purpose limitation",detail:"Use relationship information only for the declared service purpose and the staff member's authorised role."},
 {title:"Minimum necessary data",detail:"Do not display identity documents, full addresses, phone numbers or banking credentials in a general directory."},
 {title:"Consent and preferences",detail:"Record contact choices and permissions through a secure, versioned customer-facing process."},
 {title:"Access history",detail:"Log who accessed a profile, the reason, the relevant case reference and any permitted changes."},
 {title:"Correction and rights",detail:"Provide a visible route for customers to request correction, access or other applicable data rights."},
 {title:"Retention and disposal",detail:"Apply approved market-specific retention periods and controlled disposal rather than indefinite profile storage."}
];

function CustomerDirectoryWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [query,setQuery]=useState("");
 const [marketFilter,setMarketFilter]=useState("All markets");
 const [statusFilter,setStatusFilter]=useState("All relationship states");
 const [selectedId,setSelectedId]=useState("CU-DEMO-1042");
 const [tab,setTab]=useState<"directory"|"relationship"|"privacy">("directory");
 const current=customerDirectorySamples.find(item=>item.id===selectedId)||customerDirectorySamples[0];
 const filtered=customerDirectorySamples.filter(item=>(marketFilter==="All markets"||item.market===marketFilter)&&(statusFilter==="All relationship states"||item.status===statusFilter)&&[item.id,item.label,item.market,item.product,item.caseRef,item.owner,item.status].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={
  profiles:customerDirectorySamples.length,
  active:customerDirectorySamples.filter(item=>item.status==="Application in review"||item.status==="Active sample").length,
  support:customerDirectorySamples.filter(item=>item.status==="Customer support"||item.status==="Follow-up required").length,
  closed:customerDirectorySamples.filter(item=>item.status==="Closed sample").length
 };
 const statusClass=(value:string)=>value==="Application in review"?"review":value==="Customer support"?"support":value==="Follow-up required"?"follow":value==="Active sample"?"active":"closed";
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No customer profile, personal information, consent or contact preference was changed.");
 return <section className="operations-page customer-directory-page">
  <div className="page-heading staff-heading"><div><div className="eyebrow">CUSTOMER OPERATIONS / RELATIONSHIP MANAGEMENT</div><h1>A connected service view.<br className="mobile-break"/> Privacy by default.</h1><p>Find a sample customer reference, understand its service context and keep access to personal information strictly purpose-limited.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="directory-preview-notice"><span><Lock size={17}/></span><div><strong>Privacy-conscious directory preview — no personal contact data</strong><p>Every profile is synthetic and uses a reference ID only. There are no names of real customers, addresses, phone numbers, identity records, emails or bank details.</p></div><b>REFERENCE ONLY</b></div>
  <div className="directory-hero"><div className="directory-hero-copy"><span className="eyebrow">CUSTOMER RELATIONSHIP CENTRE</span><h2>See the relationship without exposing more data.</h2><p>Connect applications, service touchpoints and ownership through controlled references. Give staff context without turning a customer directory into an unrestricted personal-data store.</p><div className="directory-hero-tags"><span><Users size={13}/> Relationship context</span><span><FileSearch size={13}/> Case references</span><span><ShieldCheck size={13}/> Privacy-first access</span></div></div><div className="directory-hero-art"><div className="directory-emblem"><Users size={41}/><i><CheckCircle2 size={13}/></i></div><small>DATA MINIMISATION</small></div></div>
  <div className="directory-metrics">
   <article><span className="directory-metric-icon blue"><Users size={17}/></span><small>Sample profiles</small><strong>{counts.profiles}</strong><em>Fictional references</em></article>
   <article><span className="directory-metric-icon green"><FileCheck2 size={17}/></span><small>Application / active</small><strong>{counts.active}</strong><em>Illustrative states</em></article>
   <article><span className="directory-metric-icon amber"><MessageSquare size={17}/></span><small>Support / follow-up</small><strong>{counts.support}</strong><em>Sample service context</em></article>
   <article><span className="directory-metric-icon violet"><CheckCircle2 size={17}/></span><small>Closed examples</small><strong>{counts.closed}</strong><em>History remains visible</em></article>
  </div>
  <div className="directory-tabs" role="tablist" aria-label="Customer directory sections">
   <button className={tab==="directory"?"active":""} onClick={()=>setTab("directory")}><LayoutDashboard size={14}/> Customer directory</button>
   <button className={tab==="relationship"?"active":""} onClick={()=>setTab("relationship")}><Activity size={14}/> Relationship timeline</button>
   <button className={tab==="privacy"?"active":""} onClick={()=>setTab("privacy")}><ShieldCheck size={14}/> Privacy & access</button>
  </div>
  {tab==="directory"&&<div className="directory-work-grid">
   <section className="directory-queue"><div className="directory-section-head"><div><span className="eyebrow">SAMPLE CUSTOMER REGISTER</span><h2>Customer references</h2></div><span>{filtered.length} of {customerDirectorySamples.length} examples</span></div>
    <div className="directory-filters"><div className="directory-search"><Search size={14}/><input aria-label="Search customer references" placeholder="Search reference, product or case" value={query} onChange={event=>setQuery(event.target.value)}/></div><select aria-label="Filter customer market" value={marketFilter} onChange={event=>setMarketFilter(event.target.value)}><option>All markets</option>{Array.from(new Set(customerDirectorySamples.map(item=>item.market))).map(market=><option key={market}>{market}</option>)}</select><select aria-label="Filter relationship state" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option>All relationship states</option><option>Application in review</option><option>Customer support</option><option>Follow-up required</option><option>Active sample</option><option>Closed sample</option></select></div>
    <div className="directory-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"directory-row selected":"directory-row"} onClick={()=>setSelectedId(item.id)}><span className="directory-avatar"><UserRound size={15}/></span><span className="directory-row-main"><strong>{item.label}</strong><small>{item.id} · {item.caseRef} · {item.market}</small><em>{item.product}</em></span><span className={"directory-status "+statusClass(item.status)}>{item.status}</span><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="directory-empty"><Search size={19}/><strong>No matching sample profiles</strong><span>Change the query or filters to view the demonstration directory.</span></div>}</div>
    <div className="directory-queue-foot"><span><Lock size={13}/> No direct contact fields displayed</span><span>Reference-only sample records</span></div>
   </section>
   <aside className="directory-detail"><div className="directory-section-head"><div><span className="eyebrow">SELECTED SAMPLE PROFILE</span><h2>{current.id}</h2></div><b className={"directory-status "+statusClass(current.status)}>{current.status}</b></div>
    <div className="directory-profile-head"><span><UserRound size={20}/></span><div><h3>{current.label}</h3><small>Customer reference · {current.id}</small></div></div>
    <div className="directory-detail-fields"><div><span>Market</span><strong>{current.market}</strong></div><div><span>Linked case</span><strong>{current.caseRef}</strong></div><div><span>Sample product</span><strong>{current.product}</strong></div><div><span>Applications</span><strong>{current.applications}</strong></div><div><span>Relationship owner</span><strong>{current.owner}</strong></div><div><span>Last sample activity</span><strong>{current.lastActivity}</strong></div></div>
    <p className="directory-summary">{current.summary}</p>
    <div className="directory-contact-note"><ShieldCheck size={14}/><span>Contact details are deliberately not present in this general directory preview.</span></div>
    <div className="directory-detail-actions"><button onClick={()=>setTab("relationship")}><Activity size={13}/> View relationship</button><button onClick={()=>previewAction("Open restricted profile details")}><Lock size={13}/> Restricted details</button></div>
    <small className="directory-disabled-note">No full profile, identity data, contact details or customer communication is available.</small>
   </aside>
  </div>}
  {tab==="relationship"&&<section className="directory-timeline-panel"><div className="directory-section-head"><div><span className="eyebrow">ILLUSTRATIVE SERVICE HISTORY</span><h2>{current.label} · relationship timeline</h2></div><span>{current.id} · sample only</span></div>
   <div className="directory-summary-strip"><span><UserRound size={17}/></span><div><strong>{current.id}</strong><p>{current.product} · {current.market} · {current.caseRef}</p></div><b className={"directory-status "+statusClass(current.status)}>{current.status}</b></div>
   <div className="directory-timeline">
    <article><span className="directory-timeline-icon blue"><FileText size={14}/></span><div><strong>Sample application linked</strong><p>A fictional application reference was associated with this relationship record.</p><small>24 Nov 2026 · Synthetic event</small></div></article>
    <article><span className="directory-timeline-icon violet"><FileSearch size={14}/></span><div><strong>Evidence checklist displayed</strong><p>The portal showed a document requirement list. No document file or identity evidence was accessed.</p><small>26 Nov 2026 · Synthetic event</small></div></article>
    <article><span className="directory-timeline-icon amber"><MessageSquare size={14}/></span><div><strong>Service touchpoint recorded</strong><p>A sample service event was added to illustrate a traceable customer support history.</p><small>{current.lastActivity} · Synthetic event</small></div></article>
    <article><span className="directory-timeline-icon green"><ShieldCheck size={14}/></span><div><strong>Access boundary applied</strong><p>The general relationship view uses references and omits direct personal contact fields.</p><small>Current preview · Local interface only</small></div></article>
   </div>
   <div className="directory-governance-note"><Lock size={16}/><p><strong>Relationship history is not a customer master record.</strong> In production, the authoritative customer service and identity systems must control what each role can see and why.</p></div>
   <button className="directory-review-button" onClick={()=>previewAction("Open full relationship history")}>Open full history preview <ArrowRight size={14}/></button>
  </section>}
  {tab==="privacy"&&<section className="directory-privacy-panel"><div className="directory-section-head"><div><span className="eyebrow">PRIVACY & ACCESS MODEL</span><h2>Customer information safeguards</h2></div><span>{customerPrivacyControls.length} principles</span></div>
   <p className="directory-intro">A relationship directory should provide enough context to serve the customer without copying sensitive identity, banking or contact data into every workspace.</p>
   <div className="directory-privacy-grid">{customerPrivacyControls.map((item,index)=><article key={item.title}><span>{index+1}</span><div><strong>{item.title}</strong><p>{item.detail}</p></div><b>Required principle</b></article>)}</div>
   <div className="directory-governance-note"><AlertCircle size={16}/><p><strong>No consent has been captured.</strong> Contact preferences, marketing permissions and data-rights requests must be managed through authenticated, versioned services—not inferred from a sample profile.</p></div>
   <button className="directory-review-button" onClick={()=>previewAction("Review customer privacy controls")}>Review privacy controls <ArrowRight size={14}/></button>
  </section>}
  <div className="directory-footer"><span><ShieldCheck size={14}/> Reference-only profiles · privacy-first access · sample history</span><button onClick={()=>previewAction("Customer directory governance review")}>Review directory readiness</button></div>
 </section>;
}

type ApplicationSample={
 id:string;
 reference:string;
 product:string;
 market:string;
 status:"Completeness review"|"Waiting for information"|"Verification"|"Final review"|"Review complete · sample";
 stage:string;
 owner:string;
 updated:string;
 received:string;
 progress:number;
 requirements:{name:string;state:"Received · sample"|"Requested · sample"|"In review · sample"|"Not applicable · sample"}[];
 summary:string;
 next:string;
};

const applicationSamples:ApplicationSample[]=[
 {id:"APP-DEMO-1048",reference:"LN-SAMPLE-1048",product:"Personal loan · demo",market:"Nigeria · NGN",status:"Completeness review",stage:"Initial completeness review",owner:"Unassigned sample queue",updated:"29 Nov 2026 · 09:42",received:"27 Nov 2026",progress:28,requirements:[{name:"Identity evidence",state:"Received · sample"},{name:"Income information",state:"Received · sample"},{name:"Residential address",state:"In review · sample"},{name:"Application declaration",state:"Received · sample"}],summary:"An illustrative application is at the initial completeness checkpoint. The record contains no real identity or income documents.",next:"Check whether the listed evidence categories are complete and legible in the authorised document service before progressing."},
 {id:"APP-DEMO-1042",reference:"LN-SAMPLE-1042",product:"Small business loan · demo",market:"Nigeria · NGN",status:"Waiting for information",stage:"Additional information",owner:"Operations team · demo",updated:"29 Nov 2026 · 08:16",received:"25 Nov 2026",progress:46,requirements:[{name:"Business registration",state:"Requested · sample"},{name:"Business income summary",state:"Received · sample"},{name:"Business address",state:"Received · sample"},{name:"Applicant declaration",state:"Received · sample"}],summary:"A fictional business-finance example is waiting for an additional requirement. No customer request or outbound notification was sent.",next:"Confirm the requirement is applicable, explain why it is needed and offer an approved alternative route where policy allows."},
 {id:"APP-DEMO-1037",reference:"LN-SAMPLE-1037",product:"Education loan · demo",market:"Ghana · GHS",status:"Verification",stage:"Verification review",owner:"Verification team · demo",updated:"28 Nov 2026 · 16:30",received:"21 Nov 2026",progress:68,requirements:[{name:"Identity evidence",state:"Received · sample"},{name:"Education enrolment",state:"Received · sample"},{name:"Fee information",state:"In review · sample"},{name:"Applicant declaration",state:"Received · sample"}],summary:"A demonstration application is at a human verification checkpoint. There is no external identity provider, document validation or automated assessment.",next:"Review only the permitted evidence and record the basis for any request for clarification."},
 {id:"APP-DEMO-1029",reference:"LN-SAMPLE-1029",product:"Vehicle finance · demo",market:"Kenya · KES",status:"Final review",stage:"Final case review",owner:"Senior review desk · demo",updated:"28 Nov 2026 · 11:05",received:"18 Nov 2026",progress:88,requirements:[{name:"Identity evidence",state:"Received · sample"},{name:"Vehicle information",state:"Received · sample"},{name:"Insurance information",state:"In review · sample"},{name:"Final review checklist",state:"In review · sample"}],summary:"A fictional vehicle-finance example is shown at a final review stage. This is not a lending approval or credit decision.",next:"Confirm that the review record is complete and that any customer-facing outcome is handled only by the authorised decision service."},
 {id:"APP-DEMO-1017",reference:"LN-SAMPLE-1017",product:"Healthcare access · demo",market:"South Africa · ZAR",status:"Review complete · sample",stage:"Review completed",owner:"Operations team · demo",updated:"27 Nov 2026 · 14:12",received:"14 Nov 2026",progress:100,requirements:[{name:"Application declaration",state:"Received · sample"},{name:"Healthcare cost information",state:"Received · sample"},{name:"Applicant consent",state:"Received · sample"},{name:"Review record",state:"Received · sample"}],summary:"A completed workflow sample demonstrates a closed review stage only. It does not represent an offer, approval, disbursement or active loan.",next:"Keep the sample audit trail visible and do not infer that a customer has received funds or entered a contract."}
];

const applicationStageSequence=["Application submitted","Completeness review","Additional information","Verification","Final review","Outcome communicated"];
const applicationRequirementClass=(value:string)=>value.startsWith("Received")?"received":value.startsWith("Requested")?"requested":value.startsWith("In review")?"in-review":"na";
const applicationStatusClass=(value:string)=>value==="Completeness review"?"review":value==="Waiting for information"?"waiting":value==="Verification"?"verification":value==="Final review"?"final":value.startsWith("Review complete")?"complete":"review";

function ApplicationManagementWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [query,setQuery]=useState("");
 const [statusFilter,setStatusFilter]=useState("All application states");
 const [marketFilter,setMarketFilter]=useState("All markets");
 const [selectedId,setSelectedId]=useState("APP-DEMO-1048");
 const [tab,setTab]=useState<"applications"|"requirements"|"journey">("applications");
 const current=applicationSamples.find(item=>item.id===selectedId)||applicationSamples[0];
 const filtered=applicationSamples.filter(item=>(statusFilter==="All application states"||item.status===statusFilter)&&(marketFilter==="All markets"||item.market===marketFilter)&&[item.id,item.reference,item.product,item.market,item.stage,item.owner,item.status].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={
  total:applicationSamples.length,
  pending:applicationSamples.filter(item=>item.status==="Completeness review"||item.status==="Waiting for information").length,
  review:applicationSamples.filter(item=>item.status==="Verification"||item.status==="Final review").length,
  complete:applicationSamples.filter(item=>item.status.startsWith("Review complete")).length
 };
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No application, requirement, customer record or lending decision was changed.");
 return <section className="operations-page application-management-page">
  <div className="page-heading staff-heading"><div><div className="eyebrow">LENDING OPERATIONS / APPLICATION LIFECYCLE</div><h1>Every application.<br className="mobile-break"/> Every next step visible.</h1><p>Manage the application review queue, see progress across each stage and keep missing requirements clearly linked to their sample cases.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="application-preview-notice"><span><ShieldCheck size={17}/></span><div><strong>Application management preview — no live lending decisions</strong><p>All applications, references, dates, markets and requirement states are synthetic. There are no real submissions, customer documents, eligibility assessments, offers or credit decisions.</p></div><b>DEMO RECORDS</b></div>
  <div className="application-hero"><div className="application-hero-copy"><span className="eyebrow">APPLICATION CONTROL CENTRE</span><h2>One clear journey from submission to outcome.</h2><p>Give reviewers one place to see the current stage, outstanding information, responsible team and next review task — with decisions kept separate from workflow progress.</p><div className="application-hero-tags"><span><Workflow size={13}/> Stage visibility</span><span><ListChecks size={13}/> Requirement tracking</span><span><Users size={13}/> Human-led review</span></div></div><div className="application-hero-art"><div className="application-emblem"><FileText size={41}/><i><CheckCircle2 size={13}/></i></div><small>APPLICATION LIFECYCLE</small></div></div>
  <div className="application-metrics">
   <article><span className="application-metric-icon blue"><FileText size={17}/></span><small>Sample applications</small><strong>{counts.total}</strong><em>Fictional register</em></article>
   <article><span className="application-metric-icon amber"><Clock3 size={17}/></span><small>Completeness / info</small><strong>{counts.pending}</strong><em>Next-step examples</em></article>
   <article><span className="application-metric-icon violet"><FileSearch size={17}/></span><small>Under review</small><strong>{counts.review}</strong><em>Human checkpoint samples</em></article>
   <article><span className="application-metric-icon green"><CheckCircle2 size={17}/></span><small>Review completed</small><strong>{counts.complete}</strong><em>No approval implied</em></article>
  </div>
  <div className="application-tabs" role="tablist" aria-label="Application management sections">
   <button className={tab==="applications"?"active":""} onClick={()=>setTab("applications")}><LayoutDashboard size={14}/> Application queue</button>
   <button className={tab==="requirements"?"active":""} onClick={()=>setTab("requirements")}><ListChecks size={14}/> Requirements</button>
   <button className={tab==="journey"?"active":""} onClick={()=>setTab("journey")}><Workflow size={14}/> Stage journey</button>
  </div>
  {tab==="applications"&&<div className="application-work-grid">
   <section className="application-queue"><div className="application-section-head"><div><span className="eyebrow">SAMPLE APPLICATION REGISTER</span><h2>Application review queue</h2></div><span>{filtered.length} of {applicationSamples.length} examples</span></div>
    <div className="application-filters"><div className="application-search"><Search size={14}/><input aria-label="Search applications" placeholder="Search application, reference or product" value={query} onChange={event=>setQuery(event.target.value)}/></div><select aria-label="Filter application status" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option>All application states</option><option>Completeness review</option><option>Waiting for information</option><option>Verification</option><option>Final review</option><option>Review complete · sample</option></select><select aria-label="Filter application market" value={marketFilter} onChange={event=>setMarketFilter(event.target.value)}><option>All markets</option>{Array.from(new Set(applicationSamples.map(item=>item.market))).map(market=><option key={market}>{market}</option>)}</select></div>
    <div className="application-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"application-row selected":"application-row"} onClick={()=>setSelectedId(item.id)}><span className="application-row-icon"><FileText size={15}/></span><span className="application-row-main"><strong>{item.product}</strong><small>{item.id} · {item.reference} · {item.market}</small><em>{item.stage} · {item.updated}</em><span className="application-row-progress"><i style={{width:item.progress+"%"}}/></span></span><span className={"application-status "+applicationStatusClass(item.status)}>{item.status}</span><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="application-empty"><Search size={19}/><strong>No matching sample applications</strong><span>Adjust the search or filters to view the demonstration queue.</span></div>}</div>
    <div className="application-queue-foot"><span><ShieldCheck size={13}/> Synthetic applications only</span><span>Last sample update · 29 Nov 2026</span></div>
   </section>
   <aside className="application-detail"><div className="application-section-head"><div><span className="eyebrow">SELECTED SAMPLE APPLICATION</span><h2>{current.id}</h2></div><b className={"application-status "+applicationStatusClass(current.status)}>{current.status}</b></div>
    <div className="application-detail-title"><span><FileText size={18}/></span><div><h3>{current.product}</h3><small>{current.reference} · {current.market}</small></div></div>
    <div className="application-progress-card"><div><small>WORKFLOW PROGRESS · ILLUSTRATIVE</small><strong>{current.progress}%</strong></div><span><i style={{width:current.progress+"%"}}/></span><em>Progress shows stage completion only. It is not an approval probability or credit score.</em></div>
    <div className="application-detail-fields"><div><span>Current stage</span><strong>{current.stage}</strong></div><div><span>Received</span><strong>{current.received}</strong></div><div><span>Last updated</span><strong>{current.updated}</strong></div><div><span>Review owner</span><strong>{current.owner}</strong></div></div>
    <p className="application-summary">{current.summary}</p>
    <div className="application-next-step"><strong><ArrowRight size={14}/> Next review task</strong><p>{current.next}</p></div>
    <div className="application-detail-actions"><button onClick={()=>setTab("requirements")}><ListChecks size={13}/> View requirements</button><button onClick={()=>previewAction("Open application record") }><Lock size={13}/> Restricted record</button></div>
    <small className="application-disabled-note">No approve, decline, offer, pricing or document-download actions are enabled.</small>
   </aside>
  </div>}
  {tab==="requirements"&&<section className="application-requirements-panel"><div className="application-section-head"><div><span className="eyebrow">EVIDENCE REQUIREMENTS · SAMPLE</span><h2>{current.id} · requirement checklist</h2></div><span>{current.requirements.filter(item=>item.state.startsWith("Received")).length} received examples</span></div>
   <p className="application-panel-intro">The requirement list is driven by the selected sample application. In production, required items must come from an approved product and market policy, with a clear explanation and accessible alternatives where permitted.</p>
   <div className="application-requirement-list">{current.requirements.map((item,index)=><article key={item.name}><span className={"application-requirement-icon "+applicationRequirementClass(item.state)}>{item.state.startsWith("Received")?<CheckCircle2 size={15}/>:item.state.startsWith("Requested")?<Clock3 size={15}/>:item.state.startsWith("In review")?<FileSearch size={15}/>:<FileText size={15}/>}</span><div><strong>{item.name}</strong><small>Requirement {index+1} · {current.id}</small></div><b className={"application-requirement-state "+applicationRequirementClass(item.state)}>{item.state}</b></article>)}</div>
   <div className="application-requirement-note"><ShieldCheck size={15}/><p><strong>Requirements are not verified documents.</strong> This preview contains labels only. No files are uploaded, inspected, accepted or rejected.</p></div>
   <button className="application-action-preview" onClick={()=>previewAction("Review requirement policy")}>Review requirement policy <ArrowRight size={14}/></button>
  </section>}
  {tab==="journey"&&<section className="application-journey-panel"><div className="application-section-head"><div><span className="eyebrow">WORKFLOW STAGE MAP</span><h2>{current.id} · application journey</h2></div><span>Stage position · {current.progress}% sample</span></div>
   <p className="application-panel-intro">Each stage should have a named owner, required evidence, a clear entry and exit condition and a customer-facing explanation. The visual stage map is not a credit decision or service commitment.</p>
   <div className="application-journey-list">{applicationStageSequence.map((stage,index)=>{const active=index===Math.min(5,Math.floor(current.progress/20));const done=index<Math.floor(current.progress/20);return <article className={done?"done":active?"active":"upcoming"} key={stage}><span>{done?<CheckCircle2 size={15}/>:index+1}</span><div><strong>{stage}</strong><small>{done?"Illustrative stage complete":active?"Current sample stage":"Upcoming stage"}</small></div><b>{done?"Complete":active?"Current":"Upcoming"}</b></article>;})}</div>
   <div className="application-journey-note"><AlertCircle size={16}/><p><strong>Workflow completion is not a lending outcome.</strong> An authorised decision service and properly governed customer communications would be separate production capabilities.</p></div>
   <button className="application-action-preview" onClick={()=>previewAction("Open workflow configuration")}>Open workflow configuration <ArrowRight size={14}/></button>
  </section>}
  <div className="application-footer"><span><ShieldCheck size={14}/> Synthetic workflow · requirement preview · human-led review</span><button onClick={()=>previewAction("Application governance review")}>Review application controls</button></div>
 </section>;
}

type IntakeField={
 id:string;
 label:string;
 kind:"Short answer"|"Choice"|"Date"|"Information only"|"Document category";
 required:boolean;
 description:string;
};

type IntakeSection={
 id:string;
 title:string;
 description:string;
 fields:IntakeField[];
};

const intakeTemplates=["Personal finance · demo","Small business · demo","Vehicle finance · demo","Education finance · demo"];
const intakeSections:IntakeSection[]=[
 {id:"overview",title:"Application overview",description:"Explain the purpose of the form, the expected steps and what information is needed before the customer begins.",fields:[
  {id:"purpose",label:"What is the finance for?",kind:"Choice",required:true,description:"Purpose categories only. Do not ask the customer to disclose unnecessary personal details."},
  {id:"amount-band",label:"Requested amount range",kind:"Choice",required:true,description:"A future configuration may use approved amount bands; no quotes or affordability calculations are shown here."},
  {id:"market",label:"Country or market",kind:"Choice",required:true,description:"Select from the markets supported by the chosen product and the approved local policy."}
 ]},
 {id:"applicant",title:"Applicant context",description:"Collect only the information needed for the product's approved intake process and explain why each item is requested.",fields:[
  {id:"applicant-type",label:"Applicant type",kind:"Choice",required:true,description:"Personal applicant, business applicant or another approved customer category."},
  {id:"contact-preference",label:"Preferred contact method",kind:"Choice",required:false,description:"Only enable after a secure preference and consent service exists."},
  {id:"residency",label:"Residency category",kind:"Choice",required:false,description:"Market-dependent field requiring legal and privacy review."}
 ]},
 {id:"evidence",title:"Supporting information",description:"Show evidence categories and secure upload instructions. The upload control remains disabled until storage and review controls are implemented.",fields:[
  {id:"identity-category",label:"Identity evidence category",kind:"Document category",required:true,description:"Category label only; no identity document is collected in this preview."},
  {id:"income-category",label:"Income information category",kind:"Document category",required:false,description:"Only request where relevant to the product, applicable rules and approved policy."},
  {id:"purpose-evidence",label:"Purpose-related evidence",kind:"Document category",required:false,description:"Use only for products where this evidence is necessary and proportionate."}
 ]},
 {id:"declaration",title:"Review and declaration",description:"Present a clear summary, privacy explanation, disclosures and consent choices as separate, versioned records.",fields:[
  {id:"summary",label:"Review application summary",kind:"Information only",required:true,description:"Give the applicant a chance to check the information before any real submission."},
  {id:"privacy",label:"Privacy notice acknowledgement",kind:"Choice",required:true,description:"Record a versioned acknowledgement; do not bundle optional marketing consent into this control."},
  {id:"declaration-confirm",label:"Applicant declaration",kind:"Choice",required:true,description:"Use clear wording and retain the exact version presented to the applicant."}
 ]}
];

function ApplicationIntakeDesigner({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [template,setTemplate]=useState(intakeTemplates[0]);
 const [selectedSection,setSelectedSection]=useState("overview");
 const [selectedTab,setSelectedTab]=useState<"builder"|"preview"|"governance">("builder");
 const [hiddenFields,setHiddenFields]=useState<string[]>([]);
 const [optionalFields,setOptionalFields]=useState<string[]>([]);
 const current=intakeSections.find(section=>section.id===selectedSection)||intakeSections[0];
 const visibleFieldCount=intakeSections.reduce((total,section)=>total+section.fields.filter(field=>!hiddenFields.includes(field.id)).length,0);
 const requiredCount=intakeSections.reduce((total,section)=>total+section.fields.filter(field=>field.required&&!optionalFields.includes(field.id)&&!hiddenFields.includes(field.id)).length,0);
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No customer form, product policy, consent wording or application requirement was published.");
 const toggleHidden=(id:string)=>setHiddenFields(previous=>previous.includes(id)?previous.filter(value=>value!==id):[...previous,id]);
 const toggleOptional=(id:string)=>setOptionalFields(previous=>previous.includes(id)?previous.filter(value=>value!==id):[...previous,id]);
 return <section className="operations-page intake-page">
  <div className="page-heading staff-heading"><div><div className="eyebrow">PRODUCT & WORKFLOWS / CUSTOMER INTAKE</div><h1>A simpler application.<br className="mobile-break"/> A better-informed customer.</h1><p>Arrange application sections, review each field's purpose and preview the customer journey before any form is approved for use.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="intake-preview-notice"><span><ShieldCheck size={17}/></span><div><strong>Form design preview — no customer responses are collected</strong><p>All templates and fields are illustrative. Changes remain local to this screen; no live application form, consent record, document upload or customer data is saved.</p></div><b>DRAFT CONCEPT</b></div>
  <div className="intake-hero"><div className="intake-hero-copy"><span className="eyebrow">APPLICATION INTAKE DESIGN STUDIO</span><h2>Ask for what is needed. Explain why it matters.</h2><p>Keep applications understandable, accessible and proportionate. Each field should have a clear purpose, an approved policy source and a reason the customer can understand.</p><div className="intake-hero-tags"><span><ListChecks size={13}/> Structured sections</span><span><ShieldCheck size={13}/> Purpose-led questions</span><span><UserRound size={13}/> Customer-first preview</span></div></div><div className="intake-hero-art"><div className="intake-emblem"><ListChecks size={41}/><i><CheckCircle2 size={13}/></i></div><small>DESIGNED FOR CLARITY</small></div></div>
  <div className="intake-metrics">
   <article><span className="intake-metric-icon blue"><LayoutDashboard size={17}/></span><small>Form template</small><strong>{intakeTemplates.length}</strong><em>Illustrative starting points</em></article>
   <article><span className="intake-metric-icon violet"><ListChecks size={17}/></span><small>Visible fields</small><strong>{visibleFieldCount}</strong><em>Local preview configuration</em></article>
   <article><span className="intake-metric-icon amber"><ClipboardCheck size={17}/></span><small>Required fields</small><strong>{requiredCount}</strong><em>Proposed labels only</em></article>
   <article><span className="intake-metric-icon green"><ShieldCheck size={17}/></span><small>Sections</small><strong>{intakeSections.length}</strong><em>Governance review required</em></article>
  </div>
  <div className="intake-toolbar"><label><span>FORM TEMPLATE</span><select value={template} onChange={event=>setTemplate(event.target.value)}>{intakeTemplates.map(item=><option key={item}>{item}</option>)}</select></label><span className="intake-draft-badge"><i/> Draft concept · not published</span></div>
  <div className="intake-tabs" role="tablist" aria-label="Application form designer sections">
   <button className={selectedTab==="builder"?"active":""} onClick={()=>setSelectedTab("builder")}><SlidersHorizontal size={14}/> Form builder</button>
   <button className={selectedTab==="preview"?"active":""} onClick={()=>setSelectedTab("preview")}><Smartphone size={14}/> Customer preview</button>
   <button className={selectedTab==="governance"?"active":""} onClick={()=>setSelectedTab("governance")}><ShieldCheck size={14}/> Field governance</button>
  </div>
  {selectedTab==="builder"&&<div className="intake-builder-grid">
   <section className="intake-section-nav"><div className="intake-section-head"><div><span className="eyebrow">FORM STRUCTURE</span><h2>Sections</h2></div><span>{intakeSections.length} steps</span></div>
    {intakeSections.map((section,index)=><button key={section.id} className={selectedSection===section.id?"intake-section-button selected":"intake-section-button"} onClick={()=>setSelectedSection(section.id)}><span>{String(index+1).padStart(2,"0")}</span><div><strong>{section.title}</strong><small>{section.fields.filter(field=>!hiddenFields.includes(field.id)).length} visible fields</small></div><ChevronRight size={14}/></button>)}
    <div className="intake-section-foot"><Lock size={13}/> Section order is a local preview only</div>
   </section>
   <section className="intake-field-panel"><div className="intake-section-head"><div><span className="eyebrow">SELECTED SECTION</span><h2>{current.title}</h2></div><span>{current.fields.length} configured fields</span></div><p className="intake-section-description">{current.description}</p>
    <div className="intake-field-list">{current.fields.map(field=><article className={hiddenFields.includes(field.id)?"intake-field-card hidden":"intake-field-card"} key={field.id}><div className="intake-field-top"><div><strong>{field.label}</strong><small>{field.kind} · {optionalFields.includes(field.id)?"Optional":field.required?"Required":"Optional"}</small></div><span className="intake-field-kind">{field.kind}</span></div><p>{field.description}</p><div className="intake-field-actions"><button onClick={()=>toggleOptional(field.id)}>{optionalFields.includes(field.id)?"Mark required":"Mark optional"}</button><button onClick={()=>toggleHidden(field.id)}>{hiddenFields.includes(field.id)?"Restore field":"Hide in preview"}</button></div></article>)}</div>
    <div className="intake-builder-warning"><AlertCircle size={15}/><p><strong>Local draft only.</strong> Field toggles demonstrate the design controls. Product owners and compliance reviewers must approve the purpose, wording and market applicability before a production form exists.</p></div>
   </section>
  </div>}
  {selectedTab==="preview"&&<section className="intake-customer-preview"><div className="intake-section-head"><div><span className="eyebrow">CUSTOMER JOURNEY PREVIEW</span><h2>{template}</h2></div><span>Static preview · no form submission</span></div>
   <div className="intake-customer-sheet"><div className="intake-customer-brand"><span><Landmark size={18}/> NORTHLINE</span><b>APPLICATION PREVIEW</b></div><div className="intake-customer-progress"><span className="current">01 · Overview</span><i/><span>02 · Applicant context</span><i/><span>03 · Supporting information</span><i/><span>04 · Review</span></div>
    <div className="intake-customer-intro"><span className="eyebrow">LET'S GET STARTED</span><h3>Tell us a little about what you need.</h3><p>This is a design preview showing how a future application could explain each step before a customer shares information.</p></div>
    {intakeSections.map(section=><div className="intake-preview-section" key={section.id}><h4>{section.title}</h4><p>{section.description}</p>{section.fields.filter(field=>!hiddenFields.includes(field.id)).map(field=><div className="intake-preview-field" key={field.id}><label>{field.label}{!optionalFields.includes(field.id)&&field.required&&<b>Required</b>}</label><div>{field.kind==="Information only"?"Information will appear here":field.kind==="Document category"?"Secure evidence step planned":"Choose an option · preview only"}</div><small>{field.description}</small></div>)}</div>)}
    <div className="intake-preview-submit"><Lock size={14}/> Submit disabled · this preview does not collect or transmit information</div>
   </div>
   <button className="intake-preview-action" onClick={()=>previewAction("Preview application submission")}>Submission remains disabled <ArrowRight size={14}/></button>
  </section>}
  {selectedTab==="governance"&&<section className="intake-governance"><div className="intake-section-head"><div><span className="eyebrow">FORM ASSURANCE</span><h2>Before an application form can go live</h2></div><span>Required governance checks</span></div>
   <div className="intake-governance-grid">
    <article><span><FileSearch size={16}/></span><div><strong>Purpose and necessity</strong><p>Document why each field is needed, whether it is proportionate and which approved policy requires it.</p></div><b>Required</b></article>
    <article><span><Globe2 size={16}/></span><div><strong>Market-specific rules</strong><p>Review permitted fields, disclosures and evidence requirements for each supported jurisdiction.</p></div><b>Required</b></article>
    <article><span><CircleHelp size={16}/></span><div><strong>Accessibility and clarity</strong><p>Use plain language, keyboard navigation, clear error messages and alternative ways to complete a task.</p></div><b>Required</b></article>
    <article><span><Lock size={16}/></span><div><strong>Secure handling</strong><p>Implement authentication, encryption, validation, retention, access control and safe file handling before collection.</p></div><b>Required</b></article>
    <article><span><ShieldCheck size={16}/></span><div><strong>Consent separation</strong><p>Keep service-required acknowledgements separate from optional marketing permissions and record versions.</p></div><b>Required</b></article>
    <article><span><Users size={16}/></span><div><strong>Independent approval</strong><p>Require product, operations, privacy and compliance sign-off with a versioned release and rollback path.</p></div><b>Required</b></article>
   </div>
   <div className="intake-governance-note"><AlertCircle size={16}/><p><strong>No live form publishing.</strong> The preview has no form schema API, save service, customer response storage or approval workflow connected.</p></div>
   <button className="intake-governance-action" onClick={()=>previewAction("Start form governance review")}>Review form readiness <ArrowRight size={14}/></button>
  </section>}
  <div className="intake-footer"><span><ShieldCheck size={14}/> Form design preview · no submissions · no customer data storage</span><button onClick={()=>previewAction("Publish application form")}>Publishing disabled</button></div>
 </section>;
}

type ConsentSample={
 id:string;
 subject:string;
 purpose:string;
 channel:string;
 version:string;
 state:"Granted · sample"|"Withdrawn · sample"|"Not collected · sample"|"Review required · sample";
 recorded:string;
 source:string;
 note:string;
};
const consentSamples:ConsentSample[]=[
 {id:"CNS-DEMO-2008",subject:"CU-DEMO-1042",purpose:"Application processing",channel:"Customer portal",version:"Consent v2.1",state:"Granted · sample",recorded:"29 Nov 2026 · 09:18",source:"Authenticated portal · simulated",note:"A demonstration consent record for processing information required to assess and administer a submitted application."},
 {id:"CNS-DEMO-2007",subject:"CU-DEMO-1038",purpose:"Service communications",channel:"In-app preference",version:"Preference v1.4",state:"Granted · sample",recorded:"28 Nov 2026 · 15:18",source:"Preference centre · simulated",note:"An illustrative service-channel preference. Essential legal or operational notices must be distinguished from optional communications."},
 {id:"CNS-DEMO-2006",subject:"CU-DEMO-1031",purpose:"Optional product updates",channel:"Customer portal",version:"Marketing v1.0",state:"Withdrawn · sample",recorded:"28 Nov 2026 · 11:42",source:"Preference centre · simulated",note:"A sample withdrawal demonstrates that optional marketing permissions must remain separate from service delivery and application processing."},
 {id:"CNS-DEMO-2005",subject:"CU-DEMO-1029",purpose:"Third-party data sharing",channel:"Not recorded",version:"Disclosure v1.2",state:"Not collected · sample",recorded:"27 Nov 2026 · 13:26",source:"No consent event",note:"No consent is represented. A production integration must not infer permission from silence, account creation or an unrelated consent."},
 {id:"CNS-DEMO-2004",subject:"CU-DEMO-1024",purpose:"Document retention notice",channel:"Customer portal",version:"Notice v1.1",state:"Review required · sample",recorded:"26 Nov 2026 · 09:14",source:"Legacy notice · simulated",note:"An example requiring review because a notice version may have changed. It is not evidence that the customer accepted a new term."}
];
type RightsSample={id:string;subject:string;request:"Access"|"Correction"|"Erasure review"|"Data portability";status:"Received · sample"|"Identity check pending · sample"|"In review · sample"|"Completed · sample";received:string;due:string;detail:string};
const rightsSamples:RightsSample[]=[
 {id:"DSR-DEMO-301",subject:"CU-DEMO-1042",request:"Access",status:"In review · sample",received:"26 Nov 2026",due:"10 Dec 2026",detail:"A fictional request to understand what personal information is held and how it is used."},
 {id:"DSR-DEMO-302",subject:"CU-DEMO-1038",request:"Correction",status:"Identity check pending · sample",received:"27 Nov 2026",due:"11 Dec 2026",detail:"A sample correction request. Any identity check must be proportionate and handled through a secure authenticated channel."},
 {id:"DSR-DEMO-303",subject:"CU-DEMO-1031",request:"Erasure review",status:"Received · sample",received:"28 Nov 2026",due:"12 Dec 2026",detail:"A demonstration request requiring assessment of legal retention duties, active disputes and applicable exceptions before any action."},
 {id:"DSR-DEMO-304",subject:"CU-DEMO-1029",request:"Data portability",status:"Completed · sample",received:"20 Nov 2026",due:"04 Dec 2026",detail:"A fictional completed request illustrating a documented response and secure delivery process."}
];
const privacyPrinciples=[
 {title:"Purpose and lawful basis",detail:"Document a valid, market-appropriate basis for each processing purpose. Do not treat consent as the universal basis for every necessary service operation."},
 {title:"Separate optional permissions",detail:"Keep marketing and optional sharing distinct from application servicing, statutory notices and other necessary processing."},
 {title:"Versioned notice and evidence",detail:"Retain the exact notice version, timestamp, collection channel and proof of the action without storing unnecessary duplicate personal data."},
 {title:"Customer rights handling",detail:"Provide accessible routes for access, correction, objection, restriction, portability and erasure review where applicable."},
 {title:"Retention and deletion",detail:"Apply approved retention schedules, legal holds and verifiable disposal. A deletion request is not an automatic instruction to destroy regulated records."},
 {title:"Third-party governance",detail:"Record processor roles, data-sharing purposes, transfer safeguards, contract status and periodic supplier reviews."}
];
function CustomerPrivacyWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [tab,setTab]=useState<"consents"|"rights"|"governance">("consents");
 const [query,setQuery]=useState("");
 const [stateFilter,setStateFilter]=useState("All consent states");
 const [selectedId,setSelectedId]=useState("CNS-DEMO-2008");
 const current=consentSamples.find(item=>item.id===selectedId)||consentSamples[0];
 const filtered=consentSamples.filter(item=>(stateFilter==="All consent states"||item.state===stateFilter)&&[item.id,item.subject,item.purpose,item.channel,item.version,item.state].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={granted:consentSamples.filter(item=>item.state.startsWith("Granted")).length,withdrawn:consentSamples.filter(item=>item.state.startsWith("Withdrawn")).length,review:consentSamples.filter(item=>item.state.startsWith("Review")).length,rights:rightsSamples.length};
 const stateClass=(value:string)=>value.startsWith("Granted")?"granted":value.startsWith("Withdrawn")?"withdrawn":value.startsWith("Review")?"review":"neutral";
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No consent, customer preference, privacy request or personal record was changed.");
 return <section className="operations-page privacy-workspace">
  <div className="page-heading staff-heading"><div><div className="eyebrow">CUSTOMER TRUST / DATA PROTECTION GOVERNANCE</div><h1>Respect every choice.<br className="mobile-break"/> Account for every use.</h1><p>Review illustrative consent evidence, customer data-rights requests and the controls required to protect personal information across the lending journey.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="privacy-preview-notice"><span><Lock size={17}/></span><div><strong>Privacy governance preview — no real consent or personal data</strong><p>All references, events and requests are synthetic. No consent is captured, changed or inferred, and no customer rights request is submitted or processed.</p></div><b>DEMO ONLY</b></div>
  <div className="privacy-hero"><div><span className="eyebrow">CUSTOMER DATA TRUST CENTRE</span><h2>Privacy should be visible, explainable and auditable.</h2><p>Keep the purpose, notice version, customer choice and retention rules connected. A single preference must never silently authorise unrelated processing.</p><div className="privacy-hero-tags"><span><ShieldCheck size={13}/> Purpose limitation</span><span><ClipboardCheck size={13}/> Versioned evidence</span><span><UserRound size={13}/> Customer rights</span></div></div><div className="privacy-hero-art"><div><Lock size={36}/><i><CheckCircle2 size={13}/></i></div><small>TRUST BY DESIGN</small></div></div>
  <div className="privacy-metrics">
   <article><span className="privacy-metric-icon blue"><ClipboardCheck size={17}/></span><small>Granted examples</small><strong>{counts.granted}</strong><em>Illustrative only</em></article>
   <article><span className="privacy-metric-icon amber"><Eye size={17}/></span><small>Withdrawn examples</small><strong>{counts.withdrawn}</strong><em>Optional choice</em></article>
   <article><span className="privacy-metric-icon violet"><AlertCircle size={17}/></span><small>Review required</small><strong>{counts.review}</strong><em>Version governance</em></article>
   <article><span className="privacy-metric-icon green"><UserRound size={17}/></span><small>Rights requests</small><strong>{counts.rights}</strong><em>Sample register</em></article>
  </div>
  <div className="privacy-tabs" role="tablist" aria-label="Privacy governance sections">
   <button className={tab==="consents"?"active":""} onClick={()=>setTab("consents")}><ClipboardCheck size={14}/> Consent register</button>
   <button className={tab==="rights"?"active":""} onClick={()=>setTab("rights")}><UserRound size={14}/> Data rights requests</button>
   <button className={tab==="governance"?"active":""} onClick={()=>setTab("governance")}><ShieldCheck size={14}/> Governance controls</button>
  </div>
  {tab==="consents"&&<div className="privacy-work-grid">
   <section className="privacy-register"><div className="privacy-section-head"><div><span className="eyebrow">SYNTHETIC CONSENT EVENTS</span><h2>Consent and preference register</h2></div><span>{filtered.length} of {consentSamples.length} examples</span></div>
    <div className="privacy-filters"><div className="privacy-search"><Search size={14}/><input aria-label="Search consent records" placeholder="Search reference, purpose or version" value={query} onChange={event=>setQuery(event.target.value)}/></div><select aria-label="Filter consent state" value={stateFilter} onChange={event=>setStateFilter(event.target.value)}><option>All consent states</option><option>Granted · sample</option><option>Withdrawn · sample</option><option>Not collected · sample</option><option>Review required · sample</option></select></div>
    <div className="privacy-register-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"privacy-register-row selected":"privacy-register-row"} onClick={()=>setSelectedId(item.id)}><span className="privacy-register-icon"><ClipboardCheck size={15}/></span><span className="privacy-register-copy"><strong>{item.purpose}</strong><small>{item.id} · {item.subject} · {item.version}</small><em>{item.channel} · {item.recorded}</em></span><b className={"privacy-state "+stateClass(item.state)}>{item.state}</b><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="privacy-empty"><Search size={18}/><strong>No matching sample consent events</strong><span>Change the search or filter to see the illustrative register.</span></div>}</div>
    <div className="privacy-register-foot"><span><Lock size={13}/> No real consent evidence stored</span><span>Reference-only records</span></div>
   </section>
   <aside className="privacy-detail"><div className="privacy-section-head"><div><span className="eyebrow">SELECTED SAMPLE EVENT</span><h2>{current.id}</h2></div><b className={"privacy-state "+stateClass(current.state)}>{current.state}</b></div>
    <div className="privacy-purpose-card"><span><ShieldCheck size={19}/></span><div><strong>{current.purpose}</strong><small>{current.subject} · {current.version}</small></div></div>
    <div className="privacy-detail-fields"><div><span>Collection channel</span><strong>{current.channel}</strong></div><div><span>Recorded</span><strong>{current.recorded}</strong></div><div><span>Evidence source</span><strong>{current.source}</strong></div><div><span>Notice / preference version</span><strong>{current.version}</strong></div></div>
    <p className="privacy-detail-note">{current.note}</p>
    <div className="privacy-guardrail"><Lock size={14}/><span>Consent is purpose-specific and does not replace another lawful basis or statutory obligation.</span></div>
    <div className="privacy-detail-actions"><button onClick={()=>previewAction("Open consent evidence") }><Eye size={13}/> Evidence preview</button><button onClick={()=>previewAction("Change consent status")}><Lock size={13}/> Restricted action</button></div>
    <small className="privacy-disabled-note">No live preference, notice or consent status can be changed here.</small>
   </aside>
  </div>}
  {tab==="rights"&&<section className="privacy-rights-panel"><div className="privacy-section-head"><div><span className="eyebrow">DATA SUBJECT RIGHTS · SAMPLE QUEUE</span><h2>Customer rights request register</h2></div><span>{rightsSamples.length} illustrative requests</span></div>
   <div className="privacy-rights-intro"><ShieldCheck size={16}/><p>Rights requests require identity-safe intake, jurisdiction-aware deadlines, a documented assessment and a secure response. Erasure requests must be reviewed against legal retention and dispute obligations.</p></div>
   <div className="privacy-rights-list">{rightsSamples.map(item=><article key={item.id}><span className="privacy-rights-icon"><UserRound size={15}/></span><div><strong>{item.request} · {item.id}</strong><small>{item.subject} · Received {item.received} · Illustrative due date {item.due}</small><p>{item.detail}</p></div><b className={"privacy-rights-state "+(item.status.startsWith("Completed")?"done":item.status.startsWith("In review")?"review":"pending")}>{item.status}</b></article>)}</div>
   <div className="privacy-governance-note"><AlertCircle size={15}/><p><strong>Deadlines are not universal.</strong> Configure and validate response timelines against the applicable country's law and the request type. Do not rely on these sample dates.</p></div>
   <button className="privacy-action-preview" onClick={()=>previewAction("Open rights request workflow")}>Open rights workflow <ArrowRight size={14}/></button>
  </section>}
  {tab==="governance"&&<section className="privacy-governance-panel"><div className="privacy-section-head"><div><span className="eyebrow">DATA PROTECTION CONTROL BASELINE</span><h2>Operational privacy safeguards</h2></div><span>{privacyPrinciples.length} control principles</span></div>
   <p className="privacy-governance-intro">These are design requirements, not a claim of legal compliance. Each market requires review by qualified privacy and legal professionals before the platform processes real customer information.</p>
   <div className="privacy-principles">{privacyPrinciples.map((item,index)=><article key={item.title}><span>{index+1}</span><div><strong>{item.title}</strong><p>{item.detail}</p></div><b>Design control</b></article>)}</div>
   <div className="privacy-governance-note"><AlertCircle size={15}/><p><strong>Cross-border processing needs separate review.</strong> Assess transfer mechanisms, local storage rules, processor contracts, access locations and customer notices for each supported market.</p></div>
   <button className="privacy-action-preview" onClick={()=>previewAction("Review privacy governance readiness")}>Review governance readiness <ArrowRight size={14}/></button>
  </section>}
  <div className="privacy-footer"><span><ShieldCheck size={14}/> Purpose-limited processing · customer choice · rights handling · audit evidence</span><button onClick={()=>previewAction("Run privacy readiness review")}>Review privacy readiness</button></div>
 </section>;
}

type IntegrationSample={
 id:string;
 name:string;
 category:"Open banking"|"Payment services"|"Identity assurance"|"Document infrastructure"|"Customer communications"|"Reference data";
 purpose:string;
 markets:string;
 status:"Planned"|"Sandbox concept"|"Review required";
 capabilities:string[];
 safeguards:string[];
 note:string;
};
const integrationSamples:IntegrationSample[]=[
 {id:"INT-DEMO-01",name:"Account information provider",category:"Open banking",purpose:"Potentially retrieve customer-authorised account information for a defined application purpose.",markets:"Market-specific · not configured",status:"Planned",capabilities:["Account ownership confirmation concept","Customer-authorised account data","Consent expiry and revocation"],safeguards:["Licensed provider and jurisdiction review","Explicit, purpose-bound customer permission","Token vault and scoped access","Data minimisation and retention limits"],note:"No bank account is linked and no account information is retrieved. Provider selection and legal coverage remain unverified."},
 {id:"INT-DEMO-02",name:"Payment initiation provider",category:"Payment services",purpose:"Potential future payment initiation or payout orchestration through an approved regulated provider.",markets:"Market-specific · not configured",status:"Planned",capabilities:["Payment initiation concept","Beneficiary validation controls","Payment status and reference events"],safeguards:["Regulatory permissions and provider due diligence","Strong customer authentication where required","Idempotency and duplicate prevention","Ledger reconciliation and exception handling"],note:"No payment is initiated, no beneficiary details are stored and no funding or collection action is available."},
 {id:"INT-DEMO-03",name:"Identity assurance service",category:"Identity assurance",purpose:"Potential identity evidence checks through a vetted and authorised service.",markets:"Market-specific · not configured",status:"Review required",capabilities:["Document authenticity check concept","Identity consistency checks","Human review escalation"],safeguards:["Lawful basis and transparent notice","Proportionate checks and accessible alternatives","False-positive review and appeal","No automated lending decision"],note:"No identity document is submitted or verified. The provider and any permitted data sources require a separate legal and security assessment."},
 {id:"INT-DEMO-04",name:"Secure document storage",category:"Document infrastructure",purpose:"Potential encrypted evidence storage with controlled access and lifecycle management.",markets:"Hosting region to be approved",status:"Planned",capabilities:["Encrypted object storage concept","Malware scanning pipeline","Time-limited access and retention"],safeguards:["Encryption in transit and at rest","Malware scanning and content validation","Role-based access and audit logs","Retention, legal hold and deletion"],note:"File upload and preview remain disabled. This entry is not a storage endpoint or a file-handling service."},
 {id:"INT-DEMO-05",name:"Email and messaging provider",category:"Customer communications",purpose:"Potential delivery of approved transactional notifications and customer support messages.",markets:"Sender identity to be approved",status:"Sandbox concept",capabilities:["Email delivery concept","SMS delivery concept","Delivery and bounce event handling"],safeguards:["Verified sender identity and domain controls","Consent, preferences and opt-out enforcement","Rate limits and idempotent retries","Secure template and content review"],note:"No email or SMS is sent. Templates, sender identities and provider credentials are not configured."},
 {id:"INT-DEMO-06",name:"Currency and market reference data",category:"Reference data",purpose:"Potential authoritative currency, market and institution reference updates.",markets:"Global coverage to be validated",status:"Planned",capabilities:["Currency reference updates","Institution directory refresh","Market metadata versioning"],safeguards:["Authoritative sources and update provenance","Effective dates and version history","Manual exception review","Source outage and stale-data alerts"],note:"No exchange rates, live currency conversions or institution availability are provided by this sample registry."}
];
const integrationReadiness=[
 {title:"Provider due diligence",detail:"Confirm legal entity, licensing, ownership, subcontractors, service scope, financial resilience and exit arrangements."},
 {title:"Data protection assessment",detail:"Map data flows, lawful basis, processing roles, cross-border transfers, retention and customer disclosures."},
 {title:"Credential and secret handling",detail:"Use a dedicated secrets manager, rotation, least privilege and environment separation. Never paste secrets into the preview."},
 {title:"API and webhook security",detail:"Require TLS, signed webhook verification, replay protection, schema validation, idempotency and bounded retries."},
 {title:"Operational resilience",detail:"Define timeouts, circuit breakers, provider health monitoring, incident escalation and a safe manual fallback."},
 {title:"Reconciliation and audit",detail:"Correlate every external event to an internal reference and retain an immutable, access-controlled audit trail."}
];
const integrationEvents=[
 {id:"EVT-DEMO-01",provider:"Account information provider",event:"Consent callback schema reviewed",state:"Documentation only",time:"29 Nov 2026 · 09:20"},
 {id:"EVT-DEMO-02",provider:"Secure document storage",event:"Malware scanning requirement added",state:"Control requirement",time:"28 Nov 2026 · 16:05"},
 {id:"EVT-DEMO-03",provider:"Payment initiation provider",event:"Dual-control release requirement noted",state:"Governance review",time:"28 Nov 2026 · 12:40"},
 {id:"EVT-DEMO-04",provider:"Email and messaging provider",event:"Sender identity validation listed",state:"Not configured",time:"27 Nov 2026 · 10:15"}
];
function IntegrationRegistryWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [tab,setTab]=useState<"providers"|"readiness"|"events">("providers");
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState("All categories");
 const [selectedId,setSelectedId]=useState("INT-DEMO-01");
 const current=integrationSamples.find(item=>item.id===selectedId)||integrationSamples[0];
 const filtered=integrationSamples.filter(item=>(category==="All categories"||item.category===category)&&[item.id,item.name,item.category,item.purpose,item.status].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={providers:integrationSamples.length,planned:integrationSamples.filter(item=>item.status==="Planned").length,sandbox:integrationSamples.filter(item=>item.status==="Sandbox concept").length,review:integrationSamples.filter(item=>item.status==="Review required").length};
 const statusClass=(value:string)=>value==="Sandbox concept"?"sandbox":value==="Review required"?"review":"planned";
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No provider connection, credential, webhook, payment or customer data was changed.");
 return <section className="operations-page integrations-page">
  <div className="page-heading staff-heading"><div><div className="eyebrow">PLATFORM ARCHITECTURE / EXTERNAL SERVICE GOVERNANCE</div><h1>Every connection.<br className="mobile-break"/> Accounted for.</h1><p>Catalogue potential service providers, understand their role and track the controls required before any external connection is approved.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="integration-preview-notice"><span><Lock size={17}/></span><div><strong>Integration registry preview — no live providers connected</strong><p>All entries are illustrative. There are no API calls, credentials, account links, webhooks, messages, identity checks or payment services active.</p></div><b>NO CONNECTIONS</b></div>
  <div className="integration-hero"><div><span className="eyebrow">SERVICE PROVIDER CONTROL PLANE</span><h2>Build the integration map before connecting services.</h2><p>Keep provider purpose, market scope, security prerequisites and operational ownership visible. External services must never become an ungoverned route into customer or financial data.</p><div className="integration-hero-tags"><span><Globe2 size={13}/> Market-aware</span><span><ShieldCheck size={13}/> Security reviewed</span><span><Activity size={13}/> Observable events</span></div></div><div className="integration-hero-art"><div><Globe2 size={38}/><i><Lock size={12}/></i></div><small>CONTROLLED CONNECTIVITY</small></div></div>
  <div className="integration-metrics"><article><span className="integration-metric-icon blue"><Globe2 size={17}/></span><small>Provider concepts</small><strong>{counts.providers}</strong><em>Sample inventory</em></article><article><span className="integration-metric-icon slate"><Clock3 size={17}/></span><small>Not configured</small><strong>{counts.planned}</strong><em>No endpoint or secret</em></article><article><span className="integration-metric-icon violet"><ClipboardCheck size={17}/></span><small>Sandbox concepts</small><strong>{counts.sandbox}</strong><em>Not actually connected</em></article><article><span className="integration-metric-icon amber"><AlertCircle size={17}/></span><small>Review required</small><strong>{counts.review}</strong><em>Human governance gate</em></article></div>
  <div className="integration-tabs" role="tablist" aria-label="Integration registry sections"><button className={tab==="providers"?"active":""} onClick={()=>setTab("providers")}><Globe2 size={14}/> Provider catalogue</button><button className={tab==="readiness"?"active":""} onClick={()=>setTab("readiness")}><ShieldCheck size={14}/> Readiness controls</button><button className={tab==="events"?"active":""} onClick={()=>setTab("events")}><Activity size={14}/> Event register</button></div>
  {tab==="providers"&&<div className="integration-work-grid"><section className="integration-register"><div className="integration-section-head"><div><span className="eyebrow">EXTERNAL SERVICE INVENTORY</span><h2>Provider catalogue</h2></div><span>{filtered.length} of {integrationSamples.length} entries</span></div>
   <div className="integration-filters"><div className="integration-search"><Search size={14}/><input aria-label="Search integration providers" placeholder="Search provider, purpose or category" value={query} onChange={event=>setQuery(event.target.value)}/></div><select aria-label="Filter integration category" value={category} onChange={event=>setCategory(event.target.value)}><option>All categories</option>{Array.from(new Set(integrationSamples.map(item=>item.category))).map(item=><option key={item}>{item}</option>)}</select></div>
   <div className="integration-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"integration-row selected":"integration-row"} onClick={()=>setSelectedId(item.id)}><span className="integration-provider-icon"><Globe2 size={15}/></span><span className="integration-row-copy"><strong>{item.name}</strong><small>{item.id} · {item.category}</small><em>{item.markets}</em></span><b className={"integration-status "+statusClass(item.status)}>{item.status}</b><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="integration-empty"><Search size={18}/><strong>No matching provider concepts</strong><span>Adjust the search or category filter.</span></div>}</div>
   <div className="integration-register-foot"><span><Lock size={13}/> No live provider endpoints</span><span>Reference-only inventory</span></div>
  </section><aside className="integration-detail"><div className="integration-section-head"><div><span className="eyebrow">SELECTED PROVIDER CONCEPT</span><h2>{current.id}</h2></div><b className={"integration-status "+statusClass(current.status)}>{current.status}</b></div><div className="integration-detail-title"><span><Globe2 size={19}/></span><div><h3>{current.name}</h3><small>{current.category} · {current.markets}</small></div></div><p className="integration-purpose">{current.purpose}</p><h4>Illustrative capabilities</h4><ul className="integration-capability-list">{current.capabilities.map(item=><li key={item}><CheckCircle2 size={13}/>{item}</li>)}</ul><h4>Required safeguards</h4><ul className="integration-safeguard-list">{current.safeguards.map(item=><li key={item}><ShieldCheck size={13}/>{item}</li>)}</ul><div className="integration-detail-note"><AlertCircle size={14}/><span>{current.note}</span></div><button className="integration-action-preview" onClick={()=>previewAction("Open provider configuration")}>Provider configuration <Lock size={13}/></button><small className="integration-disabled-note">No endpoint, credential or connection test is available in this interface.</small></aside></div>}
  {tab==="readiness"&&<section className="integration-readiness-panel"><div className="integration-section-head"><div><span className="eyebrow">PRE-CONNECTION GOVERNANCE</span><h2>Integration readiness checklist</h2></div><span>{integrationReadiness.length} control areas</span></div><p className="integration-intro">A provider should not be enabled until each control is evidenced, reviewed and approved by the appropriate owner. This checklist is a design baseline, not a certification.</p><div className="integration-readiness-grid">{integrationReadiness.map((item,index)=><article key={item.title}><span>{index+1}</span><div><strong>{item.title}</strong><p>{item.detail}</p></div><b>Required gate</b></article>)}</div><div className="integration-governance-note"><Lock size={15}/><p><strong>Secrets are never entered here.</strong> Production credentials belong in a dedicated secrets manager with audited access and rotation. The platform settings screen is an inventory preview only.</p></div><button className="integration-action-preview" onClick={()=>previewAction("Start integration assurance review")}>Review integration assurance <ArrowRight size={14}/></button></section>}
  {tab==="events"&&<section className="integration-events-panel"><div className="integration-section-head"><div><span className="eyebrow">SAMPLE PROVIDER ACTIVITY</span><h2>Integration event register</h2></div><span>{integrationEvents.length} synthetic events</span></div><div className="integration-events-list">{integrationEvents.map(item=><article key={item.id}><span className="integration-event-icon"><Activity size={15}/></span><div><strong>{item.event}</strong><small>{item.id} · {item.provider} · {item.time}</small></div><b>{item.state}</b></article>)}</div><div className="integration-governance-note"><AlertCircle size={15}/><p><strong>Events are illustrative.</strong> No webhook has been received, verified, retried or delivered. A production event pipeline must authenticate senders and defend against replay and duplicate delivery.</p></div><button className="integration-action-preview" onClick={()=>previewAction("Open integration event history")}>Open event history <ArrowRight size={14}/></button></section>}
  <div className="integration-footer"><span><ShieldCheck size={14}/> No live connections · no secrets · no customer or payment data</span><button onClick={()=>previewAction("Review provider governance")}>Review provider governance</button></div>
 </section>;
}


type ServiceQueueSample={
 id:string;area:string;reference:string;priority:"Urgent · sample"|"High · sample"|"Standard · sample";
 state:"Within target · sample"|"Due soon · sample"|"Overdue · sample"|"Paused · sample";
 received:string;age:string;target:string;owner:string;summary:string;next:string;
};
const serviceQueueSamples:ServiceQueueSample[]=[
 {id:"SLA-DEMO-4108",area:"Application completeness",reference:"APP-DEMO-1048",priority:"High · sample",state:"Due soon · sample",received:"30 Nov 2026 · 08:10",age:"3h 12m",target:"4 business hours · illustrative",owner:"Initial review queue",summary:"A fictional application is waiting for its completeness checkpoint. No real customer submission or service timer is connected.",next:"Confirm the approved evidence checklist and record the review outcome in the authorised case system."},
 {id:"SLA-DEMO-4107",area:"Customer information request",reference:"APP-DEMO-1042",priority:"Standard · sample",state:"Within target · sample",received:"30 Nov 2026 · 07:30",age:"2h 45m",target:"1 business day · illustrative",owner:"Operations team · demo",summary:"An illustrative follow-up requirement is shown as awaiting a response. No message has been sent.",next:"Check whether the information request is clear, necessary and accessible before using an approved communication channel."},
 {id:"SLA-DEMO-4106",area:"Document review",reference:"APP-DEMO-1037",priority:"Urgent · sample",state:"Overdue · sample",received:"27 Nov 2026 · 12:20",age:"2 business days",target:"1 business day · illustrative",owner:"Verification queue · demo",summary:"A synthetic review item is beyond its demonstration target. The label is not a real service breach.",next:"Escalate through the approved human queue owner and document the reason for any delay."},
 {id:"SLA-DEMO-4105",area:"Customer complaint acknowledgement",reference:"CMP-DEMO-2201",priority:"High · sample",state:"Within target · sample",received:"30 Nov 2026 · 06:55",age:"3h 20m",target:"1 business day · illustrative",owner:"Customer care · demo",summary:"A fictional complaint acknowledgement task is included to demonstrate separate complaint service monitoring.",next:"Use the market-approved complaint process and communicate the acknowledgement through an authorised channel."},
 {id:"SLA-DEMO-4104",area:"Disbursement control review",reference:"FND-DEMO-0081",priority:"Standard · sample",state:"Paused · sample",received:"28 Nov 2026 · 10:00",age:"Paused · sample",target:"No active clock · illustrative",owner:"Dual-control review desk",summary:"A synthetic funding-control item is paused pending a governance checkpoint. It is not a payment instruction.",next:"Resume only after authorised control owners confirm the required evidence and separation of duties."},
 {id:"SLA-DEMO-4103",area:"Privacy rights request",reference:"DSR-DEMO-301",priority:"High · sample",state:"Due soon · sample",received:"26 Nov 2026 · 09:00",age:"3 business days",target:"Market-specific · illustrative",owner:"Privacy operations · demo",summary:"A fictional data-rights request illustrates the need for jurisdiction-specific deadlines and identity-safe handling.",next:"Validate the applicable legal deadline and any permitted extension with the privacy lead before updating the request."}
];
const servicePolicySamples=[
 {name:"First response",target:"Market-configured",owner:"Customer operations",note:"Acknowledge requests through approved channels and distinguish urgent safeguarding issues."},
 {name:"Application completeness",target:"Product / market policy",owner:"Application operations",note:"Start the service clock only when the configured intake event is valid and recorded."},
 {name:"Document review",target:"Risk-based queue target",owner:"Evidence review",note:"Prioritise fairly using documented operational criteria, not protected traits or opaque scores."},
 {name:"Complaint handling",target:"Legal deadline + internal target",owner:"Complaints lead",note:"Keep acknowledgement, investigation, resolution and appeal clocks separately visible."},
 {name:"Privacy rights",target:"Applicable law",owner:"Privacy lead",note:"Jurisdiction and request type determine the legal response period and permitted extensions."},
 {name:"Funding controls",target:"Control-gate dependent",owner:"Finance operations",note:"Do not let a service target bypass dual approval, beneficiary verification or ledger controls."}
];
function ServiceLevelWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [query,setQuery]=useState("");
 const [filter,setFilter]=useState("All queue states");
 const [selectedId,setSelectedId]=useState("SLA-DEMO-4108");
 const [tab,setTab]=useState<"queue"|"policies"|"calendar">("queue");
 const current=serviceQueueSamples.find(item=>item.id===selectedId)||serviceQueueSamples[0];
 const filtered=serviceQueueSamples.filter(item=>(filter==="All queue states"||item.state===filter)&&[item.id,item.area,item.reference,item.owner,item.priority,item.state].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={total:serviceQueueSamples.length,overdue:serviceQueueSamples.filter(x=>x.state.startsWith("Overdue")).length,due:serviceQueueSamples.filter(x=>x.state.startsWith("Due soon")).length,within:serviceQueueSamples.filter(x=>x.state.startsWith("Within")).length};
 const stateClass=(v:string)=>v.startsWith("Overdue")?"overdue":v.startsWith("Due soon")?"due":v.startsWith("Within")?"within":"paused";
 const previewAction=(action:string)=>onNotice(action+" is a preview only. No live service clock, queue assignment, customer communication or escalation was changed.");
 return <section className="operations-page service-level-page">
  <div className="page-heading staff-heading"><div><div className="eyebrow">OPERATIONS CONTROL / SERVICE PERFORMANCE</div><h1>Keep every queue<br className="mobile-break"/> moving with clarity.</h1><p>Monitor illustrative response targets, queue ageing and escalation ownership without allowing speed targets to override customer rights or required controls.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="service-preview-notice"><span><ShieldCheck size={17}/></span><div><strong>Service-level preview — no live timers or service commitments</strong><p>All queue references, ages, targets and ownership labels are synthetic. Production targets must be approved by legal, compliance and operations for each market and service type.</p></div><b>DEMO ONLY</b></div>
  <div className="service-hero"><div><span className="eyebrow">SERVICE DELIVERY CONTROL TOWER</span><h2>Measure the work. Protect the customer.</h2><p>See where work is waiting, who owns the next step and when a human escalation may be appropriate. Service targets never replace fair treatment or mandatory review controls.</p><div className="service-hero-tags"><span><Clock3 size={13}/> Queue ageing</span><span><Users size={13}/> Clear ownership</span><span><ShieldCheck size={13}/> Governed escalation</span></div></div><div className="service-hero-art"><div><Activity size={36}/><i><CheckCircle2 size={13}/></i></div><small>OPERATIONS PULSE</small></div></div>
  <div className="service-metrics">
   <article><span className="service-metric-icon blue"><ClipboardCheck size={17}/></span><small>Sample queue items</small><strong>{counts.total}</strong><em>Fictional work register</em></article>
   <article><span className="service-metric-icon red"><AlertCircle size={17}/></span><small>Past sample target</small><strong>{counts.overdue}</strong><em>Human review example</em></article>
   <article><span className="service-metric-icon amber"><Clock3 size={17}/></span><small>Due soon examples</small><strong>{counts.due}</strong><em>Illustrative timing only</em></article>
   <article><span className="service-metric-icon green"><CheckCircle2 size={17}/></span><small>Within target examples</small><strong>{counts.within}</strong><em>No real SLA measured</em></article>
  </div>
  <div className="service-tabs" role="tablist" aria-label="Service level sections">
   <button className={tab==="queue"?"active":""} onClick={()=>setTab("queue")}><LayoutDashboard size={14}/> Queue monitor</button>
   <button className={tab==="policies"?"active":""} onClick={()=>setTab("policies")}><ClipboardCheck size={14}/> Target policies</button>
   <button className={tab==="calendar"?"active":""} onClick={()=>setTab("calendar")}><CalendarDays size={14}/> Calendar & escalation</button>
  </div>
  {tab==="queue"&&<div className="service-work-grid">
   <section className="service-queue"><div className="service-section-head"><div><span className="eyebrow">SYNTHETIC SERVICE QUEUE</span><h2>Ageing and response register</h2></div><span>{filtered.length} of {serviceQueueSamples.length} examples</span></div>
    <div className="service-filters"><div className="service-search"><Search size={14}/><input aria-label="Search service queue" placeholder="Search queue, reference or owner" value={query} onChange={e=>setQuery(e.target.value)}/></div><select aria-label="Filter queue state" value={filter} onChange={e=>setFilter(e.target.value)}><option>All queue states</option><option>Within target · sample</option><option>Due soon · sample</option><option>Overdue · sample</option><option>Paused · sample</option></select></div>
    <div className="service-queue-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"service-queue-row selected":"service-queue-row"} onClick={()=>setSelectedId(item.id)}><span className="service-queue-icon"><Clock3 size={15}/></span><span className="service-queue-copy"><strong>{item.area}</strong><small>{item.id} · {item.reference}</small><em>{item.owner} · {item.age}</em></span><b className={"service-state "+stateClass(item.state)}>{item.state}</b><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="service-empty"><Search size={18}/><strong>No matching queue examples</strong><span>Adjust your search or state filter.</span></div>}</div>
    <div className="service-queue-foot"><span><ShieldCheck size={13}/> Sample operational data</span><span>Targets are not customer promises</span></div>
   </section>
   <aside className="service-detail"><div className="service-section-head"><div><span className="eyebrow">SELECTED QUEUE ITEM</span><h2>{current.id}</h2></div><b className={"service-state "+stateClass(current.state)}>{current.state}</b></div>
    <div className="service-detail-title"><span><Clock3 size={18}/></span><div><h3>{current.area}</h3><small>{current.reference} · {current.priority}</small></div></div>
    <div className="service-detail-fields"><div><span>Received</span><strong>{current.received}</strong></div><div><span>Illustrative age</span><strong>{current.age}</strong></div><div><span>Target model</span><strong>{current.target}</strong></div><div><span>Queue owner</span><strong>{current.owner}</strong></div></div>
    <p className="service-detail-summary">{current.summary}</p>
    <div className="service-next-step"><strong><ArrowRight size={14}/> Suggested next operational check</strong><p>{current.next}</p></div>
    <div className="service-detail-actions"><button onClick={()=>previewAction("Assign queue owner")}><Users size={13}/> Assign owner</button><button onClick={()=>previewAction("Escalate queue item")}><Lock size={13}/> Escalation restricted</button></div>
    <small className="service-disabled-note">Assignment, clock changes, customer messages and escalations are disabled.</small>
   </aside>
  </div>}
  {tab==="policies"&&<section className="service-policies-panel"><div className="service-section-head"><div><span className="eyebrow">SERVICE TARGET FRAMEWORK</span><h2>Policy-owned service targets</h2></div><span>{servicePolicySamples.length} policy themes</span></div><p className="service-panel-intro">Targets must be configurable by jurisdiction, product, channel and request type. Pauses, exclusions, public holidays and customer-caused waits require explicit policy definitions and audit evidence.</p><div className="service-policy-list">{servicePolicySamples.map(item=><article key={item.name}><span><Clock3 size={16}/></span><div><strong>{item.name}</strong><small>{item.owner} · {item.target}</small><p>{item.note}</p></div><b>Policy review</b></article>)}</div><div className="service-policy-note"><ShieldCheck size={15}/><p><strong>Do not hard-code universal deadlines.</strong> Applicable laws and approved market policies take precedence over demonstration targets.</p></div><button className="service-action-preview" onClick={()=>previewAction("Edit service target policy")}>Edit policy configuration <ArrowRight size={14}/></button></section>}
  {tab==="calendar"&&<section className="service-calendar-panel"><div className="service-section-head"><div><span className="eyebrow">WORKING CALENDAR & ESCALATION GOVERNANCE</span><h2>Make timing rules transparent</h2></div><span>Configuration checklist</span></div><p className="service-panel-intro">A production service clock needs a maintained market calendar, clear time zone rules and accountable escalation ownership.</p><div className="service-calendar-grid"><article><CalendarDays size={19}/><strong>Market working days</strong><p>Configure local weekends, public holidays, market-specific closures and exceptional service days.</p></article><article><Clock3 size={19}/><strong>Time zones & cut-offs</strong><p>Store timestamps consistently, display local time clearly and document daily cut-off rules.</p></article><article><Users size={19}/><strong>Escalation ownership</strong><p>Define primary and backup queue owners, coverage windows, handovers and management escalation routes.</p></article><article><ShieldCheck size={19}/><strong>Customer fairness</strong><p>Explain delays, provide accessible support and never penalise customers for internal queue backlogs.</p></article></div><div className="service-policy-note"><AlertCircle size={15}/><p><strong>Service targets are not legal advice.</strong> Validate each target, pause rule and customer communication with qualified local teams.</p></div><button className="service-action-preview" onClick={()=>previewAction("Review market service calendar")}>Review calendar configuration <ArrowRight size={14}/></button></section>}
  <div className="service-footer"><span><ShieldCheck size={14}/> Queue visibility · fair service · local policy · accountable escalation</span><button onClick={()=>previewAction("Run service readiness review")}>Review service readiness</button></div>
 </section>;
}


type IncidentSample={id:string;title:string;category:"Service availability"|"Third-party provider"|"Operational process"|"Security governance";severity:"High · sample"|"Moderate · sample"|"Low · sample";state:"Monitoring · sample"|"Contained · sample"|"Resolved · sample";opened:string;owner:string;impact:string;summary:string;next:string};
const incidentSamples:IncidentSample[]=[
 {id:"INC-DEMO-5104",title:"Document review service latency",category:"Third-party provider",severity:"High · sample",state:"Monitoring · sample",opened:"30 Nov 2026 · 08:20",owner:"Platform operations · demo",impact:"Evidence review workflow · illustrative",summary:"A fictional provider latency scenario demonstrates how operations teams can record service impact without exposing customer documents or credentials.",next:"Confirm provider status through the approved status channel, identify affected service boundaries and communicate only verified impact."},
 {id:"INC-DEMO-5103",title:"Customer notification delay",category:"Service availability",severity:"Moderate · sample",state:"Contained · sample",opened:"29 Nov 2026 · 16:45",owner:"Customer communications · demo",impact:"Notification delivery · illustrative",summary:"A synthetic queue delay illustrates how to pause unsafe retries, preserve message idempotency and prevent duplicate customer communications.",next:"Reconcile provider delivery receipts and use the approved customer communication fallback only after review."},
 {id:"INC-DEMO-5102",title:"Manual review backlog",category:"Operational process",severity:"Moderate · sample",state:"Monitoring · sample",opened:"28 Nov 2026 · 11:10",owner:"Operations management · demo",impact:"Application review queue · illustrative",summary:"A fictional capacity incident shows why workload balancing and fair queue handling need documented ownership.",next:"Review capacity, handover coverage and customer impact; do not bypass required human or compliance checkpoints."},
 {id:"INC-DEMO-5101",title:"Credential rotation readiness gap",category:"Security governance",severity:"High · sample",state:"Contained · sample",opened:"27 Nov 2026 · 09:30",owner:"Security lead · demo",impact:"Deployment readiness · illustrative",summary:"A sample governance issue represents an incomplete rotation plan. No credential value, secret or live vulnerability is included.",next:"Validate vault ownership, rotation procedures, revocation paths and audit evidence before enabling production integrations."},
 {id:"INC-DEMO-5100",title:"Regional maintenance window",category:"Service availability",severity:"Low · sample",state:"Resolved · sample",opened:"24 Nov 2026 · 14:00",owner:"Infrastructure team · demo",impact:"Regional portal availability · illustrative",summary:"A completed demonstration incident models planned maintenance communication and post-event review.",next:"Record the approved maintenance notice, customer impact assessment and lessons learned in the operational record."}
];
const continuityControls=[
 {name:"Service inventory & criticality",detail:"Maintain an approved list of critical customer journeys, dependencies, owners and recovery priorities."},
 {name:"Provider resilience",detail:"Document provider contacts, status channels, contractual recovery commitments and safe fallback procedures."},
 {name:"Recovery objectives",detail:"Set market- and service-specific recovery time and recovery point objectives with accountable approval."},
 {name:"Data integrity & reconciliation",detail:"After restoration, reconcile event queues and ledger records before reopening customer-facing actions."},
 {name:"Customer communication",detail:"Prepare accessible, accurate service notices and complaint routes; communicate only confirmed information."},
 {name:"Exercises & lessons learned",detail:"Run tabletop exercises, record findings, assign owners and verify remediation before closure."}
];
function IncidentContinuityWorkspace({onBack,onNotice}:{onBack:()=>void;onNotice:(message:string)=>void}) {
 const [query,setQuery]=useState("");
 const [filter,setFilter]=useState("All incident states");
 const [selectedId,setSelectedId]=useState("INC-DEMO-5104");
 const [tab,setTab]=useState<"incidents"|"continuity"|"playbook">("incidents");
 const current=incidentSamples.find(x=>x.id===selectedId)||incidentSamples[0];
 const filtered=incidentSamples.filter(x=>(filter==="All incident states"||x.state===filter)&&[x.id,x.title,x.category,x.owner,x.severity,x.state].join(" ").toLowerCase().includes(query.toLowerCase()));
 const counts={open:incidentSamples.filter(x=>x.state!=="Resolved · sample").length,high:incidentSamples.filter(x=>x.severity==="High · sample").length,contained:incidentSamples.filter(x=>x.state==="Contained · sample").length,resolved:incidentSamples.filter(x=>x.state==="Resolved · sample").length};
 const stateClass=(v:string)=>v.startsWith("Monitoring")?"monitoring":v.startsWith("Contained")?"contained":"resolved";
 const previewAction=(a:string)=>onNotice(a+" is a preview only. No incident, service, provider, customer communication or recovery setting was changed.");
 return <section className="operations-page incident-workspace">
  <div className="page-heading staff-heading"><div><div className="eyebrow">PLATFORM RESILIENCE / OPERATIONAL GOVERNANCE</div><h1>Prepare for disruption.<br className="mobile-break"/> Recover with control.</h1><p>Track illustrative service incidents, coordinate accountable owners and keep continuity safeguards visible across critical lending journeys.</p></div><button className="workflow-back-button" onClick={onBack}><ArrowRight size={15}/> Back to case overview</button></div>
  <div className="incident-preview-notice"><span><ShieldCheck size={17}/></span><div><strong>Incident management preview — no live incidents or infrastructure telemetry</strong><p>All events, owners and impacts are synthetic. This interface is not connected to production monitoring, security alerting, providers or customer communications.</p></div><b>DEMO ONLY</b></div>
  <div className="incident-hero"><div><span className="eyebrow">BUSINESS CONTINUITY CONTROL ROOM</span><h2>Keep essential services safe, transparent and recoverable.</h2><p>Connect detection, response, recovery and learning through clear ownership and evidence. Never restore a customer-facing workflow before data integrity and safety checks are complete.</p><div className="incident-hero-tags"><span><Activity size={13}/> Incident visibility</span><span><Users size={13}/> Response ownership</span><span><ShieldCheck size={13}/> Recovery governance</span></div></div><div className="incident-hero-art"><div><ShieldCheck size={37}/><i><CheckCircle2 size={13}/></i></div><small>RESILIENCE CENTRE</small></div></div>
  <div className="incident-metrics">
   <article><span className="incident-metric-icon blue"><Activity size={17}/></span><small>Open sample incidents</small><strong>{counts.open}</strong><em>Illustrative register</em></article>
   <article><span className="incident-metric-icon red"><AlertCircle size={17}/></span><small>High severity examples</small><strong>{counts.high}</strong><em>Not live risk ratings</em></article>
   <article><span className="incident-metric-icon amber"><ShieldCheck size={17}/></span><small>Contained examples</small><strong>{counts.contained}</strong><em>Sample status only</em></article>
   <article><span className="incident-metric-icon green"><CheckCircle2 size={17}/></span><small>Resolved examples</small><strong>{counts.resolved}</strong><em>No real outage claimed</em></article>
  </div>
  <div className="incident-tabs" role="tablist" aria-label="Incident and continuity sections">
   <button className={tab==="incidents"?"active":""} onClick={()=>setTab("incidents")}><Activity size={14}/> Incident register</button>
   <button className={tab==="continuity"?"active":""} onClick={()=>setTab("continuity")}><ShieldCheck size={14}/> Continuity controls</button>
   <button className={tab==="playbook"?"active":""} onClick={()=>setTab("playbook")}><ClipboardCheck size={14}/> Response playbook</button>
  </div>
  {tab==="incidents"&&<div className="incident-work-grid">
   <section className="incident-register"><div className="incident-section-head"><div><span className="eyebrow">SYNTHETIC INCIDENT REGISTER</span><h2>Operational incident queue</h2></div><span>{filtered.length} of {incidentSamples.length} examples</span></div>
    <div className="incident-filters"><div className="incident-search"><Search size={14}/><input aria-label="Search incidents" placeholder="Search incident, category or owner" value={query} onChange={e=>setQuery(e.target.value)}/></div><select aria-label="Filter incident state" value={filter} onChange={e=>setFilter(e.target.value)}><option>All incident states</option><option>Monitoring · sample</option><option>Contained · sample</option><option>Resolved · sample</option></select></div>
    <div className="incident-list">{filtered.map(item=><button key={item.id} className={selectedId===item.id?"incident-row selected":"incident-row"} onClick={()=>setSelectedId(item.id)}><span className="incident-row-icon"><AlertCircle size={15}/></span><span className="incident-row-copy"><strong>{item.title}</strong><small>{item.id} · {item.category}</small><em>{item.owner} · {item.opened}</em></span><b className={"incident-state "+stateClass(item.state)}>{item.state}</b><ChevronRight size={15}/></button>)}{filtered.length===0&&<div className="incident-empty"><Search size={18}/><strong>No matching sample incidents</strong><span>Adjust the search or state filter.</span></div>}</div>
    <div className="incident-register-foot"><span><ShieldCheck size={13}/> Synthetic event data only</span><span>No live monitoring feed</span></div>
   </section>
   <aside className="incident-detail"><div className="incident-section-head"><div><span className="eyebrow">SELECTED SAMPLE INCIDENT</span><h2>{current.id}</h2></div><b className={"incident-state "+stateClass(current.state)}>{current.state}</b></div>
    <div className="incident-detail-title"><span><AlertCircle size={18}/></span><div><h3>{current.title}</h3><small>{current.category} · {current.severity}</small></div></div>
    <div className="incident-detail-fields"><div><span>Opened</span><strong>{current.opened}</strong></div><div><span>Response owner</span><strong>{current.owner}</strong></div><div><span>Illustrative impact</span><strong>{current.impact}</strong></div></div>
    <p className="incident-detail-summary">{current.summary}</p>
    <div className="incident-next-step"><strong><ArrowRight size={14}/> Next response checkpoint</strong><p>{current.next}</p></div>
    <div className="incident-detail-actions"><button onClick={()=>previewAction("Assign incident lead")}><Users size={13}/> Assign lead</button><button onClick={()=>previewAction("Declare recovery")}><Lock size={13}/> Recovery restricted</button></div>
    <small className="incident-disabled-note">No incident status, provider action, customer notice or recovery procedure can be executed here.</small>
   </aside>
  </div>}
  {tab==="continuity"&&<section className="incident-continuity-panel"><div className="incident-section-head"><div><span className="eyebrow">BUSINESS CONTINUITY BASELINE</span><h2>Resilience controls for critical journeys</h2></div><span>{continuityControls.length} control areas</span></div><p className="incident-panel-intro">A continuity plan must be tested, owned and aligned with the actual architecture, contracts and market obligations. This checklist is a planning reference, not a certification.</p><div className="incident-control-list">{continuityControls.map((item,index)=><article key={item.name}><span>{index+1}</span><div><strong>{item.name}</strong><p>{item.detail}</p></div><b>Readiness review</b></article>)}</div><div className="incident-governance-note"><ShieldCheck size={15}/><p><strong>Recovery requires evidence.</strong> Validate restored data, access permissions, event ordering and reconciliation before enabling sensitive operations.</p></div><button className="incident-action-preview" onClick={()=>previewAction("Review continuity controls")}>Review continuity readiness <ArrowRight size={14}/></button></section>}
  {tab==="playbook"&&<section className="incident-playbook-panel"><div className="incident-section-head"><div><span className="eyebrow">RESPONSE LIFECYCLE</span><h2>One accountable incident process</h2></div><span>Six response stages</span></div><div className="incident-playbook-list">{[{name:"Detect & validate",detail:"Confirm the signal through an approved monitoring or provider source. Record the time and confidence without exposing secrets."},{name:"Classify & assign",detail:"Use a documented impact and urgency framework. Appoint an incident lead and technical or operational owners."},{name:"Contain safely",detail:"Limit further impact while preserving evidence, customer rights, audit records and essential controls."},{name:"Communicate accurately",detail:"Share verified service impact, known workarounds and next update expectations through approved channels."},{name:"Recover & reconcile",detail:"Restore dependencies in a controlled order, validate integrity and reconcile outstanding events before reopening."},{name:"Review & improve",detail:"Document root cause, customer impact, control gaps, lessons learned and remediation owners."}].map((item,index)=><article key={item.name}><span>{index+1}</span><div><strong>{item.name}</strong><p>{item.detail}</p></div><b>{index===0?"Validate":index===5?"Learn":"Controlled step"}</b></article>)}</div><div className="incident-governance-note"><AlertCircle size={15}/><p><strong>Do not use this preview for emergency response.</strong> Follow the organisation's approved incident contacts, security procedures and provider escalation channels.</p></div><button className="incident-action-preview" onClick={()=>previewAction("Open incident response playbook")}>Open response playbook <ArrowRight size={14}/></button></section>}
  <div className="incident-footer"><span><ShieldCheck size={14}/> Detection · containment · recovery · reconciliation · learning</span><button onClick={()=>previewAction("Run continuity exercise")}>Review exercise readiness</button></div>
 </section>;
}

export default App;
