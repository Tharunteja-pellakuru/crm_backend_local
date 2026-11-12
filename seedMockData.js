const db = require("./config/db").promise;
const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");

async function seed() {
  console.log("Starting DB seed script...");
  try {
    // 1. Clean existing tables (in order of foreign key dependency)
    console.log("Cleaning old test data...");
    await db.query("SET FOREIGN_KEY_CHECKS = 0");
    await db.query("TRUNCATE TABLE crm_tbl_followups");
    await db.query("TRUNCATE TABLE crm_tbl_projects");
    await db.query("TRUNCATE TABLE crm_tbl_clients");
    await db.query("TRUNCATE TABLE crm_tbl_leads");
    await db.query("TRUNCATE TABLE crm_tbl_enquiries");
    // Leave the default admin alone, but delete other seeded admins
    await db.query("DELETE FROM crm_tbl_admins WHERE email != 'ceo@eparivartan.com'");
    await db.query("SET FOREIGN_KEY_CHECKS = 1");

    const hashedPassword = await bcrypt.hash("Password@123", 10);

    // 2. Insert mock admins (BDMs and Managers)
    console.log("Seeding admins...");
    const admins = [
      { uuid: uuidv4(), name: "Rajesh Kumar", email: "rajesh@eparivartan.com", role: "BDM" },
      { uuid: uuidv4(), name: "Priya Sharma", email: "priya@eparivartan.com", role: "BDM" },
      { uuid: uuidv4(), name: "Vikram Malhotra", email: "vikram@eparivartan.com", role: "Manager" },
      { uuid: uuidv4(), name: "Sneha Patil", email: "sneha@eparivartan.com", role: "BDM" },
    ];

    const adminIds = {};
    for (const admin of admins) {
      const [res] = await db.query(
        `INSERT INTO crm_tbl_admins (uuid, full_name, email, password, role, status) VALUES (?, ?, ?, ?, ?, ?)`,
        [admin.uuid, admin.name, admin.email, hashedPassword, admin.role, true]
      );
      adminIds[admin.name] = res.insertId;
      console.log(`Created admin: ${admin.name} (ID: ${res.insertId})`);
    }

    // Get the CEO admin ID
    const [ceoRows] = await db.query("SELECT admin_id FROM crm_tbl_admins WHERE email = 'ceo@eparivartan.com'");
    const ceoId = ceoRows[0]?.admin_id || 1;
    adminIds["CEO"] = ceoId;

    // 3. Seed Enquiries
    console.log("Seeding enquiries...");
    const enquiries = [
      { uuid: uuidv4(), name: "Aditya Roy", email: "aditya@roysolutions.com", phone: "9876543210", service_type: "Custom Web Application", web: "roysolutions.com", src: "Google", msg: "Interested in custom CRM integration service.", status: "Converted" },
      { uuid: uuidv4(), name: "Meera Nair", email: "meera@techcorp.in", phone: "9812345670", service_type: "Mobile App Development", web: "techcorp.in", src: "LinkedIn", msg: "Need quotation for mobile app development.", status: "Converted" },
      { uuid: uuidv4(), name: "Rohan Das", email: "rohan@webstars.co", phone: "9823456781", service_type: "E-commerce Development", web: "webstars.co", src: "Referral", msg: "E-commerce platform setup support required.", status: "Converted" },
      { uuid: uuidv4(), name: "Karan Johar", email: "karan@dharmaprod.com", phone: "9834567892", service_type: "SEO / AEO / GEO", web: "dharmaprod.com", src: "Cold Call", msg: "Seeking SEO services for entertainment portal.", status: "New" },
      { uuid: uuidv4(), name: "Tanvi Sen", email: "tanvi@senstudios.com", phone: "9845678903", service_type: "UI/UX Design", web: "senstudios.com", src: "Website", msg: "Looking for UI/UX redesign consultants.", status: "Hold" },
      { uuid: uuidv4(), name: "Amit Shah", email: "amit@polity.in", phone: "9856789014", service_type: "AMC / Technology Support", web: "polity.in", src: "Google", msg: "Need database migration consultation.", status: "Dismissed" },
    ];

    const enquiryIds = {};
    for (const enq of enquiries) {
      const [res] = await db.query(
        `INSERT INTO crm_tbl_enquiries (uuid, full_name, email, phone_number, service_type, website_url, source, message, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [enq.uuid, enq.name, enq.email, enq.phone, enq.service_type, enq.web, enq.src, enq.msg, enq.status]
      );
      enquiryIds[enq.name] = res.insertId;
    }

    // 4. Seed Leads
    console.log("Seeding leads...");
    const leads = [
      { uuid: uuidv4(), name: "Aditya Roy", phone: "9876543210", email: "aditya@roysolutions.com", status: "Converted", src: "Google", msg: "Interested in custom CRM integration service.", enq: enquiryIds["Aditya Roy"], creator: adminIds["Rajesh Kumar"] },
      { uuid: uuidv4(), name: "Meera Nair", phone: "9812345670", email: "meera@techcorp.in", status: "Converted", src: "LinkedIn", msg: "Need quotation for mobile app development.", enq: enquiryIds["Meera Nair"], creator: adminIds["Priya Sharma"] },
      { uuid: uuidv4(), name: "Rohan Das", phone: "9823456781", email: "rohan@webstars.co", status: "Converted", src: "Referral", msg: "E-commerce platform setup support required.", enq: enquiryIds["Rohan Das"], creator: adminIds["Sneha Patil"] },
      { uuid: uuidv4(), name: "Karan Johar", phone: "9834567892", email: "karan@dharmaprod.com", status: "New", src: "Cold Call", msg: "Seeking SEO services for entertainment portal.", enq: enquiryIds["Karan Johar"], creator: adminIds["Rajesh Kumar"] },
      { uuid: uuidv4(), name: "Tanvi Sen", phone: "9845678903", email: "tanvi@senstudios.com", status: "Hold", src: "Website", msg: "Looking for UI/UX redesign consultants.", enq: enquiryIds["Tanvi Sen"], creator: adminIds["Priya Sharma"] },
      // Extra leads to make metrics look realistic (some converted, some lost, some pending)
      { uuid: uuidv4(), name: "John Doe", phone: "9900998877", email: "john@doe.com", status: "New", src: "Google", msg: "Standard web dev request.", enq: null, creator: adminIds["Rajesh Kumar"] },
      { uuid: uuidv4(), name: "Jane Smith", phone: "9900998866", email: "jane@smith.com", status: "Converted", src: "LinkedIn", msg: "Cloud strategy session.", enq: null, creator: adminIds["Priya Sharma"] },
      { uuid: uuidv4(), name: "Robert Downey", phone: "9900998855", email: "rdj@stark.com", status: "Converted", src: "Referral", msg: "AI agent consultation.", enq: null, creator: adminIds["Vikram Malhotra"] },
      { uuid: uuidv4(), name: "Chris Evans", phone: "9900998844", email: "cap@avengers.org", status: "Dismissed", src: "Cold Call", msg: "Physical shield manufacturing software.", enq: null, creator: adminIds["Sneha Patil"] },
      { uuid: uuidv4(), name: "Scarlett Johansson", phone: "9900998833", email: "nat@shield.gov", status: "Hold", src: "Website", msg: "Cybersecurity audit requested.", enq: null, creator: adminIds["Rajesh Kumar"] },
    ];

    const leadIds = {};
    for (const lead of leads) {
      const [res] = await db.query(
        `INSERT INTO crm_tbl_leads (uuid, full_name, phone_number, email, lead_status, source, message, enquiry_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [lead.uuid, lead.name, lead.phone, lead.email, lead.status, lead.src, lead.msg, lead.enq, lead.creator]
      );
      leadIds[lead.name] = res.insertId;
    }

    // 5. Seed Clients (for converted leads)
    console.log("Seeding clients...");
    const clients = [
      { uuid: uuidv4(), org: "Roy Solutions Ltd", name: "Aditya Roy", country: "India", state: "Maharashtra", currency: "INR", status: "Active", leadId: leadIds["Aditya Roy"], creator: adminIds["Rajesh Kumar"] },
      { uuid: uuidv4(), org: "TechCorp Global", name: "Meera Nair", country: "Singapore", state: "", currency: "SGD", status: "Active", leadId: leadIds["Meera Nair"], creator: adminIds["Priya Sharma"] },
      { uuid: uuidv4(), org: "WebStars Inc", name: "Rohan Das", country: "United States", state: "California", currency: "USD", status: "Active", leadId: leadIds["Rohan Das"], creator: adminIds["Sneha Patil"] },
      { uuid: uuidv4(), org: "Stark Enterprises", name: "Robert Downey", country: "United States", state: "New York", currency: "USD", status: "Active", leadId: leadIds["Robert Downey"], creator: adminIds["Vikram Malhotra"] },
      { uuid: uuidv4(), org: "Smith Consulting", name: "Jane Smith", country: "India", state: "Karnataka", currency: "INR", status: "Active", leadId: leadIds["Jane Smith"], creator: adminIds["Priya Sharma"] },
    ];

    const clientIds = {};
    for (const client of clients) {
      const [res] = await db.query(
        `INSERT INTO crm_tbl_clients (uuid, organisation_name, client_name, client_country, client_state, client_currency, client_status, lead_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [client.uuid, client.org, client.name, client.country, client.state, client.currency, client.status, client.leadId, client.creator]
      );
      clientIds[client.org] = res.insertId;
    }

    // 6. Seed Projects
    console.log("Seeding projects...");
    const projects = [
      {
        uuid: uuidv4(),
        name: "Enterprise CRM Platform Integration",
        desc: "Integration and customization of CRM tools for Roy Solutions.",
        category: "1",
        status: "In Progress",
        priority: "High",
        budget: 450000,
        onboardDate: "2026-05-10",
        deadlineDate: "2026-08-15",
        client: clientIds["Roy Solutions Ltd"],
        lead: leadIds["Aditya Roy"],
        creator: adminIds["Rajesh Kumar"]
      },
      {
        uuid: uuidv4(),
        name: "TechCorp Mobile App Dev",
        desc: "iOS and Android apps with offline database caching.",
        category: "2",
        status: "Completed",
        priority: "High",
        budget: 850000,
        onboardDate: "2026-04-01",
        deadlineDate: "2026-06-30",
        client: clientIds["TechCorp Global"],
        lead: leadIds["Meera Nair"],
        creator: adminIds["Priya Sharma"]
      },
      {
        uuid: uuidv4(),
        name: "WebStars E-Commerce Portal",
        desc: "High volume WooCommerce build with customized logistics plugin.",
        category: "1",
        status: "In Progress",
        priority: "Medium",
        budget: 350000,
        onboardDate: "2026-06-15",
        deadlineDate: "2026-09-30",
        client: clientIds["WebStars Inc"],
        lead: leadIds["Rohan Das"],
        creator: adminIds["Sneha Patil"]
      },
      {
        uuid: uuidv4(),
        name: "Stark AI Agent Deployment",
        desc: "Setup NLP pipeline and voice integration with Jarvis-like interface.",
        category: "3",
        status: "In Progress",
        priority: "High",
        budget: 1500000,
        onboardDate: "2026-07-01",
        deadlineDate: "2026-07-20",
        client: clientIds["Stark Enterprises"],
        lead: leadIds["Robert Downey"],
        creator: adminIds["Vikram Malhotra"]
      },
      {
        uuid: uuidv4(),
        name: "Stark Security Audit",
        desc: "Cybersecurity vulnerability check on database systems.",
        category: "4",
        status: "Overdue",
        priority: "High",
        budget: 120000,
        onboardDate: "2026-05-01",
        deadlineDate: "2026-06-15",
        client: clientIds["Stark Enterprises"],
        lead: leadIds["Robert Downey"],
        creator: adminIds["Vikram Malhotra"]
      },
      {
        uuid: uuidv4(),
        name: "Smith Cloud Migration",
        desc: "Migration of legacy web apps to AWS.",
        category: "1",
        status: "Completed",
        priority: "Low",
        budget: 200000,
        onboardDate: "2026-05-15",
        deadlineDate: "2026-06-25",
        client: clientIds["Smith Consulting"],
        lead: leadIds["Jane Smith"],
        creator: adminIds["Priya Sharma"]
      }
    ];

    const projectIds = {};
    for (const proj of projects) {
      const dbStatus = proj.status === "Overdue" ? "In Progress" : proj.status;
      const [res] = await db.query(
        `INSERT INTO crm_tbl_projects (uuid, project_name, project_description, project_category, project_status, project_priority, project_budget, onboarding_date, deadline_date, client_id, lead_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [proj.uuid, proj.name, proj.desc, proj.category, dbStatus, proj.priority, proj.budget, proj.onboardDate, proj.deadlineDate, proj.client, proj.lead, proj.creator]
      );
      projectIds[proj.name] = res.insertId;
    }

    // 7. Seed Followups
    console.log("Seeding follow-ups...");
    const followups = [
      { uuid: uuidv4(), title: "Discuss CRM Custom Fields", desc: "Call to finalize list of dynamic fields.", dt: "2026-05-12 11:00:00", mode: "Call", status: "Completed", priority: "Medium", lead: leadIds["Aditya Roy"], project: projectIds["Enterprise CRM Platform Integration"], creator: adminIds["Rajesh Kumar"] },
      { uuid: uuidv4(), title: "Weekly Progress Review", desc: "Align with TechCorp team.", dt: "2026-06-10 15:30:00", mode: "Meeting", status: "Completed", priority: "High", lead: leadIds["Meera Nair"], project: projectIds["TechCorp Mobile App Dev"], creator: adminIds["Priya Sharma"] },
      { uuid: uuidv4(), title: "Send Payment Invoice", desc: "First milestone payment request.", dt: "2026-06-20 10:00:00", mode: "Email", status: "Completed", priority: "High", lead: leadIds["Rohan Das"], project: projectIds["WebStars E-Commerce Portal"], creator: adminIds["Sneha Patil"] },
      { uuid: uuidv4(), title: "Check on SEO Requirements", desc: "Follow up with Karan Johar regarding keywords list.", dt: "2026-07-15 14:00:00", mode: "Whatsapp", status: "Pending", priority: "Medium", lead: leadIds["Karan Johar"], project: null, creator: adminIds["Rajesh Kumar"] },
      { uuid: uuidv4(), title: "Clarify Cloud Requirements", desc: "Address security questions from client.", dt: "2026-05-20 16:00:00", mode: "Call", status: "Completed", priority: "Low", lead: leadIds["Jane Smith"], project: projectIds["Smith Cloud Migration"], creator: adminIds["Priya Sharma"] },
      { uuid: uuidv4(), title: "Jarvis NLP Feedback Session", desc: "Review preliminary training results.", dt: "2026-07-06 10:00:00", mode: "Meeting", status: "Pending", priority: "High", lead: leadIds["Robert Downey"], project: projectIds["Stark AI Agent Deployment"], creator: adminIds["Vikram Malhotra"] },
      { uuid: uuidv4(), title: "Overdue Security Alignment", desc: "Urgent check-in regarding why the audit took longer.", dt: "2026-06-10 09:00:00", mode: "Call", status: "Pending", priority: "High", lead: leadIds["Robert Downey"], project: projectIds["Stark Security Audit"], creator: adminIds["Vikram Malhotra"] },
    ];

    for (const f of followups) {
      await db.query(
        `INSERT INTO crm_tbl_followups (uuid, followup_title, followup_description, followup_datetime, followup_mode, followup_status, followup_priority, lead_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [f.uuid, f.title, f.desc, f.dt, f.mode, f.status, f.priority, f.lead, f.creator]
      );
    }

    console.log("Database seeded successfully with rich test data!");
    process.exit(0);
  } catch (error) {
    console.error("Failed to seed database:", error);
    process.exit(1);
  }
}

seed();
