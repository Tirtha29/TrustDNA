import './TrustBadge.css';

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
      <path d="M12 2l7 3v6c0 5-3.4 8.7-7 10-3.6-1.3-7-5-7-10V5l7-3z" />
    </svg>
  );
}

const TIER_BY_GRADE = {
  A: 'high',
  B: 'mid',
  C: 'low',
  D: 'low',
};

function tierFromScore(score) {
  if (score >= 75) return 'high';
  if (score >= 55) return 'mid';
  return 'low';
}

/** Small pill showing a product's ML-derived trust score / grade. */
export default function TrustBadge({ score, grade, size = 'sm' }) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return null;

  const tier = TIER_BY_GRADE[grade] || tierFromScore(Number(score));

  return (
    <span className={`trust-badge trust-badge--${tier} trust-badge--${size}`} title={`Trust score ${score} (Grade ${grade || '—'})`}>
      <ShieldIcon />
      <span className="trust-badge__score">{Math.round(Number(score))}</span>
      {grade ? <span className="trust-badge__grade">{grade}</span> : null}
    </span>
  );
}
