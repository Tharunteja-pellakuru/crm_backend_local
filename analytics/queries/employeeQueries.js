// analytics/queries/employeeQueries.js — Raw queries against employee views
const db   = require("../../config/db");
const pool = db.promise;

const getEmployeePerformance = ({ employeeId } = {}) => {
  let sql = "SELECT * FROM vw_employee_performance WHERE 1=1";
  const params = [];
  if (employeeId) { sql += " AND employee_id = ?"; params.push(employeeId); }
  return pool.query(sql, params).then(([rows]) => rows);
};

const getEmployeeRevenue = ({ employeeId } = {}) => {
  let sql = "SELECT * FROM vw_employee_revenue WHERE 1=1";
  const params = [];
  if (employeeId) { sql += " AND employee_id = ?"; params.push(employeeId); }
  sql += " ORDER BY total_revenue_managed DESC";
  return pool.query(sql, params).then(([rows]) => rows);
};

// Resolves employee_id -> display name (isolated in query layer, never exposed to AI)
const resolveEmployeeNames = (ids = []) => {
  if (!ids.length) return Promise.resolve({});
  const placeholders = ids.map(() => "?").join(",");
  return pool.query(
    `SELECT admin_id, full_name FROM crm_tbl_admins WHERE admin_id IN (${placeholders})`,
    ids
  ).then(([rows]) => {
    const map = {};
    rows.forEach(r => { map[r.admin_id] = r.full_name; });
    return map;
  });
};

module.exports = { getEmployeePerformance, getEmployeeRevenue, resolveEmployeeNames };
