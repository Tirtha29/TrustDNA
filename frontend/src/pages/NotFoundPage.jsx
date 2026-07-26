import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/layout/Navbar.jsx';
import './NotFoundPage.css';

export default function NotFoundPage() {
  return (
    <div className="not-found-page">
      <Navbar />
      <motion.div
        className="not-found-page__body"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <motion.p
          className="not-found-page__code"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut', delay: 0.05 }}
        >
          404
        </motion.p>
        <h1 className="not-found-page__title">Page not found</h1>
        <p className="not-found-page__subtitle">
          The page you&rsquo;re looking for doesn&rsquo;t exist or may have moved.
        </p>
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          <Link to="/" className="not-found-page__cta">
            Back to Shopping
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}
