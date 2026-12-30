import * as XLSX from "xlsx";
import { calcCalculatedMinutes, getCalculatedTime } from "./timeRounding";

/**
 * Formats a Date into 12-hour time with seconds, e.g. "12:00:00 PM" / "4:00:00 PM".
 */
function formatExcelTime(date) {
  if (!date || isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

/**
 * Normalizes an employee code: numeric strings become numbers so Excel aligns
 * them cleanly, while alphanumeric codes (e.g. "WS-1234") remain strings.
 */
function normalizeEmployeeCode(code) {
  if (code === undefined || code === null) return "";
  const trimmed = String(code).trim();
  if (!trimmed) return "";
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

/**
 * Exports attendance records to an .xlsx file matching the exact column layout:
 * Date | Employee Code | Employee Name | Name of Branch | Clock in | Clock Out | Total Hours
 */
export function exportAttendanceExcel({
  records = [],
  staffList = [],
  restaurantsMap = {},
  filenamePrefix = "Attendance_Report",
}) {
  const staffMap = {};
  staffList.forEach((s) => {
    staffMap[s.id] = s;
  });

  const sorted = [...records].sort((a, b) => {
    const da = getCalculatedTime(a.clock_in)?.getTime() || 0;
    const db = getCalculatedTime(b.clock_in)?.getTime() || 0;
    return db - da;
  });

  const rows = sorted.map((rec) => {
    const staff = staffMap[rec.staff_id] || {};
    const cin = getCalculatedTime(rec.clock_in);
    const cout = getCalculatedTime(rec.clock_out);

    const restId = rec.restaurant_id || staff.restaurant_id || staff.created_by || "";
    const branchName =
      (restId ? restaurantsMap[String(restId)] : null) ||
      staff.restaurant_name ||
      rec.restaurant_name ||
      "";

    const mins = cin && cout ? calcCalculatedMinutes(cin, cout) : 0;
    const totalHours = cin && cout ? Number((mins / 60).toFixed(2)) : "";

    return {
      Date: cin ? cin.toLocaleDateString("en-GB") : "",
      "Employee Code": normalizeEmployeeCode(
        staff.employee_id || rec.employee_id || ""
      ),
      "Employee Name":
        staff.full_name || rec.staff_name || rec.full_name || "Unknown",
      "Name of Branch": branchName,
      "Clock in": formatExcelTime(cin),
      "Clock Out": formatExcelTime(cout),
      "Total Hours": totalHours,
    };
  });

  const headers = [
    "Date",
    "Employee Code",
    "Employee Name",
    "Name of Branch",
    "Clock in",
    "Clock Out",
    "Total Hours",
  ];

  const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });
  worksheet["!cols"] = [
    { wch: 14 }, // Date
    { wch: 16 }, // Employee Code
    { wch: 24 }, // Employee Name
    { wch: 22 }, // Name of Branch
    { wch: 15 }, // Clock in
    { wch: 15 }, // Clock Out
    { wch: 14 }, // Total Hours
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${filenamePrefix}_${stamp}.xlsx`);
}
