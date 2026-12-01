import ItemsData from "./ItemsData.json";

/**
 * Flag table cells whose value breaks a rule for one process (ItemsData.ProcessCellHighlights):
 *
 *   "MR/R/002": [
 *     { "field": "OEE",    "op": ">",      "value": 100,    "message": "…" },
 *     { "field": "ACTUAL", "op": ">field", "value": "PLAN", "message": "…" }
 *   ]
 *
 * op ">" / "<" compare with a fixed number; ">field" / "<field" compare with another column of the
 * same row. Non-numeric or empty values are never flagged.
 */
const toNumber = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/[%,\s]/g, ""));
  return Number.isFinite(n) ? n : null;
};

const cellValue = (row, key) => {
  const k = String(key || "").trim().toUpperCase();
  return (row || []).find((c) => String(c?.key || "").trim().toUpperCase() === k)?.value;
};

/** Returns { message } when the cell should be highlighted, otherwise null. */
export const getCellHighlight = (processId, key, row) => {
  const rules = (processId && ItemsData.ProcessCellHighlights?.[processId]) || [];
  const k = String(key || "").trim().toUpperCase();
  for (const rule of rules) {
    if (String(rule.field || "").trim().toUpperCase() !== k) continue;
    const value = toNumber(cellValue(row, key));
    if (value === null) continue;
    const other = String(rule.op || "").endsWith("field")
      ? toNumber(cellValue(row, rule.value))
      : toNumber(rule.value);
    if (other === null) continue;
    const op = String(rule.op || "").replace("field", "");
    if ((op === ">" && value > other) || (op === "<" && value < other)) {
      return { message: rule.message || "Check this value" };
    }
  }
  return null;
};
