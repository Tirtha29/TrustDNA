import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import useFilterFacets from '../../hooks/useFilters.js';
import { useShop } from '../../context/ShopContext.jsx';
import { formatPrice, titleCase, toPercent } from '../../utils/format.js';
import './FilterSidebar.css';

// The only numeric facets worth exposing as range filters on the
// landing page (the backend exposes many more ML-internal columns).
const NUMERIC_FACETS = [
  { column: 'selling_price', label: 'Price', format: formatPrice },
  { column: 'discount_pct', label: 'Discount %', suffix: '%' },
  { column: 'trust_score', label: 'Trust Score', suffix: '' },
  { column: 'seller_rating', label: 'Seller Rating', format: (v) => `${toPercent(v)}%` },
  { column: 'on_time_rate', label: 'Delivery (On-time %)', format: (v) => `${toPercent(v)}%` },
];

// Preferred order + labels for categorical facets.
const CATEGORICAL_FACETS = [
  { column: 'category', label: 'Category' },
  { column: 'brand', label: 'Brand' },
  { column: 'gender', label: 'Gender' },
  { column: 'primary_color', label: 'Color' },
  { column: 'sub_category', label: 'Style' },
  { column: 'fit', label: 'Fit' },
  { column: 'occasion', label: 'Occasion' },
  { column: 'season', label: 'Season' },
  { column: 'material', label: 'Material' },
  { column: 'seller_type', label: 'Seller Type' },
  { column: 'trust_grade', label: 'Trust Grade' },
];

function ChevronIcon({ open }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      className={'filter-section__chevron' + (open ? ' filter-section__chevron--open' : '')}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function FilterSection({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="filter-section">
      <button type="button" className="filter-section__head" onClick={() => setOpen((o) => !o)}>
        <span>{title}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} style={{ display: 'flex' }}>
          <ChevronIcon open={open} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            className="filter-section__body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function CategoricalFacet({ column, label, options }) {
  const { activeFilters, toggleCategoricalValue } = useShop();
  const selected = new Set(
    Array.isArray(activeFilters[column]) ? activeFilters[column] : activeFilters[column] ? [activeFilters[column]] : []
  );

  return (
    <FilterSection title={label} defaultOpen={column === 'category' || column === 'brand'}>
      <ul className="filter-options">
        {options.slice(0, 10).map(({ value, count }) => (
          <li key={String(value)} className="filter-options__row">
            <label className="filter-checkbox">
              <input
                type="checkbox"
                checked={selected.has(value)}
                onChange={() => toggleCategoricalValue(column, value)}
              />
              <span className="filter-checkbox__box" />
              <span className="filter-checkbox__label">{titleCase(String(value))}</span>
            </label>
            <span className="filter-options__count">{count}</span>
          </li>
        ))}
      </ul>
    </FilterSection>
  );
}

function RangeFacet({ column, label, range, format, suffix }) {
  const { activeFilters, setNumericRange } = useShop();
  const current = activeFilters[column] || {};
  const [min, setMin] = useState(current.min ?? '');
  const [max, setMax] = useState(current.max ?? '');

  const apply = () => {
    setNumericRange(column, {
      min: min === '' ? undefined : Number(min),
      max: max === '' ? undefined : Number(max),
    });
  };

  const display = format || ((v) => `${v}${suffix ?? ''}`);

  return (
    <FilterSection title={label} defaultOpen={column === 'selling_price'}>
      <p className="range-facet__bounds">
        {display(range.min)} &ndash; {display(range.max)}
      </p>
      <div className="range-facet__inputs">
        <input
          type="number"
          className="range-facet__input"
          placeholder="Min"
          value={min}
          onChange={(e) => setMin(e.target.value)}
          onBlur={apply}
          onKeyDown={(e) => e.key === 'Enter' && apply()}
        />
        <span className="range-facet__sep">&ndash;</span>
        <input
          type="number"
          className="range-facet__input"
          placeholder="Max"
          value={max}
          onChange={(e) => setMax(e.target.value)}
          onBlur={apply}
          onKeyDown={(e) => e.key === 'Enter' && apply()}
        />
      </div>
    </FilterSection>
  );
}

export default function FilterSidebar() {
  const { facets, loading } = useFilterFacets();
  const { activeFilters, activeFilterCount, clearFilters, toggleCategoricalValue, setFilterValue } = useShop();

  const categoricalToRender = useMemo(
    () => CATEGORICAL_FACETS.filter((f) => facets.categorical?.[f.column]?.length > 1),
    [facets.categorical]
  );
  const numericToRender = useMemo(
    () => NUMERIC_FACETS.filter((f) => facets.numeric?.[f.column]),
    [facets.numeric]
  );

  return (
    <aside className="filter-sidebar">
      <div className="filter-sidebar__head">
        <h2>Filters</h2>
        {activeFilterCount > 0 ? (
          <motion.button
            type="button"
            className="filter-sidebar__clear"
            onClick={clearFilters}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            Clear all
          </motion.button>
        ) : null}
      </div>

      {activeFilterCount > 0 ? (
        <div className="filter-chips">
          <AnimatePresence initial={false}>
            {Object.entries(activeFilters).map(([column, value]) => {
              const values = Array.isArray(value) ? value : [value];
              return values.map((v) => (
                <motion.button
                  key={`${column}-${JSON.stringify(v)}`}
                  type="button"
                  className="filter-chip"
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.18 }}
                  onClick={() =>
                    typeof v === 'object' ? setFilterValue(column, undefined) : toggleCategoricalValue(column, v)
                  }
                >
                  {typeof v === 'object' ? `${column.replace(/_/g, ' ')}` : titleCase(String(v))}
                  <span className="filter-chip__x">×</span>
                </motion.button>
              ));
            })}
          </AnimatePresence>
        </div>
      ) : null}

      {loading ? (
        <div className="filter-sidebar__skeleton">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton-line" />
          ))}
        </div>
      ) : (
        <div className="filter-sidebar__sections">
          {categoricalToRender.map(({ column, label }) => (
            <CategoricalFacet key={column} column={column} label={label} options={facets.categorical[column]} />
          ))}
          {numericToRender.map(({ column, label, format, suffix }) => (
            <RangeFacet
              key={column}
              column={column}
              label={label}
              range={facets.numeric[column]}
              format={format}
              suffix={suffix}
            />
          ))}
        </div>
      )}
    </aside>
  );
}
