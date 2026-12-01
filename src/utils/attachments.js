import ItemsData from "./ItemsData.json";

/**
 * Upload columns that also accept PDF documents (ItemsData.AttachmentFields), e.g. REPORT ATTACHMENT.
 * Other upload columns (UPLOAD, BEFORE, AFTER …) stay images-only. The server allows jpg / png / pdf.
 */
const DOCUMENT_FIELDS = new Set(
  (ItemsData.AttachmentFields || []).map((k) => String(k).trim().toUpperCase()),
);

export const isDocumentField = (key) => DOCUMENT_FIELDS.has(String(key || "").trim().toUpperCase());

/** `accept` attribute for a file input of this column */
export const fileAcceptFor = (key) => (isDocumentField(key) ? "image/*,application/pdf" : "image/*");

/**
 * True when a cell value is a PDF: a File / { file } just picked, or a stored path / URL ending in .pdf.
 */
export const isPdfFile = (value) => {
  if (!value) return false;
  const file = value instanceof File ? value : value?.file instanceof File ? value.file : null;
  if (file) return file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  const url = typeof value === "string" ? value : value?.previewUrl || "";
  return /\.pdf($|[?#])/i.test(String(url));
};

/** Display name for a picked / stored file */
export const fileLabel = (value) => {
  const file = value instanceof File ? value : value?.file instanceof File ? value.file : null;
  if (file) return file.name;
  const url = typeof value === "string" ? value : "";
  return url.split(/[\\/]/).pop()?.split(/[?#]/)[0] || "file";
};
