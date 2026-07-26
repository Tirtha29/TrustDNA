import { useState } from 'react';
import { useShop } from '../../context/ShopContext.jsx';
import './SearchBar.css';

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export default function SearchBar() {
  const { searchQuery, setSearchQuery } = useShop();
  const [draft, setDraft] = useState(searchQuery);

  const commit = (val) => setSearchQuery(val);

  const handleChange = (e) => {
    const val = e.target.value;
    setDraft(val);
    commit(val);
  };

  const handleClear = () => {
    setDraft('');
    commit('');
  };

  return (
    <form className="search-bar" role="search" onSubmit={(e) => e.preventDefault()}>
      <span className="search-bar__icon">
        <SearchIcon />
      </span>
      <input
        type="text"
        className="search-bar__input"
        placeholder="Search for products, brands and more"
        value={draft}
        onChange={handleChange}
        aria-label="Search products"
      />
      {draft ? (
        <button
          type="button"
          className="search-bar__clear"
          onClick={handleClear}
          aria-label="Clear search"
        >
          <ClearIcon />
        </button>
      ) : null}
    </form>
  );
}
