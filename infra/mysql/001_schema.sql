SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS agents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_key VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  function_name VARCHAR(255) NULL,
  agent_type ENUM('mother','core','specialist','operational','other') NOT NULL DEFAULT 'other',
  business_status ENUM('active','paused','inactive') NOT NULL DEFAULT 'active',
  external_ref VARCHAR(190) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_runtime (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL UNIQUE,
  openclaw_id VARCHAR(120) NULL,
  provisioned BOOLEAN NOT NULL DEFAULT FALSE,
  default_agent BOOLEAN NOT NULL DEFAULT FALSE,
  workspace VARCHAR(500) NULL,
  agent_dir VARCHAR(500) NULL,
  configured_model VARCHAR(255) NULL,
  effective_model VARCHAR(255) NULL,
  heartbeat_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  runtime_status ENUM('not_provisioned','online','offline','error','quarantined','blocked') NOT NULL DEFAULT 'not_provisioned',
  control_mode ENUM('normal','watch','restricted','approval','quarantine','blocked') NOT NULL DEFAULT 'normal',
  last_sync_at DATETIME(6) NULL,
  last_error TEXT NULL,
  metadata JSON NULL,
  CONSTRAINT fk_runtime_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  INDEX idx_runtime_openclaw_id (openclaw_id),
  INDEX idx_runtime_status (runtime_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS skills (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(150) NOT NULL UNIQUE,
  name VARCHAR(180) NOT NULL,
  description TEXT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_skills (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL,
  skill_id BIGINT UNSIGNED NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  source ENUM('global','agent','workspace','discovered') NOT NULL DEFAULT 'agent',
  last_seen_at DATETIME(6) NULL,
  CONSTRAINT fk_agent_skills_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  CONSTRAINT fk_agent_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE,
  UNIQUE KEY uk_agent_skill (agent_id, skill_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_memories (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL,
  memory_type ENUM('identity','soul','agents','memory','daily_memory','session','vector','knowledge','file','other') NOT NULL,
  backend VARCHAR(80) NULL,
  reference VARCHAR(500) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0,
  checksum CHAR(64) NULL,
  last_read_at DATETIME(6) NULL,
  last_write_at DATETIME(6) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSON NULL,
  CONSTRAINT fk_memories_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  UNIQUE KEY uk_agent_memory_ref (agent_id, reference(191)),
  INDEX idx_memory_type (memory_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_sessions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL,
  session_key VARCHAR(255) NOT NULL,
  channel VARCHAR(80) NULL,
  account_id VARCHAR(120) NULL,
  model VARCHAR(255) NULL,
  status ENUM('open','idle','closed','error') NOT NULL DEFAULT 'open',
  started_at DATETIME(6) NULL,
  last_activity_at DATETIME(6) NULL,
  ended_at DATETIME(6) NULL,
  metadata JSON NULL,
  CONSTRAINT fk_sessions_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  UNIQUE KEY uk_agent_session (agent_id, session_key),
  INDEX idx_session_activity (last_activity_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_bindings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL,
  channel VARCHAR(80) NOT NULL,
  account_id VARCHAR(120) NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_sync_at DATETIME(6) NULL,
  CONSTRAINT fk_bindings_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  UNIQUE KEY uk_agent_binding (agent_id, channel, account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_uuid CHAR(36) NOT NULL UNIQUE,
  agent_id BIGINT UNSIGNED NOT NULL,
  session_key VARCHAR(255) NULL,
  run_id VARCHAR(150) NULL,
  event_type VARCHAR(80) NOT NULL,
  status VARCHAR(30) NULL,
  risk_level ENUM('low','medium','high','critical') NOT NULL DEFAULT 'low',
  provider VARCHAR(100) NULL,
  model VARCHAR(255) NULL,
  tool VARCHAR(150) NULL,
  duration_ms INT UNSIGNED NULL,
  cost_usd DECIMAL(18,8) NOT NULL DEFAULT 0,
  fingerprint VARCHAR(128) NULL,
  metadata JSON NULL,
  prev_hash CHAR(64) NULL,
  event_hash CHAR(64) NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_events_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE RESTRICT,
  INDEX idx_events_agent_time (agent_id, occurred_at),
  INDEX idx_events_session (session_key),
  INDEX idx_events_type (event_type),
  INDEX idx_events_fingerprint (agent_id, session_key, fingerprint, occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_costs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL,
  event_id BIGINT UNSIGNED NULL,
  session_key VARCHAR(255) NULL,
  category ENUM('llm','embedding','web_search','web_fetch','image','video','audio','tts','skill_api','compaction','other') NOT NULL DEFAULT 'llm',
  provider VARCHAR(100) NULL,
  model VARCHAR(255) NULL,
  input_tokens BIGINT UNSIGNED NOT NULL DEFAULT 0,
  output_tokens BIGINT UNSIGNED NOT NULL DEFAULT 0,
  cache_read_tokens BIGINT UNSIGNED NOT NULL DEFAULT 0,
  cache_write_tokens BIGINT UNSIGNED NOT NULL DEFAULT 0,
  cost_usd DECIMAL(18,8) NOT NULL DEFAULT 0,
  cost_source ENUM('provider','openclaw','price_catalog','reported','estimated','unknown') NOT NULL DEFAULT 'unknown',
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_costs_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE RESTRICT,
  CONSTRAINT fk_costs_event FOREIGN KEY (event_id) REFERENCES agent_events(id) ON DELETE SET NULL,
  INDEX idx_cost_agent_time (agent_id, occurred_at),
  INDEX idx_cost_provider_model (provider, model)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_budgets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL,
  window_type ENUM('session','hour','day','month') NOT NULL,
  limit_usd DECIMAL(18,8) NOT NULL,
  warning_ratio DECIMAL(5,4) NOT NULL DEFAULT 0.7000,
  approval_ratio DECIMAL(5,4) NOT NULL DEFAULT 0.9500,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_budgets_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  UNIQUE KEY uk_agent_budget_window (agent_id, window_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_policies (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NULL,
  name VARCHAR(180) NOT NULL,
  description TEXT NULL,
  effect ENUM('allow','deny','approval') NOT NULL,
  action_pattern VARCHAR(120) NOT NULL DEFAULT '*',
  tool_pattern VARCHAR(150) NULL DEFAULT '*',
  min_risk ENUM('low','medium','high','critical') NOT NULL DEFAULT 'low',
  priority INT NOT NULL DEFAULT 100,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSON NULL,
  CONSTRAINT fk_policies_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  INDEX idx_policy_priority (priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS agent_credentials (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL,
  provider VARCHAR(120) NOT NULL,
  config_target VARCHAR(300) NULL,
  secret_ref_source VARCHAR(80) NOT NULL,
  secret_ref_id VARCHAR(190) NOT NULL,
  status ENUM('active','missing','invalid','disabled') NOT NULL DEFAULT 'active',
  last_audit_at DATETIME(6) NULL,
  metadata JSON NULL,
  CONSTRAINT fk_credentials_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  UNIQUE KEY uk_agent_secretref (agent_id, provider, secret_ref_source, secret_ref_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS approvals (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NOT NULL,
  session_key VARCHAR(255) NULL,
  run_id VARCHAR(150) NULL,
  action VARCHAR(120) NOT NULL,
  tool VARCHAR(150) NULL,
  risk_level ENUM('low','medium','high','critical') NOT NULL DEFAULT 'low',
  status ENUM('pending','approved','rejected','expired') NOT NULL DEFAULT 'pending',
  request_payload JSON NULL,
  decided_by VARCHAR(120) NULL,
  decision_note VARCHAR(1000) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  decided_at DATETIME(6) NULL,
  CONSTRAINT fk_approvals_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE RESTRICT,
  INDEX idx_approval_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS alerts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_id BIGINT UNSIGNED NULL,
  severity ENUM('info','warning','high','critical') NOT NULL,
  alert_type VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  details JSON NULL,
  status ENUM('open','acknowledged','resolved') NOT NULL DEFAULT 'open',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  resolved_at DATETIME(6) NULL,
  CONSTRAINT fk_alerts_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE SET NULL,
  INDEX idx_alert_status (status, severity, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS runtime_snapshots (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source VARCHAR(80) NOT NULL,
  payload JSON NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_snapshot_source_time (source, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Global baseline policies. More specific per-agent policies can override by priority.
INSERT IGNORE INTO agent_policies
  (id, agent_id, name, description, effect, action_pattern, tool_pattern, min_risk, priority)
VALUES
  (1, NULL, 'Critical actions require approval', 'Gate critical-risk actions by default.', 'approval', '*', '*', 'critical', 900),
  (2, NULL, 'High-risk exec requires approval', 'Shell execution marked high-risk must be approved.', 'approval', 'tool_call', 'exec', 'high', 800);

-- Example agent rows are intentionally not inserted. Register your own agents explicitly.
