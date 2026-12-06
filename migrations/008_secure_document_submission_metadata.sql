ALTER TABLE application_document_requests
  MODIFY COLUMN status ENUM('requested','uploaded_pending_scan','uploaded','accepted','rejected','waived')
    NOT NULL DEFAULT 'requested',
  ADD UNIQUE KEY uq_application_document_request_owner (id, application_id, customer_id);

CREATE TABLE IF NOT EXISTS application_document_submissions (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  document_request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision_number INT UNSIGNED NOT NULL,
  storage_key VARCHAR(512) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  mime_type ENUM('application/pdf','image/jpeg','image/png') NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  upload_status ENUM('pending_upload','uploaded','expired') NOT NULL DEFAULT 'pending_upload',
  scan_status ENUM('pending','clean','infected','unavailable') NOT NULL DEFAULT 'pending',
  review_status ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  upload_expires_at TIMESTAMP(6) NULL,
  uploaded_at TIMESTAMP(6) NULL,
  reviewed_by VARCHAR(128) NULL,
  reviewed_at TIMESTAMP(6) NULL,
  review_reason VARCHAR(2000) NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE KEY uq_application_document_revision (document_request_id, revision_number),
  UNIQUE KEY uq_application_document_storage_key (storage_key),
  CONSTRAINT chk_application_document_size CHECK (size_bytes BETWEEN 1 AND 10485760),
  CONSTRAINT chk_application_document_sha256 CHECK (sha256 IS NULL OR sha256 REGEXP '^[A-Fa-f0-9]{64}
    REFERENCES application_document_requests(id, application_id, customer_id) ON DELETE RESTRICT,
  INDEX idx_document_submission_customer (customer_id, application_id, document_request_id, revision_number),
  INDEX idx_document_submission_review (scan_status, review_status, uploaded_at),
  INDEX idx_document_submission_expiry (upload_status, upload_expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_document_submission_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  submission_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor_type ENUM('customer','staff','system') NOT NULL,
  actor_id VARCHAR(128) NOT NULL,
  event_type VARCHAR(80) NOT NULL,
  reason VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_document_submission_event FOREIGN KEY (submission_id)
    REFERENCES application_document_submissions(id) ON DELETE RESTRICT,
  INDEX idx_document_submission_event_history (submission_id, created_at, id)
) ENGINE=InnoDB;
),
  CONSTRAINT fk_document_submission_request_owner FOREIGN KEY (document_request_id, application_id, customer_id)
    REFERENCES application_document_requests(id, application_id, customer_id) ON DELETE RESTRICT,
  INDEX idx_document_submission_customer (customer_id, application_id, document_request_id, revision_number),
  INDEX idx_document_submission_review (scan_status, review_status, uploaded_at),
  INDEX idx_document_submission_expiry (upload_status, upload_expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_document_submission_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  submission_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor_type ENUM('customer','staff','system') NOT NULL,
  actor_id VARCHAR(128) NOT NULL,
  event_type VARCHAR(80) NOT NULL,
  reason VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_document_submission_event FOREIGN KEY (submission_id)
    REFERENCES application_document_submissions(id) ON DELETE RESTRICT,
  INDEX idx_document_submission_event_history (submission_id, created_at, id)
) ENGINE=InnoDB;
