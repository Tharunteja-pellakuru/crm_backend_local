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
            "Super Admin",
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
      email VARCHAR(250) NULL DEFAULT NULL,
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
      status ENUM('New', 'Read', 'Hold', 'Dismissed', 'Converted') DEFAULT 'New',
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

  // Schema migration: ensure email column is nullable in existing tables
  await runQuery(
    `ALTER TABLE crm_tbl_enquiries MODIFY COLUMN email VARCHAR(250) NULL DEFAULT NULL`,
    "Enquiries email column updated to nullable",
    "Error updating enquiries email column:"
  );

  // Schema migration: ensure status ENUM includes 'Read'
  await runQuery(
    `ALTER TABLE crm_tbl_enquiries MODIFY COLUMN status ENUM('New', 'Read', 'Hold', 'Dismissed', 'Converted') DEFAULT 'New'`,
    "Enquiries status ENUM updated",
    "Error updating enquiries status ENUM:"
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
      email VARCHAR(250) NULL DEFAULT NULL,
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
      is_action BOOLEAN DEFAULT TRUE,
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
// CREATE ALL TABLES
// ==========================
const createAllTables = async () => {
  try {
    await createUsersTable();
    await createEnquiriesTable();
    await createLeadsTable();
    await createAiModelsTable();
    await createFollowupsTable();
    await createFollowupSummaryTable();
    await createBotSettingsTables();

    console.log("Database initialized successfully.");
  } catch (error) {
    console.error("Database initialization failed:", error);
  }
};

module.exports = {
  createAllTables,
};