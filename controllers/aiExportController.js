// controllers/exportController.js — Multi-format report export engine
"use strict";
const db   = require("../config/db");
const pool = db.promise;

// ── Load report from DB ────────────────────────────────────────────────────────
const loadReport = async (uuid, adminId) => {
  const [rows] = await pool.query(
    "SELECT * FROM crm_tbl_ai_reports WHERE uuid = ? AND created_by = ?",
    [uuid, adminId]
  );
  if (!rows.length) throw Object.assign(new Error("Report not found."), { statusCode: 404 });
  return { ...rows[0], report: JSON.parse(rows[0].report_json) };
};

// ── PDF Exporter ───────────────────────────────────────────────────────────────
const exportPDF = async (report, res) => {
  const PDFDocument = require("pdfkit");
  const doc = new PDFDocument({ margin: 50, size: "A4" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${report.report_ref}.pdf"`);
  doc.pipe(res);

  // Header
  doc.fontSize(22).fillColor("#1a237e").text("Parivartan CRM", { align: "center" });
  doc.moveDown(0.3);
  doc.fontSize(16).fillColor("#303f9f").text(report.report.title || report.report_name, { align: "center" });
  doc.moveDown(0.3);
  doc.fontSize(10).fillColor("#666").text(`Report Ref: ${report.report_ref}  |  Generated: ${new Date(report.created_at).toLocaleString("en-IN")}`, { align: "center" });
  doc.moveDown(1);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#e0e0e0").moveDown(0.5);

  const r = report.report;

  // Executive Summary
  if (r.executiveSummary) {
    doc.fontSize(13).fillColor("#1a237e").text("Executive Summary");
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#333").text(r.executiveSummary, { align: "justify" });
    doc.moveDown(1);
  }

  // KPIs
  if (r.kpis?.length) {
    doc.fontSize(13).fillColor("#1a237e").text("Key Performance Indicators");
    doc.moveDown(0.3);
    r.kpis.forEach(k => {
      const color = k.status === "success" ? "#2e7d32" : k.status === "warning" ? "#e65100" : "#b71c1c";
      doc.fontSize(10).fillColor(color).text(`${k.label}: ${k.value}`, { indent: 15 });
    });
    doc.moveDown(1);
  }

  // Key Findings
  if (r.keyFindings?.length) {
    doc.fontSize(13).fillColor("#1a237e").text("Key Findings");
    doc.moveDown(0.3);
    r.keyFindings.forEach((f, i) => {
      doc.fontSize(10).fillColor("#333").text(`${i + 1}. ${f}`, { indent: 15 });
    });
    doc.moveDown(1);
  }

  // Recommendations
  if (r.recommendations?.length) {
    doc.fontSize(13).fillColor("#1a237e").text("Recommendations");
    doc.moveDown(0.3);
    r.recommendations.forEach((rec, i) => {
      doc.fontSize(10).fillColor("#333").text(`${i + 1}. ${rec}`, { indent: 15 });
    });
    doc.moveDown(1);
  }

  // Risk Indicators
  if (r.riskIndicators?.length) {
    doc.fontSize(13).fillColor("#b71c1c").text("Risk Indicators");
    doc.moveDown(0.3);
    r.riskIndicators.forEach(risk => {
      const sev = { High: "#b71c1c", Medium: "#e65100", Low: "#388e3c" };
      doc.fontSize(10).fillColor(sev[risk.severity] || "#333")
        .text(`[${risk.severity}] ${risk.risk}`, { indent: 15 });
      if (risk.action) doc.fontSize(9).fillColor("#555").text(`  → ${risk.action}`, { indent: 30 });
    });
    doc.moveDown(1);
  }

  // Footer
  doc.fontSize(8).fillColor("#aaa").text(
    `Parivartan CRM  •  AI Report System  •  Confidence: ${r.reportMetadata?.confidence || 0}%`,
    { align: "center" }
  );

  doc.end();
};

// ── Excel Exporter ─────────────────────────────────────────────────────────────
const exportExcel = async (report, res) => {
  const ExcelJS = require("exceljs");
  const wb = new ExcelJS.Workbook();
  wb.creator = "Parivartan CRM AI Reports";
  wb.created = new Date();

  const r = report.report;
  const styles = {
    header:  { font: { bold: true, color: { argb: "FFFFFFFF" } }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF1A237E" } } },
    subhead: { font: { bold: true, size: 13, color: { argb: "FF1A237E" } } },
    label:   { font: { bold: true } },
    success: { font: { color: { argb: "FF2E7D32" } } },
    warning: { font: { color: { argb: "FFE65100" } } },
    danger:  { font: { color: { argb: "FFB71C1C" } } },
  };

  // Sheet 1: Summary
  const ws1 = wb.addWorksheet("Executive Summary");
  ws1.columns = [{ width: 45 }, { width: 55 }];
  ws1.addRow(["Parivartan CRM — AI Executive Report"]).getCell(1).style = styles.subhead;
  ws1.addRow([r.title || report.report_name]).getCell(1).style = { font: { bold: true, size: 11 } };
  ws1.addRow([`Ref: ${report.report_ref} | Generated: ${new Date(report.created_at).toLocaleString("en-IN")}`]).getCell(1).style = { font: { color: { argb: "FF888888" } } };
  ws1.addRow([]);
  if (r.executiveSummary) {
    ws1.addRow(["Executive Summary"]).getCell(1).style = styles.subhead;
    const row = ws1.addRow([r.executiveSummary]);
    row.getCell(1).alignment = { wrapText: true };
  }

  // Sheet 2: KPIs
  if (r.kpis?.length) {
    const ws2 = wb.addWorksheet("KPIs");
    ws2.columns = [{ header: "KPI", key: "label", width: 35 }, { header: "Value", key: "value", width: 25 }, { header: "Status", key: "status", width: 15 }, { header: "Trend", key: "trend", width: 15 }];
    ws2.getRow(1).eachCell(c => { c.style = styles.header; });
    r.kpis.forEach(k => {
      const row = ws2.addRow(k);
      const color = k.status === "success" ? styles.success : k.status === "warning" ? styles.warning : styles.danger;
      row.eachCell(c => { c.style = color; });
    });
  }

  // Sheet 3: Findings & Recommendations
  const ws3 = wb.addWorksheet("Findings");
  ws3.columns = [{ header: "#", width: 5 }, { header: "Finding", width: 80 }];
  ws3.getRow(1).eachCell(c => { c.style = styles.header; });
  (r.keyFindings || []).forEach((f, i) => ws3.addRow([i + 1, f]));

  const ws4 = wb.addWorksheet("Recommendations");
  ws4.columns = [{ header: "#", width: 5 }, { header: "Recommendation", width: 80 }];
  ws4.getRow(1).eachCell(c => { c.style = styles.header; });
  (r.recommendations || []).forEach((rec, i) => ws4.addRow([i + 1, rec]));

  // Sheet 4: Risks
  if (r.riskIndicators?.length) {
    const ws5 = wb.addWorksheet("Risk Register");
    ws5.columns = [{ header: "Risk", width: 50 }, { header: "Severity", width: 15 }, { header: "Action", width: 60 }];
    ws5.getRow(1).eachCell(c => { c.style = styles.header; });
    r.riskIndicators.forEach(risk => {
      const row = ws5.addRow([risk.risk, risk.severity, risk.action]);
      const color = { High: styles.danger, Medium: styles.warning, Low: styles.success }[risk.severity] || {};
      row.getCell(2).style = color;
    });
  }

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${report.report_ref}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
};

// ── CSV Exporter ───────────────────────────────────────────────────────────────
const exportCSV = (report, res) => {
  const r = report.report;
  const lines = [`Report Reference,${report.report_ref}`, `Report Name,"${r.title || ""}"`, `Generated At,${report.created_at}`, ""];

  lines.push("KPI,Value,Status,Trend");
  (r.kpis || []).forEach(k => lines.push(`"${k.label}","${k.value}","${k.status}","${k.trend}"`));
  lines.push("");

  lines.push("Key Finding");
  (r.keyFindings || []).forEach(f => lines.push(`"${f}"`));
  lines.push("");

  lines.push("Recommendation");
  (r.recommendations || []).forEach(rec => lines.push(`"${rec}"`));

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="${report.report_ref}.csv"`);
  res.send(lines.join("\n"));
};

// ── HTML Exporter ──────────────────────────────────────────────────────────────
const exportHTML = (report, res) => {
  const r = report.report;
  const statusColor = s => s === "success" ? "#2e7d32" : s === "warning" ? "#e65100" : "#b71c1c";
  const sevColor    = s => ({ High: "#b71c1c", Medium: "#e65100", Low: "#2e7d32" })[s] || "#333";
  const esc = str => String(str || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  const kpiRows = (r.kpis || []).map(k =>
    `<tr><td><strong>${esc(k.label)}</strong></td><td style="color:${statusColor(k.status)};font-weight:bold">${esc(k.value)}</td><td>${esc(k.status)}</td><td>${esc(k.trend)}</td></tr>`
  ).join("");

  const riskRows = (r.riskIndicators || []).map(risk =>
    `<tr><td>${esc(risk.risk)}</td><td style="color:${sevColor(risk.severity)};font-weight:bold">${esc(risk.severity)}</td><td>${esc(risk.action)}</td></tr>`
  ).join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><title>${esc(r.title || report.report_name)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', sans-serif; background: #f5f5f5; color: #212121; padding: 40px; }
    .card { background: white; border-radius: 12px; padding: 30px; margin-bottom: 24px; box-shadow: 0 2px 8px rgba(0,0,0,.08); }
    h1 { font-size: 24px; color: #1a237e; margin-bottom: 4px; }
    h2 { font-size: 18px; color: #303f9f; margin-bottom: 16px; border-bottom: 2px solid #e8eaf6; padding-bottom: 8px; }
    .meta { color: #888; font-size: 13px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #1a237e; color: white; padding: 10px 14px; text-align: left; font-size: 13px; }
    td { padding: 10px 14px; border-bottom: 1px solid #f0f0f0; font-size: 13px; }
    tr:last-child td { border-bottom: none; }
    ol, ul { padding-left: 22px; }
    li { margin-bottom: 8px; font-size: 14px; line-height: 1.5; }
    .summary { font-size: 15px; line-height: 1.7; color: #333; }
    footer { text-align: center; color: #bbb; font-size: 11px; margin-top: 40px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Parivartan CRM — ${esc(r.title || report.report_name)}</h1>
    <p class="meta">Report Ref: ${esc(report.report_ref)} &nbsp;|&nbsp; Generated: ${new Date(report.created_at).toLocaleString("en-IN")} &nbsp;|&nbsp; Confidence: ${r.reportMetadata?.confidence || 0}%</p>
    <p class="summary">${esc(r.executiveSummary)}</p>
  </div>
  ${kpiRows ? `<div class="card"><h2>Key Performance Indicators</h2><table><thead><tr><th>KPI</th><th>Value</th><th>Status</th><th>Trend</th></tr></thead><tbody>${kpiRows}</tbody></table></div>` : ""}
  ${r.keyFindings?.length ? `<div class="card"><h2>Key Findings</h2><ol>${r.keyFindings.map(f => `<li>${esc(f)}</li>`).join("")}</ol></div>` : ""}
  ${r.insights?.length ? `<div class="card"><h2>Insights</h2><ol>${r.insights.map(i => `<li>${esc(i)}</li>`).join("")}</ol></div>` : ""}
  ${r.recommendations?.length ? `<div class="card"><h2>Recommendations</h2><ol>${r.recommendations.map(rec => `<li>${esc(rec)}</li>`).join("")}</ol></div>` : ""}
  ${riskRows ? `<div class="card"><h2>Risk Register</h2><table><thead><tr><th>Risk</th><th>Severity</th><th>Action</th></tr></thead><tbody>${riskRows}</tbody></table></div>` : ""}
  <footer>Parivartan CRM AI Report System &copy; ${new Date().getFullYear()}</footer>
</body></html>`;

  res.setHeader("Content-Type", "text/html");
  res.setHeader("Content-Disposition", `attachment; filename="${report.report_ref}.html"`);
  res.send(html);
};

// ── Route Handler (POST /api/ai-reports/:uuid/export/:format) ─────────────────
const exportReport = async (req, res) => {
  try {
    const { uuid, format } = req.params;
    const report = await loadReport(uuid, req.user.admin_id);

    switch (format.toUpperCase()) {
      case "PDF":   return await exportPDF(report, res);
      case "EXCEL": return await exportExcel(report, res);
      case "CSV":   return exportCSV(report, res);
      case "HTML":  return exportHTML(report, res);
      case "JSON":
        res.setHeader("Content-Disposition", `attachment; filename="${report.report_ref}.json"`);
        return res.json(report.report);
      default:
        return res.status(400).json({ errorCode: "INVALID_FORMAT", message: `Unsupported format: ${format}` });
    }
  } catch (error) {
    res.status(error.statusCode || 500).json({ errorCode: "EXPORT_FAILED", message: error.message });
  }
};

module.exports = { exportReport };
