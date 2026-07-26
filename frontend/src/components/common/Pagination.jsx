import { motion } from 'framer-motion';
import './Pagination.css';

function buildPageList(current, total) {
  const pages = new Set([1, total, current, current - 1, current + 1]);
  return Array.from(pages)
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
}

export default function Pagination({ page, totalPages, onPageChange, disabled }) {
  if (totalPages <= 1) return null;

  const pageList = buildPageList(page, totalPages);

  return (
    <nav className="pagination" aria-label="Product pages">
      <motion.button
        type="button"
        className="pagination__nav"
        onClick={() => onPageChange(page - 1)}
        disabled={disabled || page <= 1}
        whileHover={!disabled && page > 1 ? { scale: 1.05 } : {}}
        whileTap={!disabled && page > 1 ? { scale: 0.95 } : {}}
      >
        Prev
      </motion.button>

      {pageList.map((p, i) => {
        const prev = pageList[i - 1];
        const showGap = prev !== undefined && p - prev > 1;
        return (
          <span key={p} className="pagination__group">
            {showGap ? <span className="pagination__ellipsis">…</span> : null}
            <motion.button
              type="button"
              className={'pagination__page' + (p === page ? ' pagination__page--active' : '')}
              onClick={() => onPageChange(p)}
              disabled={disabled}
              aria-current={p === page ? 'page' : undefined}
              whileHover={!disabled ? { scale: 1.08 } : {}}
              whileTap={!disabled ? { scale: 0.92 } : {}}
            >
              {p}
            </motion.button>
          </span>
        );
      })}

      <motion.button
        type="button"
        className="pagination__nav"
        onClick={() => onPageChange(page + 1)}
        disabled={disabled || page >= totalPages}
        whileHover={!disabled && page < totalPages ? { scale: 1.05 } : {}}
        whileTap={!disabled && page < totalPages ? { scale: 0.95 } : {}}
      >
        Next
      </motion.button>
    </nav>
  );
}
