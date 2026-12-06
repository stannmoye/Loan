CREATE TABLE IF NOT EXISTS manual_underwriting_cases (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  status ENUM('pending','in_review','needs_information','escalated','closed_no_recommendation') NOT NULL DEFAULT 'pending',
  opened_by VARCHAR(128) NOT NULL,
  opened_reason VARCHAR(2000) NOT NULL,
  assigned_to VARCHAR(128) NULL,
  opened_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  active_application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin
    GENERATED ALWAYS AS (CASE WHEN status <> 'closed_no_recommendation' THEN application_id ELSE NULL END) STORED,
  UNIQUE KEY uq_underwriting_active_application (active_application_id),
  UNIQUE KEY uq_underwriting_case_application_owner (id, application_id, customer_id),
  CONSTRAINT fk_underwriting_case_application_owner FOREIGN KEY (application_id, customer_id)
    REFERENCES customer_loan_applications(id, customer_id) ON DELETE RESTRICT,
  INDEX idx_underwriting_case_queue (status, opened_at, id),
  INDEX idx_underwriting_case_customer (customer_id, opened_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS manual_underwriting_case_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor_id VARCHAR(128) NOT NULL,
  event_type ENUM('case_opened','case_status_changed','recommendation_recorded') NOT NULL,
  from_status ENUM('pending','in_review','needs_information','escalated','closed_no_recommendation') NULL,
  to_status ENUM('pending','in_review','needs_information','escalated','closed_no_recommendation') NULL,
  reason VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_underwriting_case_event FOREIGN KEY (case_id) REFERENCES manual_underwriting_cases(id) ON DELETE RESTRICT,
  INDEX idx_underwriting_case_event_history (case_id, created_at, id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS manual_underwriting_recommendations (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision_number INT UNSIGNED NOT NULL,
  reviewer_id VARCHAR(128) NOT NULL,
  recommendation ENUM('further_human_review','request_information','escalate','no_recommendation') NOT NULL,
  rationale VARCHAR(4000) NOT NULL,
  evidence_summary VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE KEY uq_underwriting_recommendation_revision (case_id, revision_number),
  CONSTRAINT fk_underwriting_recommendation_case_owner FOREIGN KEY (case_id, application_id, customer_id)
    REFERENCES manual_underwriting_cases(id, application_id, customer_id) ON DELETE RESTRICT,
  INDEX idx_underwriting_recommendation_application (application_id, created_at)
) ENGINE=InnoDB;
