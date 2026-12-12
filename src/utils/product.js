/** Specification rows of a product, in display order (Model / Part No is shown separately). */
export const PRODUCT_SPECS = [
  { key: "series", label: "Series" },
  { key: "standard", label: "Standard" },
  { key: "portSize", label: "Port Size" },
  { key: "bodySize", label: "Body Size" },
  { key: "material", label: "Material" },
  { key: "operatingPressure", label: "Operating Pressure" },
  { key: "pressureDrop", label: "Pressure Drop" },
  { key: "ratedFlow", label: "Rated Flow" },
  { key: "sealingMaterial", label: "Sealing Material" },
  { key: "suggestedFlow", label: "Suggested Flow" },
  { key: "temperature", label: "Temperature" },
];

/** Values match the enums in server/models/product.js */
export const PRODUCT_STATUSES = [
  { value: "waiting for order", label: "Waiting for order" },
  { value: "order confirm", label: "Order confirm" },
  { value: "under progress", label: "Under progress" },
  { value: "supplied to customer", label: "Supplied to customer" },
];

export const STOCK_OPTIONS = [
  { value: "in stock", label: "In stock" },
  { value: "out of stock", label: "Out of stock" },
];

/** Same limit as MAX_IMAGES in server/controllers/productController.js */
export const MAX_PRODUCT_IMAGES = 5;

/** Saved photos; products from before the slider only have the single `image`. */
export const getProductImages = (product) => {
  if (product?.images?.length) return product.images;
  return product?.image ? [product.image] : [];
};
