const db = require('../config/db');

// --- Settings ---
const getSettings = async (req, res) => {
  try {
    const [rows] = await db.promise.query("SELECT * FROM crm_tbl_settings");
    const settings = {};
    rows.forEach(r => settings[r.setting_key] = r.setting_value);
    res.status(200).json(settings);
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

const updateSetting = async (req, res) => {
  try {
    const { setting_key, setting_value } = req.body;
    await db.promise.query(
      "INSERT INTO crm_tbl_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?",
      [setting_key, setting_value, setting_value]
    );
    res.status(200).json({ message: "Setting updated" });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

// --- FAQs ---
const getFaqs = async (req, res) => {
  try {
    const [rows] = await db.promise.query("SELECT * FROM crm_tbl_bot_faqs ORDER BY id ASC");
    res.status(200).json(rows);
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

const addFaq = async (req, res) => {
  try {
    const { question, answer } = req.body;
    const faq_id = 'faq-' + Date.now();
    await db.promise.query(
      "INSERT INTO crm_tbl_bot_faqs (faq_id, question, answer, is_action) VALUES (?, ?, ?, false)",
      [faq_id, question, answer]
    );
    res.status(201).json({ message: "FAQ added" });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

const updateFaq = async (req, res) => {
  try {
    const { id } = req.params;
    const { question, answer } = req.body;
    await db.promise.query(
      "UPDATE crm_tbl_bot_faqs SET question = ?, answer = ? WHERE id = ?",
      [question, answer, id]
    );
    res.status(200).json({ message: "FAQ updated" });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

const deleteFaq = async (req, res) => {
  try {
    const { id } = req.params;
    await db.promise.query("DELETE FROM crm_tbl_bot_faqs WHERE id = ?", [id]);
    res.status(200).json({ message: "FAQ deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

module.exports = {
  getSettings,
  updateSetting,
  getFaqs,
  addFaq,
  updateFaq,
  deleteFaq
};
