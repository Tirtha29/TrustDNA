import { useState } from 'react';
import { resolveImageUrl, placeholderImage } from '../../utils/image.js';
import './ImageGallery.css';

export default function ImageGallery({ product }) {
  const files = product?.images && product.images.length ? product.images : [null];
  const [activeIndex, setActiveIndex] = useState(0);
  const [erroredIndexes, setErroredIndexes] = useState(() => new Set());

  const safeIndex = Math.min(activeIndex, files.length - 1);
  const activeFile = files[safeIndex];

  const srcFor = (file, index) =>
    erroredIndexes.has(index) || !file ? placeholderImage(product) : resolveImageUrl(file);

  const markErrored = (index) =>
    setErroredIndexes((prev) => {
      const next = new Set(prev);
      next.add(index);
      return next;
    });

  return (
    <div className="image-gallery">
      <div className="image-gallery__main">
        <img
          key={safeIndex}
          src={srcFor(activeFile, safeIndex)}
          alt={`${product?.brand || 'Product'} - view ${safeIndex + 1}`}
          onError={() => markErrored(safeIndex)}
        />
      </div>

      {files.length > 1 ? (
        <div className="image-gallery__thumbs" role="tablist" aria-label="Product images">
          {files.map((file, index) => (
            <button
              key={file || index}
              type="button"
              role="tab"
              aria-selected={index === safeIndex}
              className={'image-gallery__thumb' + (index === safeIndex ? ' image-gallery__thumb--active' : '')}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => setActiveIndex(index)}
            >
              <img src={srcFor(file, index)} alt="" onError={() => markErrored(index)} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
