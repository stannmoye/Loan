CREATE TABLE IF NOT EXISTS customer_application_document_requests (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  document_type VARCHAR(64) NOT NULL,
  title VARCHAR(120) NOT NULL,
  instructions TEXT NOT NULL,
  status ENUM('requested','submitted','accepted','rejected','waived') NOT NULL DEFAULT 'requested',
  requested_by VARCHAR(128) NOT NULL,
  requested_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  reviewed_by VARCHAR(128) NULL,
  reviewed_at TIMESTAMP(6) NULL,
  review_reason VARCHAR(2000) NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_application_document_request_owner
    FOREIGN KEY (application_id, customer_id)
    REFERENCES customer_loan_applications(id, customer_id) ON DELETE RESTRICT,
  CONSTRAINT chk_application_document_review
    CHECK ((reviewed_at IS NULL AND reviewed_by IS NULL) OR (reviewed_at IS NOT NULL AND reviewed_by IS NOT NULL)),
  INDEX idx_application_document_requests_customer (customer_id, application_id, status),
  INDEX idx_application_document_requests_application (application_id, created_at, id)
) ENGINE=InnoDB;
