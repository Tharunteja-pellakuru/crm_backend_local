const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/authMiddleware");
const {
  getSettings,
  updateSetting,
  getFaqs,
  addFaq,
  updateFaq,
  deleteFaq
} = require("../controllers/botSettingsController");

router.get("/settings", authenticateToken, getSettings);
router.put("/settings", authenticateToken, updateSetting);

router.get("/faqs", authenticateToken, getFaqs);
router.post("/faqs", authenticateToken, addFaq);
router.put("/faqs/:id", authenticateToken, updateFaq);
router.delete("/faqs/:id", authenticateToken, deleteFaq);

module.exports = router;
