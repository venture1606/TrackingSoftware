import React, { useState } from "react";
import { Icon } from "@iconify/react";

import { resolveFileUrl } from "../../config/api";

/** Photo slider of the product page: one photo at a time, with dots and arrows when there are more. */
function ProductGallery({ images = [], name = "Product" }) {
  const [selected, setSelected] = useState(0);
  const index = Math.min(selected, Math.max(images.length - 1, 0)); // photos may have been removed

  if (!images.length) {
    return (
      <div className="ProductGallery ProductGalleryEmpty">
        <Icon icon="mdi:image-off-outline" width="48" />
        <span>No photo yet</span>
      </div>
    );
  }

  const step = (by) => setSelected((index + by + images.length) % images.length);

  return (
    <div className="ProductGallery">
      <img src={resolveFileUrl(images[index])} alt={`${name}, ${index + 1} of ${images.length}`} />
      {images.length > 1 && (
        <>
          <button type="button" className="ProductGalleryArrow Prev" aria-label="Previous photo" onClick={() => step(-1)}>
            <Icon icon="mdi:chevron-left" width="28" />
          </button>
          <button type="button" className="ProductGalleryArrow Next" aria-label="Next photo" onClick={() => step(1)}>
            <Icon icon="mdi:chevron-right" width="28" />
          </button>
          <div className="ProductGalleryDots">
            {images.map((url, i) => (
              <button
                key={url}
                type="button"
                className={i === index ? "Active" : ""}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                onClick={() => setSelected(i)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default ProductGallery;
