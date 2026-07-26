import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/layout/Navbar.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import './ComingSoonPage.css';

function ClockIcon() {
  return (
    <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="32" cy="32" r="26" />
      <polyline points="32 18 32 32 44 38" />
    </svg>
  );
}

/**
 * Styled placeholder for routes that aren't built out yet (cart,
 * checkout, wishlist, account, category, plain /products). Presentational
 * only - not a functionality change from the previous plain-text scaffold.
 */
export default function ComingSoonPage({ label }) {
  return (
    <div className="coming-soon-page">
      <Navbar />
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
        <EmptyState
          icon={<ClockIcon />}
          title={`${label} is coming soon`}
          subtitle="We're still building this part of the experience."
          actionLabel={null}
        />
        <div className="coming-soon-page__cta-wrap">
          <Link to="/" className="coming-soon-page__cta">
            Back to Shopping
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
