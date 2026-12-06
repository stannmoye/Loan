CREATE TABLE IF NOT EXISTS kyc_verification_cases (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  status ENUM('pending','in_review','needs_customer','escalated','closed_unverified') NOT NULL DEFAULT 'pending',
  opened_by VARCHAR(128) NOT NULL,
  opened_reason VARCHAR(2000) NOT NULL,
  assigned_to VARCHAR(128) NULL,
  opened_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  active_application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin
    GENERATED ALWAYS AS (CASE WHEN status <> 'closed_unverified' THEN application_id ELSE NULL END) STORED,
  UNIQUE KEY uq_kyc_active_application (active_application_id),
  UNIQUE KEY uq_kyc_case_application_owner (id, application_id, customer_id),
  CONSTRAINT fk_kyc_case_application_owner FOREIGN KEY (application_id, customer_id)
    REFERENCES customer_loan_applications(id, customer_id) ON DELETE RESTRICT,
  INDEX idx_kyc_case_queue (status, opened_at, id),
  INDEX idx_kyc_case_customer (customer_id, opened_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kyc_verification_case_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor_type ENUM('staff','system') NOT NULL,
  actor_id VARCHAR(128) NOT NULL,
  event_type ENUM('case_opened','case_status_changed','case_assigned','provider_unavailable_recorded') NOT NULL,
  from_status ENUM('pending','in_review','needs_customer','escalated','closed_unverified') NULL,
  to_status ENUM('pending','in_review','needs_customer','escalated','closed_unverified') NULL,
  reason VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_kyc_case_event FOREIGN KEY (case_id) REFERENCES kyc_verification_cases(id) ON DELETE RESTRICT,
  INDEX idx_kyc_case_event_history (case_id, created_at, id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kyc_provider_attempts (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  provider_code VARCHAR(80) NOT NULL,
  environment ENUM('sandbox','production') NOT NULL,
  outcome ENUM('verified','not_verified','inconclusive','unavailable','error') NOT NULL,
  provider_reference_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  result_code VARCHAR(80) NULL,
  safe_summary VARCHAR(500) NOT NULL,
  attempted_by VARCHAR(128) NOT NULL,
  attempted_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_kyc_provider_attempt_case FOREIGN KEY (case_id) REFERENCES kyc_verification_cases(id) ON DELETE RESTRICT,
  CONSTRAINT chk_kyc_provider_attempt_environment CHECK (environment <> 'production' OR outcome = 'unavailable'),
  INDEX idx_kyc_provider_attempt_history (case_id, attempted_at, id)
) ENGINE=InnoDB;
