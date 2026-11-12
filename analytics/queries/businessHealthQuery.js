// analytics/queries/businessHealthQuery.js — Raw query against vw_business_health
const db   = require("../../config/db");
const pool = db.promise;

const getBusinessHealth = () =>
  pool.query("SELECT * FROM vw_business_health LIMIT 1").then(([rows]) => rows[0] || {});

module.exports = { getBusinessHealth };
