import { motion } from 'framer-motion';
import './EmptyState.css';

function BoxIcon() {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8 20l24-10 24 10-24 10-24-10z" />
      <path d="M8 20v24l24 10 24-10V20" />
      <path d="M32 30v24" />
    </svg>
  );
}

/**
 * Reusable empty-state block: icon + title + subtitle + optional action
 * button. Used anywhere a list/search/filter genuinely has zero results,
 * so the app never just shows a blank area.
 */
export default function EmptyState({
  icon = null,
  title = 'Nothing here yet',
  subtitle = null,
  actionLabel = null,
  onAction = null,
}) {
  return (
    <motion.div
      className="empty-state"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <div className="empty-state__icon">{icon || <BoxIcon />}</div>
      <p className="empty-state__title">{title}</p>
      {subtitle ? <p className="empty-state__subtitle">{subtitle}</p> : null}
      {actionLabel && onAction ? (
        <motion.button
          type="button"
          className="empty-state__action"
          onClick={onAction}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          {actionLabel}
        </motion.button>
      ) : null}
    </motion.div>
  );
}
