import { toPercent, formatDeliveryEstimate } from '../../utils/format.js';
import './DeliveryBadge.css';

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="1" y="7" width="13" height="10" rx="1" />
      <path d="M14 10h4l3 3v4h-7z" />
      <circle cx="6" cy="19" r="1.6" />
      <circle cx="17.5" cy="19" r="1.6" />
    </svg>
  );
}

/** Small badge summarizing on-time delivery probability for a product. */
export default function DeliveryBadge({ onTimeRate, avgDeliveryDays }) {
  const pct = toPercent(onTimeRate);
  if (pct === null) return null;

  const tier = pct >= 85 ? 'high' : pct >= 65 ? 'mid' : 'low';
  const estimate = formatDeliveryEstimate(avgDeliveryDays);

  return (
    <span
      className={`delivery-badge delivery-badge--${tier}`}
      title={`${pct}% on-time delivery probability${estimate ? `, usually arrives in ${estimate}` : ''}`}
    >
      <TruckIcon />
      <span>{pct}% on-time</span>
      {estimate ? <span className="delivery-badge__eta">· {estimate}</span> : null}
    </span>
  );
}
