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
      service_type ENUM(
        'UI/UX Design',
        'Website Development',
        'Custom Web Application',
        'Mobile App Development',
        'E-commerce Development',
        'SEO / AEO / GEO',
        'AMC / Technology Support',
        'Other Technology Requirement'
      ) DEFAULT NULL,
      website_url TEXT,
      source VARCHAR(100) DEFAULT '',
      message TEXT,
      status ENUM('New', 'Hold', 'Dismissed', 'Converted') DEFAULT 'New',
      remarks TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL
    )`,
    "Enquiries Table Created",
    "Error Creating Enquiries Table:"
  );

  // Schema migration: ensure service_type column exists and has proper ENUM values in existing tables
  await new Promise((resolve) => {
    db.query("SHOW COLUMNS FROM crm_tbl_enquiries LIKE 'service_type'", (err, cols) => {
      if (err) {
        console.error("Error checking service_type column:", err.message);
        return resolve();
      }
      if (!cols || cols.length === 0) {
        db.query(
          `ALTER TABLE crm_tbl_enquiries ADD COLUMN service_type ENUM(
            'UI/UX Design',
            'Website Development',
            'Custom Web Application',
            'Mobile App Development',
            'E-commerce Development',
            'SEO / AEO / GEO',
            'AMC / Technology Support',
            'Other Technology Requirement'
          ) DEFAULT NULL AFTER phone_number`,
          (alterErr) => {
            if (alterErr) console.error("Error adding service_type column:", alterErr.message);
            else console.log("service_type column added to crm_tbl_enquiries");
            resolve();
          }
        );
      } else {
        db.query(
          `ALTER TABLE crm_tbl_enquiries MODIFY COLUMN service_type ENUM(
            'UI/UX Design',
            'Website Development',
            'Custom Web Application',
            'Mobile App Development',
            'E-commerce Development',
            'SEO / AEO / GEO',
            'AMC / Technology Support',
            'Other Technology Requirement'
          ) DEFAULT NULL`,
          (modErr) => {
            if (modErr) console.error("Error updating service_type ENUM definition:", modErr.message);
            resolve();
          }
        );
      }
    });
  });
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
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL,

      INDEX (lead_id),

      FOREIGN KEY (lead_id)
      REFERENCES crm_tbl_leads(lead_id)
      ON DELETE CASCADE
    )`,
    "Followups Table Created",
    "Error Creating Followups Table:"
  );

  // Migration: Drop project_id column and foreign key if they still exist in existing DB instances
  await new Promise((resolve) => {
    db.query(`
      SELECT CONSTRAINT_NAME 
      FROM information_schema.KEY_COLUMN_USAGE 
      WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'crm_tbl_followups' 
        AND COLUMN_NAME = 'project_id' 
        AND REFERENCED_TABLE_NAME IS NOT NULL
    `, async (err, fks) => {
      if (err) {
        console.error("Error checking followups project_id FK:", err.message);
        return resolve();
      }
      try {
        if (fks && fks.length > 0) {
          for (const fk of fks) {
            await new Promise((resFk) => {
              db.query(`ALTER TABLE crm_tbl_followups DROP FOREIGN KEY ${fk.CONSTRAINT_NAME}`, (dropErr) => {
                if (dropErr) console.error("Error dropping FK:", dropErr.message);
                resFk();
              });
            });
          }
        }
        db.query("SHOW COLUMNS FROM crm_tbl_followups LIKE 'project_id'", (colErr, cols) => {
          if (colErr) {
            console.error("Error checking project_id column:", colErr.message);
            return resolve();
          }
          if (cols && cols.length > 0) {
            db.query("ALTER TABLE crm_tbl_followups DROP COLUMN project_id", (dropColErr) => {
              if (dropColErr) console.error("Error dropping project_id column:", dropColErr.message);
              else console.log("project_id column dropped from crm_tbl_followups");
              resolve();
            });
          } else {
            resolve();
          }
        });
      } catch (migrationErr) {
        console.error("Migration error in createFollowupsTable:", migrationErr.message);
        resolve();
      }
    });
  });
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
    await createReportingViews();

    console.log("Database initialized successfully.");
  } catch (error) {
    console.error("Database initialization failed:", error);
  }
};

module.exports = {
  createAllTables,
};