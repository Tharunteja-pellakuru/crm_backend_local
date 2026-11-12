const db = require("../config/db");
const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");

// Helper to run query
const runQuery = (query, successMsg, errorMsg) => {
  return new Promise((resolve, reject) => {
    db.query(query, (err) => {
      if (err) {
        console.error(errorMsg, err);
        reject(err);
      } else {
        console.log(successMsg);
        resolve();
      }
    });
  });
};

// ==========================
// USERS TABLE
// ==========================
const createUsersTable = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_admins (
      admin_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(100) UNIQUE,
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role VARCHAR(50),
      status BOOLEAN DEFAULT TRUE,
      image TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL
    )`,
    "Users table ready",
    "Error creating users table:"
  );

  const defaultEmail = "ceo@eparivartan.com";
  const hashedPassword = await bcrypt.hash("Password@123", 10);

  const checkQuery = "SELECT COUNT(*) as count FROM crm_tbl_admins";

  return new Promise((resolve) => {
    db.query(checkQuery, async (err, result) => {
      if (err) {
        console.error("Error checking admins:", err);
        resolve();
        return;
      }

      if (result[0].count === 0) {
        db.query(
          `INSERT INTO crm_tbl_admins 
          (uuid, full_name, email, password, role, status, image)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            uuidv4(),
            "Anand",
            defaultEmail,
            hashedPassword,
            "Administrator",
            true,
            null,
          ],
          (err) => {
            if (err) {
              console.error("Error inserting default admin:", err);
            } else {
              console.log("Default admin created");
            }
            resolve();
          }
        );
      } else {
        console.log("Admins already exist");
        resolve();
      }
    });
  });
};

// ==========================
// ENQUIRIES TABLE
// ==========================
const createEnquiriesTable = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_enquiries (
      enquiry_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(100) UNIQUE NOT NULL,
      full_name VARCHAR(250),
      email VARCHAR(250),
      phone_number VARCHAR(20),
      website_url TEXT DEFAULT '',
      source VARCHAR(100) DEFAULT '',
      message TEXT,
      status ENUM('New', 'Hold', 'Dismissed', 'Converted') DEFAULT 'New',
      remarks TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL
    )`,
    "Enquiries Table Created",
    "Error Creating Enquiries Table:"
  );
};

// ==========================
// LEADS TABLE
// ==========================
const createLeadsTable = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_leads (
      lead_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) UNIQUE,
      full_name VARCHAR(100) NOT NULL,
      phone_number VARCHAR(20),
      email VARCHAR(250),
      lead_status VARCHAR(50),
      website_url TEXT,
      source VARCHAR(255) DEFAULT NULL,
      message TEXT,
      country_code VARCHAR(20),
      enquiry_id INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL,
      converted_by INT NULL
    )`,
    "Leads Table Created",
    "Error Creating Leads Table:"
  );
};

// ==========================
// AI MODELS TABLE
// ==========================
const createAiModelsTable = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_aiModels (
      aimodel_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) NOT NULL UNIQUE,
      name VARCHAR(150) NOT NULL,
      provider VARCHAR(100),
      model_id VARCHAR(150),
      api_key TEXT,
      is_default BOOLEAN DEFAULT FALSE,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      updated_by INT NULL
    )`,
    "AI Models Table Created",
    "Error Creating AI Models Table:"
  );

  return new Promise((resolve) => {
    db.query(
      "SELECT COUNT(*) as count FROM crm_tbl_aiModels",
      async (err, result) => {
        if (err) {
          console.error("Error checking AI models:", err);
          resolve();
          return;
        }

        if (result[0].count === 0) {
          db.query(
            `INSERT INTO crm_tbl_aiModels 
            (uuid, name, provider, model_id, api_key, is_default)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
              uuidv4(),
              "Llama 3 (Groq - Ultra Fast)",
              "groq",
              "llama-3.3-70b-versatile",
              "YOUR_API_KEY_HERE",
              true,
            ],
            (err) => {
              if (err) {
                console.error("Error seeding AI models:", err);
              } else {
                console.log("Default AI Model inserted");
              }
              resolve();
            }
          );
        } else {
          console.log("AI Models already exist");
          resolve();
        }
      }
    );
  });
};

