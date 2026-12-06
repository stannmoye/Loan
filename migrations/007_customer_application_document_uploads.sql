ALTER TABLE customer_application_document_requests
  ADD UNIQUE KEY uq_document_request_application_owner (id, application_id, customer_id);

CREATE TABLE IF NOT EXISTS customer_application_document_uploads (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  document_request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  storage_key VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  content_type ENUM('application/pdf','image/jpeg','image/png') NOT NULL,
  size_bytes INT UNSIGNED NOT NULL,
  sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  storage_format VARCHAR(32) NOT NULL DEFAULT 'aes-256-gcm-v1',
  status ENUM('quarantined','accepted','rejected') NOT NULL DEFAULT 'quarantined',
  uploaded_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  reviewed_by VARCHAR(128) NULL,
  reviewed_at TIMESTAMP(6) NULL,
  review_reason VARCHAR(2000) NULL,
  CONSTRAINT uq_customer_document_storage_key UNIQUE (storage_key),
  CONSTRAINT fk_document_upload_request_owner FOREIGN KEY (document_request_id, application_id, customer_id)
    REFERENCES customer_application_document_requests(id, application_id, customer_id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_upload_application_owner FOREIGN KEY (application_id, customer_id)
    REFERENCES customer_loan_applications(id, customer_id) ON DELETE RESTRICT,
  CONSTRAINT chk_document_upload_size CHECK (size_bytes BETWEEN 1 AND 10485760),
  CONSTRAINT chk_document_upload_review CHECK (
    (reviewed_at IS NULL AND reviewed_by IS NULL) OR
    (reviewed_at IS NOT NULL AND reviewed_by IS NOT NULL)
  ),
  INDEX idx_document_upload_request (document_request_id, uploaded_at, id),
  INDEX idx_document_upload_application (application_id, document_request_id, uploaded_at),
  INDEX idx_document_upload_quarantine (status, uploaded_at)
) ENGINE=InnoDB;