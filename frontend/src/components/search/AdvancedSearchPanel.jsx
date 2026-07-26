import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useShop } from '../../context/ShopContext.jsx';
import useFilterFacets from '../../hooks/useFilters.js';
import { titleCase } from '../../utils/format.js';
import { notify } from '../../utils/toast.js';
import './AdvancedSearchPanel.css';

function SlidersIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="9" cy="6" r="2" fill="#fff" />
      <circle cx="15" cy="12" r="2" fill="#fff" />
      <circle cx="7" cy="18" r="2" fill="#fff" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

const EMPTY_FIELDS = { name: '', brand: '', category: '', color: '', material: '' };

/**
 * Reusable structured-search panel: Product Name, Brand, Category, Color,
 * Material. Populates its dropdown options dynamically from the live
 * /filters facets and, on submit, drives results entirely through the
 * backend /search/advanced API via ShopContext.applyAdvancedSearch.
 */
export default function AdvancedSearchPanel() {
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const { facets } = useFilterFacets();
  const { applyAdvancedSearch, isAdvancedSearchActive, advancedSearch } = useShop();
  const navigate = useNavigate();
  const location = useLocation();

  // Keep the form in sync if advanced search was cleared elsewhere.
  useEffect(() => {
    if (!isAdvancedSearchActive) setFields(EMPTY_FIELDS);
  }, [isAdvancedSearchActive]);

  const brandOptions = facets.categorical?.brand || [];
  const categoryOptions = facets.categorical?.category || [];
  const colorOptions = facets.categorical?.primary_color || [];
  const materialOptions = facets.categorical?.material || [];

  const hasAnyField = useMemo(
    () => Object.values(fields).some((v) => v && v.trim()),
    [fields]
  );

  const updateField = (key) => (e) => setFields((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!hasAnyField) return;
    applyAdvancedSearch(fields);
    setOpen(false);
    notify.success('Advanced search applied');
    if (location.pathname !== '/') navigate('/');
  };

  const handleReset = () => {
    setFields(EMPTY_FIELDS);
    if (isAdvancedSearchActive) applyAdvancedSearch(EMPTY_FIELDS);
  };

  return (
    <div className="adv-search">
      <motion.button
        type="button"
        className={'adv-search__trigger' + (isAdvancedSearchActive ? ' adv-search__trigger--active' : '')}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        <SlidersIcon />
        <span>Advanced Search</span>
        {isAdvancedSearchActive ? (
          <motion.span
            className="adv-search__trigger-dot"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          />
        ) : null}
      </motion.button>

      <AnimatePresence>
        {open ? (
          <>
            <motion.div
              className="adv-search__backdrop"
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            />
            <motion.form
              className="adv-search__panel"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            >
              <div className="adv-search__head">
                <span className="adv-search__title">Advanced Search</span>
                <button
                  type="button"
                  className="adv-search__close"
                  onClick={() => setOpen(false)}
                  aria-label="Close advanced search"
                >
                  <CloseIcon />
                </button>
              </div>

              <div className="adv-search__field">
                <label className="adv-search__label" htmlFor="adv-search-name">
                  Product Name
                </label>
                <input
                  id="adv-search-name"
                  type="text"
                  className="adv-search__input"
                  placeholder="e.g. printed cotton kurta"
                  value={fields.name}
                  onChange={updateField('name')}
                />
              </div>

              <div className="adv-search__field">
                <label className="adv-search__label" htmlFor="adv-search-brand">
                  Brand
                </label>
                <select
                  id="adv-search-brand"
                  className="adv-search__select"
                  value={fields.brand}
                  onChange={updateField('brand')}
                >
                  <option value="">Any brand</option>
                  {brandOptions.map(({ value }) => (
                    <option key={String(value)} value={value}>
                      {titleCase(String(value))}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adv-search__field">
                <label className="adv-search__label" htmlFor="adv-search-category">
                  Category
                </label>
                <select
                  id="adv-search-category"
                  className="adv-search__select"
                  value={fields.category}
                  onChange={updateField('category')}
                >
                  <option value="">Any category</option>
                  {categoryOptions.map(({ value }) => (
                    <option key={String(value)} value={value}>
                      {titleCase(String(value))}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adv-search__field">
                <label className="adv-search__label" htmlFor="adv-search-color">
                  Color
                </label>
                <select
                  id="adv-search-color"
                  className="adv-search__select"
                  value={fields.color}
                  onChange={updateField('color')}
                >
                  <option value="">Any color</option>
                  {colorOptions.map(({ value }) => (
                    <option key={String(value)} value={value}>
                      {titleCase(String(value))}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adv-search__field">
                <label className="adv-search__label" htmlFor="adv-search-material">
                  Material
                </label>
                <select
                  id="adv-search-material"
                  className="adv-search__select"
                  value={fields.material}
                  onChange={updateField('material')}
                >
                  <option value="">Any material</option>
                  {materialOptions.map(({ value }) => (
                    <option key={String(value)} value={value}>
                      {titleCase(String(value))}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adv-search__actions">
                <motion.button
                  type="submit"
                  className="adv-search__submit"
                  disabled={!hasAnyField}
                  whileHover={hasAnyField ? { scale: 1.02 } : {}}
                  whileTap={hasAnyField ? { scale: 0.97 } : {}}
                >
                  Search
                </motion.button>
                <motion.button
                  type="button"
                  className="adv-search__reset"
                  onClick={handleReset}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                >
                  Reset
                </motion.button>
              </div>
            </motion.form>
          </>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