// ==========================
// CLIENTS TABLE
// ==========================
const createClientsTable = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_clients (
      client_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) NOT NULL UNIQUE,
      organisation_name VARCHAR(255) NOT NULL,
      client_name VARCHAR(255),
      client_country VARCHAR(100),
      client_state VARCHAR(100) DEFAULT '',
      client_currency VARCHAR(10),
      client_status ENUM('Active', 'Inactive', 'Dismissed') DEFAULT 'Active',
      lead_id INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL,

      CONSTRAINT fk_client_lead
      FOREIGN KEY (lead_id)
      REFERENCES crm_tbl_leads(lead_id)
      ON DELETE SET NULL
      ON UPDATE CASCADE
    )`,
    "Clients Table Created",
    "Error Creating Clients Table:"
  );
};

// ==========================
// PROJECTS TABLE
// ==========================
const createProjectsTable = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_projects (
      project_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) NOT NULL UNIQUE,
      project_name VARCHAR(250) NOT NULL,
      project_description TEXT,
      project_category VARCHAR(50) DEFAULT '1',
      project_status VARCHAR(50) DEFAULT 'In Progress',
      project_priority VARCHAR(50) DEFAULT 'High',
      project_budget INT,
      onboarding_date DATE,
      deadline_date DATE,
      scope_document VARCHAR(500),
      client_id INT,
      lead_id INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL,

      CONSTRAINT fk_project_client
      FOREIGN KEY (client_id)
      REFERENCES crm_tbl_clients(client_id)
      ON DELETE CASCADE
      ON UPDATE CASCADE,

      CONSTRAINT fk_project_lead
      FOREIGN KEY (lead_id)
      REFERENCES crm_tbl_leads(lead_id)
      ON DELETE SET NULL
      ON UPDATE CASCADE
    )`,
    "Projects Table Created",
    "Error Creating Projects Table:"
  );
};

// ==========================
// FOLLOWUPS TABLE
// ==========================
const createFollowupsTable = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_followups (
      followup_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(100) UNIQUE,
      followup_title VARCHAR(100) NOT NULL,
      followup_description TEXT,
      followup_datetime DATETIME NOT NULL,
      followup_mode ENUM('Call','Email','Whatsapp','Meeting') NOT NULL,
      followup_status ENUM('Pending','Completed','Reschedule','Cancelled') DEFAULT 'Pending',
      followup_priority ENUM('High','Medium','Low') DEFAULT 'Medium',

      lead_id INT NULL,
      project_id INT NULL,

      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL,

      INDEX (lead_id),
      INDEX (project_id),

      FOREIGN KEY (lead_id)
      REFERENCES crm_tbl_leads(lead_id)
      ON DELETE CASCADE,

      FOREIGN KEY (project_id)
      REFERENCES crm_tbl_projects(project_id)
      ON DELETE SET NULL
    )`,
    "Followups Table Created",
    "Error Creating Followups Table:"
  );
};

// ==========================
// FOLLOWUP SUMMARY TABLE
// ==========================
const createFollowupSummaryTable = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_followUpSummary (
      followup_summary_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(250) UNIQUE NOT NULL,
      followup_id INT NOT NULL,
      conclusion_message TEXT NOT NULL,
      completed_at DATETIME NOT NULL,
      completed_by VARCHAR(100),

      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      created_by INT NULL,
      updated_by INT NULL,

      FOREIGN KEY (followup_id)
      REFERENCES crm_tbl_followups(followup_id)
      ON DELETE CASCADE
    )`,
    "Followup Summary Table Created",
    "Error Creating Followup Summary Table:"
  );
};

// ==========================
// BOT SETTINGS & FAQS TABLES
// ==========================
const createBotSettingsTables = async () => {
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_bot_faqs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      faq_id VARCHAR(100) UNIQUE,
      question TEXT NOT NULL,
      answer TEXT,
      is_action BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    "Bot FAQs Table Created",
    "Error Creating Bot FAQs Table:"
  );

  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_settings (
      setting_key VARCHAR(100) PRIMARY KEY,
      setting_value TEXT,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    "Settings Table Created",
    "Error Creating Settings Table:"
  );

  // Insert default setting if table is empty
  await runQuery(
    `INSERT IGNORE INTO crm_tbl_settings (setting_key, setting_value) 
     VALUES ('bot_enabled', 'true')`,
    "Default Settings Inserted",
    "Error Inserting Default Settings:"
  );
};

