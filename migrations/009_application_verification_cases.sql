ALTER TABLE application_document_submissions
  ADD UNIQUE KEY uq_application_document_submission_owner (id, application_id, customer_id);

CREATE TABLE IF NOT EXISTS application_verification_cases (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  verification_type ENUM('identity','document_authenticity','income','employment','bank_account') NOT NULL,
  status ENUM('open','provider_unavailable','requires_manual_review','manual_verified','manual_rejected','needs_more_information','closed') NOT NULL DEFAULT 'open',
  source ENUM('manual','provider') NOT NULL DEFAULT 'manual',
  document_submission_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  case_reason VARCHAR(2000) NOT NULL,
  created_by VARCHAR(128) NOT NULL,
  reviewed_by VARCHAR(128) NULL,
  reviewed_at TIMESTAMP(6) NULL,
  decision_reason VARCHAR(2000) NULL,
  closed_at TIMESTAMP(6) NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  UNIQUE KEY uq_verification_case_owner (id, application_id, customer_id),
  CONSTRAINT fk_verification_case_application_owner
    FOREIGN KEY (application_id, customer_id)
    REFERENCES customer_loan_applications(id, customer_id) ON DELETE RESTRICT,
  CONSTRAINT fk_verification_case_document_owner
    FOREIGN KEY (document_submission_id, application_id, customer_id)
    REFERENCES application_document_submissions(id, application_id, customer_id) ON DELETE RESTRICT,
  CONSTRAINT chk_verification_case_document
    CHECK (verification_type <> 'document_authenticity' OR document_submission_id IS NOT NULL),
  INDEX idx_verification_case_queue (status, verification_type, created_at),
  INDEX idx_verification_case_application (application_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_verification_provider_results (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  verification_case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  provider_code VARCHAR(80) NOT NULL,
  provider_environment ENUM('unconfigured','sandbox','production') NOT NULL,
  provider_reference VARCHAR(160) NULL,
  outcome ENUM('verified','not_verified','inconclusive','unavailable') NOT NULL,
  result_code VARCHAR(100) NOT NULL,
  result_summary VARCHAR(1000) NOT NULL,
  result_digest CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  received_at TIMESTAMP(6) NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_verification_provider_case
    FOREIGN KEY (verification_case_id) REFERENCES application_verification_cases(id) ON DELETE RESTRICT,
  CONSTRAINT chk_verification_result_digest
    CHECK (result_digest IS NULL OR result_digest REGEXP '^[a-fA-F0-9]{64}$'),
  UNIQUE KEY uq_verification_provider_reference (verification_case_id, provider_code, provider_reference),
  INDEX idx_verification_provider_case_history (verification_case_id, created_at, id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_verification_reviews (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  verification_case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  reviewer_id VARCHAR(128) NOT NULL,
  decision ENUM('verified','rejected','needs_more_information','escalated') NOT NULL,
  reason VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_verification_review_case
    FOREIGN KEY (verification_case_id) REFERENCES application_verification_cases(id) ON DELETE RESTRICT,
  INDEX idx_verification_review_history (verification_case_id, created_at, id),
  INDEX idx_verification_review_actor (reviewer_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_verification_case_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  verification_case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor_type ENUM('staff','provider','system') NOT NULL,
  actor_id VARCHAR(128) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  reason VARCHAR(2000) NOT NULL,
  metadata_json JSON NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_verification_case_event
    FOREIGN KEY (verification_case_id) REFERENCES application_verification_cases(id) ON DELETE RESTRICT,
  INDEX idx_verification_case_event_history (verification_case_id, created_at, id)
) ENGINE=InnoDB;
