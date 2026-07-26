import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import useCategories from '../../hooks/useCategories.js';
import { useShop } from '../../context/ShopContext.jsx';
import SearchBar from '../search/SearchBar.jsx';
import AdvancedSearchPanel from '../search/AdvancedSearchPanel.jsx';
import './Navbar.css';

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 21s-6.7-4.3-9.3-8.1C1 10.2 1.6 6.6 4.6 5c2.4-1.3 5.1-.4 6.6 1.7l.8 1.1.8-1.1C14.3 4.6 17 3.7 19.4 5c3 1.6 3.6 5.2 1.9 7.9C18.7 16.7 12 21 12 21z" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M6 8h12l-1 12H7L6 8z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20c1.6-3.6 5-5.5 7.5-5.5s5.9 1.9 7.5 5.5" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export default function Navbar() {
  const { categories } = useCategories();
  const { selectCategory, activeFilters } = useShop();
  const [openSlug, setOpenSlug] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Scroll-aware elevation: a subtle deepened shadow once the page has
  // scrolled past the top, so the sticky navbar reads as "lifted".
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleSelectCategory = (name) => {
    selectCategory(name);
    setMobileOpen(false);
  };

  return (
    <header className={'navbar' + (scrolled ? ' navbar--scrolled' : '')}>
      <div className="navbar__inner">
        <button
          type="button"
          className="navbar__menu-btn"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <MenuIcon />
        </button>

        <a
          className="navbar__logo"
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            selectCategory(null);
          }}
        >
          <span className="navbar__logo-mark">Trust</span>
          <span className="navbar__logo-dna">DNA</span>
        </a>

        <nav className="navbar__categories" aria-label="Categories">
          {categories.map((cat) => (
            <div
              key={cat.slug}
              className="navbar__cat"
              onMouseEnter={() => setOpenSlug(cat.slug)}
              onMouseLeave={() => setOpenSlug((s) => (s === cat.slug ? null : s))}
            >
              <button
                type="button"
                className={
                  'navbar__cat-btn' + (activeFilters.category === cat.name ? ' navbar__cat-btn--active' : '')
                }
                onClick={() => selectCategory(cat.name)}
              >
                {cat.name}
              </button>

              {cat.subCategories?.length ? (
                <div className={'navbar__mega' + (openSlug === cat.slug ? ' navbar__mega--open' : '')}>
                  <p className="navbar__mega-title">Shop {cat.name}</p>
                  <ul className="navbar__mega-list">
                    {cat.subCategories.map((sub) => (
                      <li key={sub.name}>
                        <button
                          type="button"
                          className="navbar__mega-item"
                          onClick={() => selectCategory(cat.name)}
                        >
                          {sub.name}
                          <span className="navbar__mega-count">{sub.productCount.toLocaleString('en-IN')}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ))}
        </nav>

        <div className="navbar__search">
          <SearchBar />
        </div>

        <AdvancedSearchPanel />

        <div className="navbar__actions">
          <button type="button" className="navbar__action">
            <UserIcon />
            <span>Profile</span>
          </button>
          <button type="button" className="navbar__action">
            <HeartIcon />
            <span>Wishlist</span>
          </button>
          <button type="button" className="navbar__action">
            <BagIcon />
            <span>Bag</span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.div
              className="navbar__mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              className="navbar__mobile-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            >
              <div className="navbar__mobile-head">
                <span className="navbar__logo">
                  <span className="navbar__logo-mark">Trust</span>
                  <span className="navbar__logo-dna">DNA</span>
                </span>
                <button type="button" className="navbar__mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <CloseIcon />
                </button>
              </div>

              <div className="navbar__mobile-search">
                <SearchBar />
              </div>

              <ul className="navbar__mobile-list">
                {categories.map((cat) => (
                  <li key={cat.slug}>
                    <button type="button" onClick={() => handleSelectCategory(cat.name)}>
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