// ==========================
// AI REPORTING VIEWS
// ==========================
const createReportingViews = async () => {
  // ── vw_lead_summary ─────────────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_lead_summary AS
      SELECT
        COALESCE(l.source, 'Unknown')        AS source,
        l.lead_status,
        DATE_FORMAT(l.created_at, '%Y-%m')   AS created_month,
        COUNT(*)                             AS total_leads,
        SUM(CASE WHEN l.lead_status = 'Converted' THEN 1 ELSE 0 END) AS converted_leads,
        ROUND(
          SUM(CASE WHEN l.lead_status = 'Converted' THEN 1 ELSE 0 END)
          / NULLIF(COUNT(*), 0) * 100, 2
        )                                    AS conversion_rate
      FROM crm_tbl_leads l
      GROUP BY l.source, l.lead_status, DATE_FORMAT(l.created_at, '%Y-%m')`,
    "View vw_lead_summary created",
    "Error creating vw_lead_summary:"
  );

  // ── vw_employee_performance ──────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_employee_performance AS
      SELECT
        a.admin_id                            AS employee_id,
        a.role,
        COUNT(DISTINCT l.lead_id)             AS leads_created,
        COUNT(DISTINCT CASE WHEN l.lead_status = 'Converted' THEN l.lead_id END) AS leads_converted,
        ROUND(
          COUNT(DISTINCT CASE WHEN l.lead_status = 'Converted' THEN l.lead_id END)
          / NULLIF(COUNT(DISTINCT l.lead_id), 0) * 100, 2
        )                                    AS conversion_rate,
        COUNT(DISTINCT CASE WHEN f.followup_status = 'Completed' THEN f.followup_id END) AS followups_completed,
        COUNT(DISTINCT CASE WHEN p.project_status = 'Completed' THEN p.project_id END) AS projects_completed,
        ROUND(
          AVG(CASE WHEN p.project_status = 'Completed'
            THEN DATEDIFF(p.deadline_date, p.onboarding_date)
          END), 2
        )                                    AS avg_project_completion_days
      FROM crm_tbl_admins a
      LEFT JOIN crm_tbl_leads     l ON l.created_by  = a.admin_id
      LEFT JOIN crm_tbl_followups f ON f.created_by  = a.admin_id
      LEFT JOIN crm_tbl_projects  p ON p.created_by  = a.admin_id
      WHERE a.role IN ('BDM', 'Manager')
      GROUP BY a.admin_id, a.role`,
    "View vw_employee_performance created",
    "Error creating vw_employee_performance:"
  );

  // ── vw_employee_revenue ──────────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_employee_revenue AS
      SELECT
        a.admin_id                                  AS employee_id,
        a.role,
        COALESCE(SUM(p.project_budget), 0)          AS total_revenue_managed,
        COUNT(DISTINCT p.project_id)                AS project_count
      FROM crm_tbl_admins a
      LEFT JOIN crm_tbl_projects p ON p.created_by = a.admin_id
      WHERE a.role IN ('BDM', 'Manager')
      GROUP BY a.admin_id, a.role`,
    "View vw_employee_revenue created",
    "Error creating vw_employee_revenue:"
  );

  // ── vw_project_status ────────────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_project_status AS
      SELECT
        p.project_status,
        p.project_priority,
        COALESCE(SUM(p.project_budget), 0)          AS total_budget,
        COUNT(*)                                    AS project_count,
        ROUND(AVG(DATEDIFF(p.deadline_date, p.onboarding_date)), 2) AS avg_completion_duration_days,
        SUM(CASE
          WHEN p.project_status != 'Completed'
            AND p.deadline_date < CURDATE()
          THEN 1 ELSE 0
        END)                                        AS projects_overdue_count
      FROM crm_tbl_projects p
      GROUP BY p.project_status, p.project_priority`,
    "View vw_project_status created",
    "Error creating vw_project_status:"
  );

  // ── vw_revenue_monthly ───────────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_revenue_monthly AS
      SELECT
        DATE_FORMAT(p.onboarding_date, '%Y-%m')     AS onboarding_month,
        YEAR(p.onboarding_date)                     AS onboarding_year,
        COALESCE(SUM(p.project_budget), 0)          AS monthly_revenue
      FROM crm_tbl_projects p
      WHERE p.onboarding_date IS NOT NULL
      GROUP BY DATE_FORMAT(p.onboarding_date, '%Y-%m'), YEAR(p.onboarding_date)`,
    "View vw_revenue_monthly created",
    "Error creating vw_revenue_monthly:"
  );

  // ── vw_client_revenue ────────────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_client_revenue AS
      SELECT
        c.organisation_name,
        COALESCE(SUM(p.project_budget), 0)          AS total_client_revenue,
        COUNT(DISTINCT p.project_id)                AS project_count
      FROM crm_tbl_clients c
      LEFT JOIN crm_tbl_projects p ON p.client_id = c.client_id
      GROUP BY c.client_id, c.organisation_name`,
    "View vw_client_revenue created",
    "Error creating vw_client_revenue:"
  );

  // ── vw_revenue_growth ────────────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_revenue_growth AS
      SELECT
        curr.onboarding_month,
        curr.monthly_revenue,
        COALESCE(prev.monthly_revenue, 0)           AS previous_month_revenue,
        ROUND(
          (curr.monthly_revenue - COALESCE(prev.monthly_revenue, 0))
          / NULLIF(COALESCE(prev.monthly_revenue, 0), 0) * 100, 2
        )                                           AS growth_rate_pct
      FROM vw_revenue_monthly curr
      LEFT JOIN vw_revenue_monthly prev
        ON prev.onboarding_month = DATE_FORMAT(
             DATE_SUB(STR_TO_DATE(CONCAT(curr.onboarding_month, '-01'), '%Y-%m-%d'), INTERVAL 1 MONTH),
             '%Y-%m'
           )`,
    "View vw_revenue_growth created",
    "Error creating vw_revenue_growth:"
  );

  // ── vw_followup_performance ──────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_followup_performance AS
      SELECT
        a.admin_id                                  AS employee_id,
        COUNT(f.followup_id)                        AS followups_total,
        SUM(CASE WHEN f.followup_status = 'Completed'  THEN 1 ELSE 0 END) AS followups_completed,
        SUM(CASE WHEN f.followup_status = 'Pending'    THEN 1 ELSE 0 END) AS followups_pending,
        SUM(CASE
          WHEN f.followup_status = 'Pending'
            AND f.followup_datetime < NOW()
          THEN 1 ELSE 0
        END)                                        AS followups_overdue
      FROM crm_tbl_admins a
      LEFT JOIN crm_tbl_followups f ON f.created_by = a.admin_id
      WHERE a.role IN ('BDM', 'Manager')
      GROUP BY a.admin_id`,
    "View vw_followup_performance created",
    "Error creating vw_followup_performance:"
  );

  // ── vw_business_health ───────────────────────────────────────────────────────
  await runQuery(
    `CREATE OR REPLACE VIEW vw_business_health AS
      SELECT
        (SELECT COUNT(*) FROM crm_tbl_projects WHERE project_status NOT IN ('Completed', 'Cancelled'))
          AS active_projects_count,
        (SELECT COUNT(*) FROM crm_tbl_projects
          WHERE project_status != 'Completed' AND deadline_date < CURDATE())
          AS overdue_projects_count,
        (SELECT COALESCE(SUM(project_budget), 0) FROM crm_tbl_projects
          WHERE DATE_FORMAT(onboarding_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m'))
          AS total_monthly_revenue,
        (SELECT COUNT(*) FROM crm_tbl_leads
          WHERE DATE_FORMAT(created_at, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m'))
          AS total_leads_this_month,
        (SELECT ROUND(
            COUNT(CASE WHEN lead_status = 'Converted' THEN 1 END) / NULLIF(COUNT(*), 0) * 100, 2
          ) FROM crm_tbl_leads)
          AS overall_conversion_rate,
        (SELECT ROUND(
            COUNT(CASE WHEN followup_status = 'Completed' THEN 1 END) / NULLIF(COUNT(*), 0) * 100, 2
          ) FROM crm_tbl_followups)
          AS overall_followup_completion_rate`,
    "View vw_business_health created",
    "Error creating vw_business_health:"
  );
};

