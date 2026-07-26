import './ReviewSummary.css';

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
      <path d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.7 7-6.3-3.8L5.7 21l1.7-7L2 9.3l7.1-.7z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

export default function ReviewSummary({ summary, aspects, pros, cons, loading }) {
  const rating = Number(summary?.weighted_rating ?? summary?.avg_rating ?? 0);
  const reviewCount = Number(summary?.review_count ?? 0);
  const authenticity = summary?.avg_review_authenticity;

  if (loading) {
    return (
      <section className="review-summary review-summary--loading" aria-label="Review summary">
        <div className="review-summary__skeleton" />
      </section>
    );
  }

  if (!summary && aspects.length === 0) {
    return (
      <section className="review-summary" aria-label="Review summary">
        <h2 className="review-summary__title">Review Summary</h2>
        <p className="review-summary__empty">No reviews yet for this product.</p>
      </section>
    );
  }

  return (
    <section className="review-summary" aria-label="Review summary">
      <h2 className="review-summary__title">Review Summary</h2>

      {summary?.summary_text ? (
        <p className="review-summary__narrative">{summary.summary_text}</p>
      ) : null}

      <div className="review-summary__headline">
        <div className="review-summary__rating-pill">
          {rating.toFixed(1)} <StarIcon />
        </div>
        <div>
          <p className="review-summary__count">
            {reviewCount.toLocaleString('en-IN')} review{reviewCount === 1 ? '' : 's'}
          </p>
          {authenticity !== undefined && authenticity !== null ? (
            <p className="review-summary__authenticity">{Math.round(authenticity)}% average review authenticity</p>
          ) : null}
        </div>
      </div>

      {aspects.length ? (
        <div className="review-summary__aspects">
          {aspects.map((a) => (
            <div className="review-summary__aspect" key={a.aspect}>
              <span className="review-summary__aspect-name">{a.aspect}</span>
              <div className="review-summary__aspect-track">
                <div
                  className={`review-summary__aspect-fill review-summary__aspect-fill--${a.sentimentTier}`}
                  style={{ width: `${Math.min(100, Math.max(0, (a.avgScore / 5) * 100))}%` }}
                />
              </div>
              <span className="review-summary__aspect-score">{a.avgScore.toFixed(1)}</span>
            </div>
          ))}
        </div>
      ) : null}

      {pros.length || cons.length ? (
        <div className="review-summary__pros-cons">
          {pros.length ? (
            <div className="review-summary__pc-col">
              <p className="review-summary__pc-title review-summary__pc-title--pros">Pros</p>
              <ul>
                {pros.map((a) => (
                  <li key={a.aspect}>
                    <CheckIcon /> {a.aspect}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {cons.length ? (
            <div className="review-summary__pc-col">
              <p className="review-summary__pc-title review-summary__pc-title--cons">Cons</p>
              <ul>
                {cons.map((a) => (
                  <li key={a.aspect}>
                    <XIcon /> {a.aspect}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
