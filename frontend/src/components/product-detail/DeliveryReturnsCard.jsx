import { deriveTrustMetrics } from '../../utils/trustInsights.js';
import { formatDeliveryEstimate } from '../../utils/format.js';
import './DeliveryReturnsCard.css';

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="1" y="7" width="13" height="10" rx="1" />
      <path d="M14 10h4l3 3v4h-7z" />
      <circle cx="6" cy="19" r="1.6" />
      <circle cx="17.5" cy="19" r="1.6" />
    </svg>
  );
}

function ReturnIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}

function statTier(pct, { lowerIsBetter = false } = {}) {
  if (pct === null || pct === undefined) return 'mid';
  if (lowerIsBetter) {
    if (pct <= 8) return 'high';
    if (pct <= 18) return 'mid';
    return 'low';
  }
  if (pct >= 75) return 'high';
  if (pct >= 55) return 'mid';
  return 'low';
}

function Stat({ icon, label, value, sub, tier }) {
  return (
    <div className="delivery-returns-card__stat">
      <div className={`delivery-returns-card__stat-icon delivery-returns-card__stat-icon--${tier}`}>{icon}</div>
      <div>
        <p className="delivery-returns-card__stat-value">{value}</p>
        <p className="delivery-returns-card__stat-label">{label}</p>
        {sub ? <p className="delivery-returns-card__stat-sub">{sub}</p> : null}
      </div>
    </div>
  );
}

export default function DeliveryReturnsCard({ product, trust, delivery }) {
  if (!product) return null;

  const metrics = deriveTrustMetrics(product, trust || {});
  const estimatedDays = delivery?.estimated_days ?? delivery?.delivery_days ?? product.avg_delivery_days;
  const estimate = formatDeliveryEstimate(estimatedDays);

  return (
    <section className="delivery-returns-card" aria-label="Delivery and returns">
      <h2 className="delivery-returns-card__title">Delivery &amp; Returns</h2>

      <div className="delivery-returns-card__grid">
        <Stat
          icon={<TruckIcon />}
          label="Estimated Delivery"
          value={estimate || 'Not available'}
          sub={delivery?.totalOrders ? `Based on ${delivery.totalOrders} past order${delivery.totalOrders === 1 ? '' : 's'}` : null}
          tier="mid"
        />
        <Stat
          icon={<TruckIcon />}
          label="Delivery Probability"
          value={metrics.deliveryProbabilityPct !== null ? `${metrics.deliveryProbabilityPct}% on time` : 'Not available'}
          tier={statTier(metrics.deliveryProbabilityPct)}
        />
        <Stat
          icon={<ReturnIcon />}
          label="Return Rate"
          value={metrics.returnRatePct !== null ? `${metrics.returnRatePct}%` : 'Not available'}
          tier={statTier(metrics.returnRatePct, { lowerIsBetter: true })}
        />
        <Stat
          icon={<ReturnIcon />}
          label="Cancellation Rate"
          value={metrics.cancellationRatePct !== null ? `${metrics.cancellationRatePct}%` : 'Not available'}
          tier={statTier(metrics.cancellationRatePct, { lowerIsBetter: true })}
        />
      </div>
    </section>
  );
}
