import { useState } from 'react';
import './CustomerReviews.css';

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
      <path d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.7 7-6.3-3.8L5.7 21l1.7-7L2 9.3l7.1-.7z" />
    </svg>
  );
}

function VerifiedIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
      <path d="M12 2l2.2 1.3 2.6-.4 1 2.4 2.4 1-.4 2.6L21 11l-1.3 2.2.4 2.6-2.4 1-1 2.4-2.6-.4L12 20l-2.2-1.3-2.6.4-1-2.4-2.4-1 .4-2.6L3 11l1.3-2.2-.4-2.6 2.4-1 1-2.4 2.6.4z" />
      <path d="M8.5 12l2.3 2.3L15.5 9" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ThumbsUpIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0l4.5-8a2 2 0 0 1 3.6 1.4L14 9h5a2 2 0 0 1 1.9 2.6l-2.1 7A2 2 0 0 1 16.9 20H10a3 3 0 0 1-3-3" />
    </svg>
  );
}

function authenticityTier(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return null;
  const num = Number(score);
  if (num >= 70) return 'high';
  if (num >= 40) return 'mid';
  return 'low';
}

function AuthenticityBadge({ score, label }) {
  const tier = authenticityTier(score);
  if (tier === null) return null;

  const text = label || (tier === 'high' ? 'Likely Authentic' : tier === 'mid' ? 'Review Flagged' : 'Low Confidence');

  return (
    <span className={`customer-reviews__authenticity customer-reviews__authenticity--${tier}`}>
      {text}
    </span>
  );
}

function ReviewCard({ review }) {
  const rating = Number(review.rating || 0);
  const isVerified = String(review.verified_purchase).toLowerCase() === 'yes' || review.verified_purchase === '1' || review.verified_purchase === 1;

  return (
    <article className="customer-reviews__card">
      <div className="customer-reviews__card-head">
        <span className="customer-reviews__rating-pill">
          {rating.toFixed(1)} <StarIcon />
        </span>
        {isVerified ? (
          <span className="customer-reviews__verified">
            <VerifiedIcon /> Verified Purchase
          </span>
        ) : null}
        <AuthenticityBadge score={review.authenticity_score} label={review.review_label} />
        {review.review_date ? <span className="customer-reviews__date">{review.review_date}</span> : null}
      </div>

      <p className="customer-reviews__text">{review.review_text}</p>

      {review.aspects && review.aspects.length ? (
        <div className="customer-reviews__aspect-tags">
          {review.aspects.map((a, i) => (
            <span
              key={`${a.aspect}-${i}`}
              className={`customer-reviews__aspect-tag customer-reviews__aspect-tag--${String(a.sentiment || '').toLowerCase()}`}
            >
              {a.aspect}
            </span>
          ))}
        </div>
      ) : null}

      <div className="customer-reviews__footer">
        <ThumbsUpIcon />
        <span>{Number(review.helpful_votes || 0).toLocaleString('en-IN')} people found this helpful</span>
      </div>
    </article>
  );
}

const PAGE_SIZE = 6;

export default function CustomerReviews({ reviews, loading, error }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (loading) {
    return (
      <section className="customer-reviews" aria-label="Customer reviews">
        <h2 className="customer-reviews__title">Customer Reviews</h2>
        <p className="customer-reviews__empty">Loading reviews…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="customer-reviews" aria-label="Customer reviews">
        <h2 className="customer-reviews__title">Customer Reviews</h2>
        <p className="customer-reviews__empty">Couldn&rsquo;t load reviews right now.</p>
      </section>
    );
  }

  if (!reviews.length) {
    return (
      <section className="customer-reviews" aria-label="Customer reviews">
        <h2 className="customer-reviews__title">Customer Reviews</h2>
        <p className="customer-reviews__empty">No reviews yet. Be the first to review this product.</p>
      </section>
    );
  }

  const visible = reviews.slice(0, visibleCount);

  return (
    <section className="customer-reviews" aria-label="Customer reviews">
      <h2 className="customer-reviews__title">Customer Reviews</h2>

      <div className="customer-reviews__list">
        {visible.map((review) => (
          <ReviewCard key={review.review_id} review={review} />
        ))}
      </div>

      {visibleCount < reviews.length ? (
        <button
          type="button"
          className="customer-reviews__more"
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
        >
          Show more reviews
        </button>
      ) : null}
    </section>
  );
}
