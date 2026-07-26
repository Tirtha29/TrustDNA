import { motion } from 'framer-motion';
import './PageLoader.css';

/**
 * Full-viewport loading state shown while a lazy-loaded route chunk is
 * being fetched (see AppRouter's <Suspense>). Purely presentational.
 */
export default function PageLoader() {
  return (
    <div className="page-loader">
      <motion.div
        className="page-loader__mark"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <span className="page-loader__logo-mark">Trust</span>
        <span className="page-loader__logo-dna">DNA</span>
      </motion.div>
      <div className="page-loader__bar">
        <motion.div
          className="page-loader__bar-fill"
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    </div>
  );
}
