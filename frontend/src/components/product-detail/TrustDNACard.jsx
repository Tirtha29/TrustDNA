import { deriveTrustMetrics, generateTrustReasons, tierFromGradeOrScore } from '../../utils/trustInsights.js';
import './TrustDNACard.css';

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
      <path d="M12 2l7 3v6c0 5-3.4 8.7-7 10-3.6-1.3-7-5-7-10V5l7-3z" />
    </svg>
  );
}

function MetricBar({ label, pct }) {
  if (pct === null || pct === undefined) return null;
  const tier = pct >= 75 ? 'high' : pct >= 55 ? 'mid' : 'low';

  return (
    <div className="trust-card__metric">
      <div className="trust-card__metric-head">
        <span>{label}</span>
        <span className="trust-card__metric-value">{pct}%</span>
      </div>
      <div className="trust-card__metric-track">
        <div className={`trust-card__metric-fill trust-card__metric-fill--${tier}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function TrustDNACard({ product, trust }) {
  if (!product) return null;

  const metrics = deriveTrustMetrics(product, trust || {});
  const reasons = generateTrustReasons(product, trust || {});
  const tier = tierFromGradeOrScore(metrics.trustGrade, metrics.trustScore);

  const scoreDisplay =
    metrics.trustScore === null || metrics.trustScore === undefined
      ? '—'
      : Math.round(Number(metrics.trustScore));

  return (
    <section className="trust-card" aria-labelledby="trustdna-heading">
      <header className="trust-card__header">
        <div className={`trust-card__score trust-card__score--${tier}`}>
          <ShieldIcon />
          <span className="trust-card__score-value">{scoreDisplay}</span>
        </div>
        <div>
          <h2 id="trustdna-heading" className="trust-card__title">TrustDNA Score</h2>
          <p className="trust-card__subtitle">
            Out of 100
            {metrics.trustGrade ? (
              <>
                {' '}· Grade <strong className={`trust-card__grade trust-card__grade--${tier}`}>{metrics.trustGrade}</strong>
              </>
            ) : null}
          </p>
        </div>
      </header>

      <div className="trust-card__metrics">
        <MetricBar label="Seller Reliability" pct={metrics.sellerReliabilityPct} />
        <MetricBar label="Review Confidence" pct={metrics.reviewConfidencePct} />
        <MetricBar label="Delivery Reliability" pct={metrics.deliveryReliabilityPct} />
        <MetricBar label="Product Quality" pct={metrics.productQualityPct} />
      </div>

      {reasons.length ? (
        <div className="trust-card__reason">
          <p className="trust-card__reason-title">Why this score?</p>
          <ul className="trust-card__reason-list">
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
