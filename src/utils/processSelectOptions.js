import ItemsData from "./ItemsData.json";

/**
 * Process-scoped dropdowns.
 *
 * SelectOptionsArray is matched by header name across the whole app, so a header such as
 * "DEPARTMENT" (also used — as free text — by Employee History, Revision Control, Quality
 * Audits, Certificate Renewal …) cannot become a dropdown everywhere. ItemsData.ProcessSelectOptions
 * lists dropdowns that apply to ONE process only:
 *
 *   "ProcessSelectOptions": {
 *     "MR/R/005A": { "DEPARTMENT": "@DepartmentsListName" },
 *     "MR/R/002":  { "MACHINE NAME": { "source": "@select:__MACHINE_NAMES", "others": true } }
 *   }
 *
 * A value is one of:
 *  - an array of options                       (fixed list, no "Others")
 *  - "@<ItemsData key>"                         (fixed list from ItemsData, no "Others")
 *  - { source, others }                         source is any of the above, or "@select:<key>" to
 *                                               use a live list from the server (/search), e.g.
 *                                               "__MACHINE_NAMES"; others: true keeps "Others"
 */
const resolveOptions = (spec, baseOptions = []) => {
  if (Array.isArray(spec)) return spec;
  if (typeof spec === "string" && spec.startsWith("@select:")) {
    const key = spec.slice("@select:".length).trim().toLowerCase();
    const entry = (baseOptions || []).find((o) => String(o.key || "").trim().toLowerCase() === key);
    return Array.isArray(entry?.value) ? entry.value : [];
  }
  if (typeof spec === "string" && spec.startsWith("@")) {
    const list = ItemsData[spec.slice(1)];
    return Array.isArray(list) ? list : [];
  }
  if (spec && typeof spec === "object") return resolveOptions(spec.source, baseOptions);
  return [];
};

const allowsOthers = (spec) => !!(spec && typeof spec === "object" && !Array.isArray(spec) && spec.others);

const scopedSpecs = (processId) =>
  Object.entries((processId && ItemsData.ProcessSelectOptions?.[processId]) || {});

/** The process's own dropdowns as SelectOptionsArray entries ([{ key, value: [...] }]). */
export const getProcessSelectOptions = (processId, baseOptions = []) =>
  scopedSpecs(processId).map(([key, spec]) => ({
    key,
    value: [...resolveOptions(spec, baseOptions)],
  }));

/**
 * Returns SelectOptionsArray with this process's own dropdowns first (lookups use .find(),
 * so the first entry for a key wins) and any global entry for the same key removed.
 */
export const withProcessSelectOptions = (baseOptions = [], processId) => {
  const scoped = getProcessSelectOptions(processId, baseOptions);
  if (!scoped.length) return baseOptions;
  const scopedKeys = new Set(scoped.map((o) => o.key.trim().toLowerCase()));
  return [
    ...scoped,
    ...(baseOptions || []).filter((o) => !scopedKeys.has(String(o.key || "").trim().toLowerCase())),
  ];
};

/**
 * Where a value typed with "Others" should be remembered in the global SelectOptionsArray:
 *  - process dropdown with an "@select:<key>" source → that source key (e.g. "__MACHINE_NAMES")
 *  - other process dropdowns (fixed lists)            → null (don't store)
 *  - ordinary global dropdown                         → the column name itself (unchanged behaviour)
 * Storing a process dropdown under its column name would create a global dropdown and leak it
 * into other processes that have a column with the same name.
 */
export const optionStoreKey = (processId, key) => {
  const k = String(key || "").trim().toLowerCase();
  const hit = scopedSpecs(processId).find(([name]) => name.trim().toLowerCase() === k);
  if (!hit) return key;
  const spec = hit[1];
  const source = spec && typeof spec === "object" && !Array.isArray(spec) ? spec.source : spec;
  return typeof source === "string" && source.startsWith("@select:")
    ? source.slice("@select:".length).trim()
    : null;
};

/**
 * True when `key` is a FIXED-list dropdown defined only for this process — those hide "Others".
 * Process dropdowns declared with { others: true } (e.g. Production Report machines) keep it.
 */
export const isProcessSelectField = (processId, key) => {
  const k = String(key || "").trim().toLowerCase();
  const hit = scopedSpecs(processId).find(([name]) => name.trim().toLowerCase() === k);
  return !!hit && !allowsOthers(hit[1]);
};
