// analytics/queries/revenueQueries.js — Raw queries against revenue views
const db   = require("../../config/db");
const pool = db.promise;

const getRevenueMonthly = ({ startMonth, endMonth } = {}) => {
  let sql = "SELECT * FROM vw_revenue_monthly WHERE 1=1";
  const params = [];
  if (startMonth) { sql += " AND onboarding_month >= ?"; params.push(startMonth); }
  if (endMonth)   { sql += " AND onboarding_month <= ?"; params.push(endMonth); }
  sql += " ORDER BY onboarding_month ASC";
  return pool.query(sql, params).then(([rows]) => rows);
};

const getRevenueGrowth = ({ startMonth, endMonth } = {}) => {
  let sql = "SELECT * FROM vw_revenue_growth WHERE 1=1";
  const params = [];
  if (startMonth) { sql += " AND onboarding_month >= ?"; params.push(startMonth); }
  if (endMonth)   { sql += " AND onboarding_month <= ?"; params.push(endMonth); }
  sql += " ORDER BY onboarding_month ASC";
  return pool.query(sql, params).then(([rows]) => rows);
};

const getClientRevenue = () =>
  pool.query("SELECT * FROM vw_client_revenue ORDER BY total_client_revenue DESC")
    .then(([rows]) => rows);

module.exports = { getRevenueMonthly, getRevenueGrowth, getClientRevenue };
