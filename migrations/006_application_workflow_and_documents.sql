CREATE TABLE IF NOT EXISTS application_workflow_definitions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  workflow_code VARCHAR(80) NOT NULL,
  version_number INT UNSIGNED NOT NULL,
  definition_json JSON NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 0,
  created_by VARCHAR(128) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE KEY uq_application_workflow_version (workflow_code, version_number),
  INDEX idx_application_workflow_active (workflow_code, active)
) ENGINE=InnoDB;

INSERT IGNORE INTO application_workflow_definitions
  (workflow_code, version_number, definition_json, active, created_by)
VALUES
  ('customer-loan-application', 1,
   JSON_OBJECT(
     'stages', JSON_ARRAY('draft', 'submitted', 'under_review', 'awaiting_documents', 'withdrawn', 'cancelled'),
     'transitions', JSON_ARRAY(
       JSON_OBJECT('from', 'draft', 'to', 'submitted'),
       JSON_OBJECT('from', 'draft', 'to', 'withdrawn'),
       JSON_OBJECT('from', 'submitted', 'to', 'under_review'),
       JSON_OBJECT('from', 'submitted', 'to', 'awaiting_documents'),
       JSON_OBJECT('from', 'submitted', 'to', 'withdrawn'),
       JSON_OBJECT('from', 'under_review', 'to', 'awaiting_documents'),
       JSON_OBJECT('from', 'awaiting_documents', 'to', 'under_review'),
       JSON_OBJECT('from', 'awaiting_documents', 'to', 'withdrawn')
     )
   ),
   1, 'system:migration');

CREATE TABLE IF NOT EXISTS application_workflow_instances (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  workflow_definition_id BIGINT UNSIGNED NOT NULL,
  current_stage VARCHAR(40) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_application_workflow_application FOREIGN KEY (application_id)
    REFERENCES customer_loan_applications(id) ON DELETE RESTRICT,
  CONSTRAINT fk_application_workflow_definition FOREIGN KEY (workflow_definition_id)
    REFERENCES application_workflow_definitions(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_application_workflow_instance (application_id),
  UNIQUE KEY uq_application_workflow_instance_owner (id, application_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_workflow_transitions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  workflow_instance_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor_type ENUM('customer','staff','system') NOT NULL,
  actor_id VARCHAR(128) NOT NULL,
  from_stage VARCHAR(40) NOT NULL,
  to_stage VARCHAR(40) NOT NULL,
  reason VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_application_transition_instance_owner FOREIGN KEY (workflow_instance_id, application_id)
    REFERENCES application_workflow_instances(id, application_id) ON DELETE RESTRICT,
  INDEX idx_application_transition_history (application_id, created_at, id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_document_requests (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  document_code VARCHAR(64) NOT NULL,
  title VARCHAR(160) NOT NULL,
  instructions VARCHAR(1000) NOT NULL,
  required TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('requested','uploaded','accepted','rejected','waived') NOT NULL DEFAULT 'requested',
  due_at TIMESTAMP(6) NULL,
  requested_by VARCHAR(128) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_application_document_owner FOREIGN KEY (application_id, customer_id)
    REFERENCES customer_loan_applications(id, customer_id) ON DELETE RESTRICT,
  UNIQUE KEY uq_application_document_code (application_id, document_code),
  INDEX idx_customer_document_requests (customer_id, status, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_document_request_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  document_request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor_type ENUM('customer','staff','system') NOT NULL,
  actor_id VARCHAR(128) NOT NULL,
  event_type VARCHAR(80) NOT NULL,
  reason VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_document_request_event FOREIGN KEY (document_request_id)
    REFERENCES application_document_requests(id) ON DELETE RESTRICT,
  INDEX idx_document_request_events (document_request_id, created_at, id)
) ENGINE=InnoDB;

-- Backfill workflow instances for applications created before this migration.
INSERT IGNORE INTO application_workflow_instances
  (id, application_id, workflow_definition_id, current_stage)
SELECT UUID(), a.id, d.id, a.status
  FROM customer_loan_applications a
  JOIN application_workflow_definitions d
    ON d.workflow_code = 'customer-loan-application' AND d.active = 1
  LEFT JOIN application_workflow_instances w ON w.application_id = a.id
 WHERE w.application_id IS NULL;