// ==========================
// AI REPORTING PERSISTENCE TABLES (Tasks 2.1 – 2.3)
// ==========================
const createAiReportingTables = async () => {

  // ── crm_tbl_ai_view_registry ─────────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_view_registry (
      view_name                VARCHAR(100) PRIMARY KEY,
      purpose                  VARCHAR(255) NOT NULL,
      expected_columns         JSON NOT NULL,
      view_version             VARCHAR(20)  NOT NULL DEFAULT '1.0',
      expected_row_granularity ENUM('Monthly','Employee','Client','Daily','Summary') NOT NULL,
      status                   ENUM('Active','Drifted','Error') NOT NULL DEFAULT 'Active',
      owner                    VARCHAR(100) NOT NULL DEFAULT 'Database Admin',
      last_verified            TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    "crm_tbl_ai_view_registry created",
    "Error creating crm_tbl_ai_view_registry:"
  );

  // ── crm_tbl_ai_report_templates ──────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_report_templates (
      template_id           INT AUTO_INCREMENT PRIMARY KEY,
      template_name         VARCHAR(150) UNIQUE NOT NULL,
      structure             JSON NOT NULL,
      prompt_template_file  VARCHAR(100) NOT NULL,
      prompt_version        VARCHAR(20)  NOT NULL DEFAULT '1.0',
      temperature           DECIMAL(3,2) NOT NULL DEFAULT 0.20,
      created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    "crm_tbl_ai_report_templates created",
    "Error creating crm_tbl_ai_report_templates:"
  );

  // ── crm_tbl_ai_business_rules ────────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_business_rules (
      rule_key              VARCHAR(100) PRIMARY KEY,
      rule_name             VARCHAR(255) NOT NULL,
      threshold_value       DECIMAL(10,2) NOT NULL,
      comparison_operator   VARCHAR(5)   NOT NULL,
      severity              ENUM('Low','Medium','High') NOT NULL DEFAULT 'Medium',
      action_label          VARCHAR(255) NOT NULL,
      explanation           TEXT NOT NULL
    )`,
    "crm_tbl_ai_business_rules created",
    "Error creating crm_tbl_ai_business_rules:"
  );

  // ── crm_tbl_ai_report_jobs ───────────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_report_jobs (
      job_id            VARCHAR(100) PRIMARY KEY,
      status            ENUM('Queued','Collecting','RunningAnalytics','GeneratingAI','BuildingReport','Completed','Failed')
                        NOT NULL DEFAULT 'Queued',
      progress_percent  INT          NOT NULL DEFAULT 0,
      started_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
      completed_at      TIMESTAMP    NULL,
      error_message     TEXT         NULL
    )`,
    "crm_tbl_ai_report_jobs created",
    "Error creating crm_tbl_ai_report_jobs:"
  );

  // ── crm_tbl_ai_reports ───────────────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_reports (
      report_id             INT AUTO_INCREMENT PRIMARY KEY,
      uuid                  VARCHAR(100) UNIQUE NOT NULL,
      report_ref            VARCHAR(50)  UNIQUE NOT NULL,
      report_name           VARCHAR(255) NOT NULL,
      report_type           VARCHAR(100) NOT NULL,
      report_status         ENUM('Completed','Failed') NOT NULL DEFAULT 'Completed',
      report_version        INT          NOT NULL DEFAULT 1,
      question              TEXT         NOT NULL,
      filters               JSON         NULL,
      report_json           LONGTEXT     NOT NULL,
      model_used            VARCHAR(100) NOT NULL,
      prompt_version        VARCHAR(20)  NOT NULL,
      system_prompt_hash    VARCHAR(64)  NOT NULL,
      query_hash            VARCHAR(64)  NOT NULL,
      generation_time_ms    INT          NOT NULL DEFAULT 0,
      created_by            INT          NULL,
      created_at            TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES crm_tbl_admins(admin_id) ON DELETE SET NULL
    )`,
    "crm_tbl_ai_reports created",
    "Error creating crm_tbl_ai_reports:"
  );

  // ── crm_tbl_ai_sessions ──────────────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_sessions (
      session_id              VARCHAR(100) PRIMARY KEY,
      admin_id                INT          NOT NULL,
      conversation_summary    TEXT         NULL,
      last_report_uuid        VARCHAR(100) NULL,
      created_at              TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
      updated_at              TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES crm_tbl_admins(admin_id) ON DELETE CASCADE
    )`,
    "crm_tbl_ai_sessions created",
    "Error creating crm_tbl_ai_sessions:"
  );

  // ── crm_tbl_ai_session_messages ──────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_session_messages (
      message_id    INT AUTO_INCREMENT PRIMARY KEY,
      session_id    VARCHAR(100) NOT NULL,
      role          ENUM('user','assistant') NOT NULL,
      content       TEXT         NOT NULL,
      report_id     VARCHAR(100) NULL,
      created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES crm_tbl_ai_sessions(session_id) ON DELETE CASCADE
    )`,
    "crm_tbl_ai_session_messages created",
    "Error creating crm_tbl_ai_session_messages:"
  );

  // ── crm_tbl_ai_audit_logs ────────────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_audit_logs (
      audit_id      INT AUTO_INCREMENT PRIMARY KEY,
      uuid          VARCHAR(100) UNIQUE NOT NULL,
      request_id    VARCHAR(100) NOT NULL,
      session_id    VARCHAR(100) NOT NULL,
      report_id     VARCHAR(100) NULL,
      job_id        VARCHAR(100) NULL,
      query_hash    VARCHAR(64)  NULL,
      question      TEXT         NOT NULL,
      views_used    JSON         NOT NULL,
      kpis_used     JSON         NOT NULL,
      tokens_input  INT          NOT NULL DEFAULT 0,
      tokens_output INT          NOT NULL DEFAULT 0,
      model         VARCHAR(100) NOT NULL,
      latency_ms    INT          NOT NULL DEFAULT 0,
      errors        TEXT         NULL,
      admin_id      INT          NULL,
      export_type   VARCHAR(20)  NOT NULL DEFAULT 'None',
      created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES crm_tbl_admins(admin_id) ON DELETE SET NULL
    )`,
    "crm_tbl_ai_audit_logs created",
    "Error creating crm_tbl_ai_audit_logs:"
  );

  // ── crm_tbl_ai_capabilities ──────────────────────────────────────────────────
  await runQuery(
    `CREATE TABLE IF NOT EXISTS crm_tbl_ai_capabilities (
      capability_key  VARCHAR(100) PRIMARY KEY,
      enabled         BOOLEAN   NOT NULL DEFAULT TRUE,
      updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    "crm_tbl_ai_capabilities created",
    "Error creating crm_tbl_ai_capabilities:"
  );

  // Seed default capabilities
  await runQuery(
    `INSERT IGNORE INTO crm_tbl_ai_capabilities (capability_key, enabled) VALUES
      ('executive_summary',      TRUE),
      ('monthly_sales',          TRUE),
      ('employee_performance',   TRUE),
      ('project_health',         TRUE),
      ('client_portfolio',       TRUE),
      ('risk_assessment',        TRUE),
      ('export_pdf',             TRUE),
      ('export_excel',           TRUE),
      ('export_csv',             TRUE),
      ('export_html',            TRUE),
      ('export_json',            TRUE),
      ('forecasting',            FALSE),
      ('scheduled_reports',      FALSE),
      ('email_reports',          FALSE)`,
    "Default AI capabilities seeded",
    "Error seeding AI capabilities:"
  );

  // Seed default business rules
  await runQuery(
    `INSERT IGNORE INTO crm_tbl_ai_business_rules
      (rule_key, rule_name, threshold_value, comparison_operator, severity, action_label, explanation)
    VALUES
      ('revenue_decline',         'Revenue Decline',           -5,  '<',  'High',   'Revenue Decline',         'Monthly revenue has dropped beyond the acceptable threshold of -5%.'),
      ('low_conversion_rate',     'Low Lead Conversion Rate',  10,  '<',  'High',   'Conversion Warning',      'Lead conversion rate is below the minimum expected threshold of 10%.'),
      ('followup_completion_low', 'Low Follow-up Completion',  75,  '<',  'Medium', 'Follow-up Alert',         'Follow-up task completion rate has fallen below 75%.'),
      ('overdue_projects_high',   'High Overdue Projects',     5,   '>',  'High',   'Delivery Risk',           'More than 5 projects are past their deadline without completion.'),
      ('revenue_growth_positive', 'Revenue Growth',            5,   '>=', 'Low',    'Positive Growth Signal',  'Monthly revenue has grown by 5% or more compared to the previous month.')`,
    "Default AI business rules seeded",
    "Error seeding AI business rules:"
  );

  // Seed view registry
  await runQuery(
    `INSERT IGNORE INTO crm_tbl_ai_view_registry
      (view_name, purpose, expected_columns, view_version, expected_row_granularity, status, owner)
    VALUES
      ('vw_lead_summary',          'Lead aggregates by source and status',        '["source","lead_status","created_month","total_leads","converted_leads","conversion_rate"]',        '1.0', 'Monthly',  'Active', 'Analytics Team'),
      ('vw_employee_performance',  'Employee conversion and project KPIs',        '["employee_id","role","leads_created","leads_converted","conversion_rate","followups_completed","projects_completed","avg_project_completion_days"]', '1.0', 'Employee', 'Active', 'Analytics Team'),
      ('vw_employee_revenue',      'Revenue managed by each employee',            '["employee_id","role","total_revenue_managed","project_count"]',                                     '1.0', 'Employee', 'Active', 'Analytics Team'),
      ('vw_project_status',        'Project counts by status and priority',       '["project_status","project_priority","total_budget","project_count","avg_completion_duration_days","projects_overdue_count"]', '1.0', 'Summary',  'Active', 'Analytics Team'),
      ('vw_revenue_monthly',       'Monthly billing aggregates',                  '["onboarding_month","onboarding_year","monthly_revenue"]',                                          '1.0', 'Monthly',  'Active', 'Analytics Team'),
      ('vw_client_revenue',        'Revenue contributions by client',             '["organisation_name","total_client_revenue","project_count"]',                                      '1.0', 'Client',   'Active', 'Analytics Team'),
      ('vw_revenue_growth',        'Month-over-month revenue growth rates',       '["onboarding_month","monthly_revenue","previous_month_revenue","growth_rate_pct"]',                 '1.0', 'Monthly',  'Active', 'Analytics Team'),
      ('vw_followup_performance',  'Followup completion and overdue tracking',    '["employee_id","followups_total","followups_completed","followups_pending","followups_overdue"]',   '1.0', 'Employee', 'Active', 'Analytics Team'),
      ('vw_business_health',       'Cross-functional executive health snapshot',  '["active_projects_count","overdue_projects_count","total_monthly_revenue","total_leads_this_month","overall_conversion_rate","overall_followup_completion_rate"]', '1.0', 'Summary',  'Active', 'Analytics Team')`,
    "AI view registry seeded",
    "Error seeding AI view registry:"
  );

  // Seed report templates
  await runQuery(
    `INSERT IGNORE INTO crm_tbl_ai_report_templates
      (template_name, structure, prompt_template_file, prompt_version, temperature)
    VALUES
      ('Monthly Sales',          '["executiveSummary","kpis","revenueChart","leadChart","recommendations","riskIndicators"]', 'monthlySales_v1.txt',      '1.0', 0.20),
      ('Employee Performance',   '["executiveSummary","employeeRankings","kpis","followupStats","recommendations"]',          'employeeReport_v1.txt',    '1.0', 0.20),
      ('Project Health',         '["executiveSummary","statusBreakdown","overdueList","completionTrend","riskIndicators"]',   'projectHealth_v1.txt',     '1.0', 0.20),
      ('Client Portfolio',       '["executiveSummary","topClients","revenueByClient","retentionAnalysis"]',                   'clientGrowth_v1.txt',      '1.0', 0.20),
      ('Risk Assessment',        '["executiveSummary","overdueProjects","pendingFollowups","riskMatrix","actions"]',          'riskAssessment_v1.txt',    '1.0', 0.20)`,
    "Default AI report templates seeded",
    "Error seeding AI report templates:"
  );
};

// ==========================
// CREATE ALL TABLES
// ==========================
const createAllTables = async () => {
  try {
    await createUsersTable();
    await createEnquiriesTable();
    await createLeadsTable();
    await createAiModelsTable();
    await createClientsTable();
    await createProjectsTable();
    await createFollowupsTable();
    await createFollowupSummaryTable();
    await createBotSettingsTables();
    await createAiReportingTables();
    await createReportingViews();

    console.log("Database initialized successfully.");
  } catch (error) {
    console.error("Database initialization failed:", error);
  }
};

module.exports = {
  createAllTables,
};