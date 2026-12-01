import ItemsData from "./ItemsData.json";

/**
 * Autofill / narrowing groups for ONE process (ItemsData.ProcessGroups), checked before the global
 * mapping below — e.g. Production Report's PART NO ↔ PART NAME must not change Products' PART NO.
 */
const processGroupFor = (key, processId) =>
  (processId && ItemsData.ProcessGroups?.[processId]?.[key]) || "";

export const groupItemsHelper = (key, processId = null) => {
  const scoped = processGroupFor(key, processId);
  if (scoped) return scoped;
  switch (key) {
    case "PART-NO":
    case "PART-NAME":
    case "TYPE":
    case "MATERIAL":
      return "groupOfItems";
    // case "ITEM-NAME":
    // case "GRADE":
    //   return "groupOfItemList";
    case "VENDOR-NAME":
    case "VENDOR NAME":
      return "groupOfVendorList";
    case "CUSTOMER-NAME":
    case "CUSTOMER NAME":
      return "groupOfCustomerList";
    default:
      return "";
  }
};

export const findAutoFillData = (groupItem, key, value, processId = null) => {
  const listName = groupItemsHelper(key, processId);
  if (!listName || !groupItem || !groupItem[listName]) return null;

  const list = groupItem[listName];
  if (!Array.isArray(list)) return null;

  const searchValue = value?.toString().trim().toLowerCase();
  if (!searchValue) return null;

  const flattenedList = list.flat();

  // Process groups (e.g. one PART NO used with several PART NAMEs): fill the other fields only
  // when exactly one pair matches — otherwise the narrowed dropdown lets the user choose.
  if (processGroupFor(key, processId)) {
    const matches = flattenedList.filter(
      (item) => item?.[key]?.toString().trim().toLowerCase() === searchValue,
    );
    return matches.length === 1 ? matches[0] : null;
  }

  for (const item of flattenedList) {
    const itemValue = item?.[key]?.toString().trim().toLowerCase();
    if (itemValue === searchValue) {
      return item;
    }
  }
  return null;
};

/**
 * Filters and merges options based on groupItem and current form state.
 */
export const getFilteredOptions = (
  groupItem,
  formData,
  targetKey,
  defaultOptions = [],
  processId = null,
) => {
  const listName = groupItemsHelper(targetKey, processId);
  if (!listName || !groupItem || !groupItem[listName]) return defaultOptions;

  const list = groupItem[listName];
  const flattenedList = Array.isArray(list) ? list.flat() : [];

  // Find other fields in the same group that already have a value selected
  const relatedFields = formData.filter(
    (f) =>
      f.key !== targetKey &&
      groupItemsHelper(f.key, processId) === listName &&
      f.value &&
      f.value !== "" &&
      f.value !== "others",
  );

  // If no related fields are selected, show everything (Default + All from Group)
  if (relatedFields.length === 0) {
    const allGroupOptions = new Set();
    flattenedList.forEach((item) => {
      if (item && item[targetKey]) {
        allGroupOptions.add(item[targetKey]);
      }
    });
    const combined = Array.from(
      new Set([...defaultOptions, ...allGroupOptions]),
    );
    return combined.length > 0 ? combined : defaultOptions;
  }

  // If there ARE related fields, filter strictly based on group data
  const filteredList = flattenedList.filter((item) => {
    return relatedFields.every((field) => {
      const itemVal = item[field.key]?.toString().toLowerCase().trim();
      const formVal = field.value?.toString().toLowerCase().trim();
      return itemVal === formVal;
    });
  });

  const groupOptions = new Set();
  filteredList.forEach((item) => {
    if (item && item[targetKey]) {
      groupOptions.add(item[targetKey]);
    }
  });

  const groupOptionsArray = Array.from(groupOptions);

  // Return ONLY matched options from the group data to ensure strict filtering
  if (groupOptionsArray.length > 0) {
    return groupOptionsArray;
  }

  // Fallback to default options ONLY if no matches were found in group data at all
  return defaultOptions;
};
