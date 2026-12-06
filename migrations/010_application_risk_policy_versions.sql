CREATE TABLE IF NOT EXISTS application_risk_policy_versions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  policy_code VARCHAR(80) NOT NULL,
  version_number INT UNSIGNED NOT NULL,
  status ENUM('draft','published','superseded') NOT NULL DEFAULT 'draft',
  published_policy_code VARCHAR(80) GENERATED ALWAYS AS (CASE WHEN status = 'published' THEN policy_code ELSE NULL END) STORED,
  definition_json JSON NOT NULL,
  definition_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_by VARCHAR(128) NOT NULL,
  published_by VARCHAR(128) NULL,
  published_at TIMESTAMP(6) NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE KEY uq_application_risk_policy_version (policy_code, version_number),
  UNIQUE KEY uq_application_risk_policy_published (published_policy_code),
  CONSTRAINT chk_application_risk_policy_hash
    CHECK (definition_sha256 REGEXP '^[a-fA-F0-9]{64}$'),
  CONSTRAINT chk_application_risk_policy_maker_checker
    CHECK (status <> 'published' OR (published_by IS NOT NULL AND published_by <> created_by AND published_at IS NOT NULL)),
  INDEX idx_application_risk_policy_status (policy_code, status, version_number)
) ENGINE=InnoDB;
