import './SizeSelector.css';

// The dataset has no per-product size column, so a standard static size
// run is shown here (consistent with buildProductTitle in utils/format.js
// also being a deterministic stand-in where the pipeline has no
// dedicated field yet).
const STATIC_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export default function SizeSelector({ selectedSize, onSelect }) {
  return (
    <div className="size-selector">
      <p className="size-selector__label">Select Size</p>
      <div className="size-selector__options">
        {STATIC_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            className={'size-selector__option' + (selectedSize === size ? ' size-selector__option--active' : '')}
            onClick={() => onSelect(size)}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );
}
