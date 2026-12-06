CREATE TABLE IF NOT EXISTS application_form_definitions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  form_code VARCHAR(80) NOT NULL,
  version_number INT UNSIGNED NOT NULL,
  definition_json JSON NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 0,
  created_by VARCHAR(128) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE KEY uq_application_form_version (form_code, version_number),
  INDEX idx_application_form_active (form_code, active)
) ENGINE=InnoDB;

INSERT IGNORE INTO application_form_definitions
  (form_code, version_number, definition_json, active, created_by)
VALUES
  ('customer-loan-application', 1,
   JSON_OBJECT(
     'code', 'customer-loan-application',
     'version', 1,
     'title', 'Loan application details',
     'description', 'Provide the information requested for this application. Submission does not guarantee approval.',
     'fields', JSON_ARRAY(
       JSON_OBJECT('code', 'loan_purpose', 'label', 'What will the funds be used for?', 'type', 'select', 'required', TRUE,
         'options', JSON_ARRAY('Personal or household needs', 'Education', 'Medical expenses', 'Home improvement', 'Business')),
       JSON_OBJECT('code', 'employment_status', 'label', 'Current employment status', 'type', 'select', 'required', TRUE,
         'options', JSON_ARRAY('Employed', 'Self-employed', 'Student', 'Not currently employed', 'Retired')),
       JSON_OBJECT('code', 'additional_context', 'label', 'Additional information (optional)', 'type', 'textarea', 'required', FALSE, 'maxLength', 2000)
     )
   ), 1, 'system:migration');

ALTER TABLE customer_loan_applications
  ADD COLUMN application_form_definition_id BIGINT UNSIGNED NULL,
  ADD COLUMN application_form_snapshot JSON NULL,
  ADD UNIQUE KEY uq_application_form_owner_version (id, customer_id, application_form_definition_id),
  ADD CONSTRAINT fk_application_form_definition FOREIGN KEY (application_form_definition_id)
    REFERENCES application_form_definitions(id) ON DELETE RESTRICT;

UPDATE customer_loan_applications a
JOIN application_form_definitions f
  ON f.form_code = 'customer-loan-application' AND f.version_number = 1
SET a.application_form_definition_id = f.id,
    a.application_form_snapshot = f.definition_json
WHERE a.application_form_definition_id IS NULL;

CREATE TABLE IF NOT EXISTS application_form_responses (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  application_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  form_definition_id BIGINT UNSIGNED NOT NULL,
  response_version INT UNSIGNED NOT NULL,
  encrypted_response MEDIUMBLOB NOT NULL,
  encryption_version TINYINT UNSIGNED NOT NULL DEFAULT 1,
  submitted_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE KEY uq_application_form_response_version (application_id, response_version),
  CONSTRAINT fk_application_form_response_owner_version FOREIGN KEY (application_id, customer_id, form_definition_id)
    REFERENCES customer_loan_applications(id, customer_id, application_form_definition_id) ON DELETE RESTRICT,
  INDEX idx_application_form_response_customer (customer_id, application_id, submitted_at)
) ENGINE=InnoDB;
