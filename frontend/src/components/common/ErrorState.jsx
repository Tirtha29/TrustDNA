import { motion } from 'framer-motion';
import './ErrorState.css';

function AlertIcon() {
  return (
    <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="32" cy="32" r="26" />
      <line x1="32" y1="20" x2="32" y2="36" />
      <circle cx="32" cy="44" r="1.5" fill="currentColor" />
    </svg>
  );
}

/**
 * Reusable error-state block for failed API calls / crashed sections.
 * Purely presentational - the retry button either calls the provided
 * `onRetry` (e.g. a hook's refetch) or, if none is given, reloads the
 * page, so it always offers a way forward without touching app logic.
 */
export default function ErrorState({
  title = 'Something went wrong',
  subtitle = "We couldn't load this. Please try again.",
  onRetry = null,
}) {
  const handleRetry = () => {
    if (onRetry) onRetry();
    else window.location.reload();
  };

  return (
    <motion.div
      className="error-state"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <div className="error-state__icon">
        <AlertIcon />
      </div>
      <p className="error-state__title">{title}</p>
      <p className="error-state__subtitle">{subtitle}</p>
      <motion.button
        type="button"
        className="error-state__action"
        onClick={handleRetry}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        Try Again
      </motion.button>
    </motion.div>
  );
}
