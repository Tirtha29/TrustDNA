import { useCallback, useEffect, useRef, useState } from 'react';
import reviewService from '../api/services/reviewService.js';

const REVIEW_FETCH_LIMIT = 50;

/**
 * Aggregate per-aspect sentiment across a set of reviews into
 * { aspect, avgScore, positive, negative, neutral, total } rows, then
 * split them into "pros" (positive-leaning) and "cons" (negative-leaning)
 * for the review summary panel.
 */
function aggregateAspects(reviews) {
  const byAspect = new Map();

  for (const review of reviews) {
    for (const a of review.aspects || []) {
      if (!a.aspect) continue;
      const entry = byAspect.get(a.aspect) || {
        aspect: a.aspect,
        total: 0,
        scoreSum: 0,
        positive: 0,
        negative: 0,
        neutral: 0,
      };
      entry.total += 1;
      const score = Number(a.aspect_score);
      if (!Number.isNaN(score)) entry.scoreSum += score;

      const sentiment = String(a.sentiment || '').toLowerCase();
      if (sentiment === 'positive') entry.positive += 1;
      else if (sentiment === 'negative') entry.negative += 1;
      else entry.neutral += 1;

      byAspect.set(a.aspect, entry);
    }
  }

  const aspects = Array.from(byAspect.values())
    .map((entry) => ({
      aspect: entry.aspect,
      avgScore: entry.total ? entry.scoreSum / entry.total : 0,
      total: entry.total,
      positive: entry.positive,
      negative: entry.negative,
      neutral: entry.neutral,
      sentimentTier:
        entry.positive >= entry.negative && entry.positive >= entry.neutral
          ? 'positive'
          : entry.negative >= entry.positive && entry.negative >= entry.neutral
          ? 'negative'
          : 'neutral',
    }))
    .sort((a, b) => b.total - a.total);

  const pros = aspects.filter((a) => a.sentimentTier === 'positive').slice(0, 4);
  const cons = aspects.filter((a) => a.sentimentTier === 'negative').slice(0, 4);

  return { aspects, pros, cons };
}

export function useProductReviews(productId) {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [aspectData, setAspectData] = useState({ aspects: [], pros: [], cons: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    if (!productId) return;
    const myRequestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const res = await reviewService.getByProductId(productId, {
        limit: REVIEW_FETCH_LIMIT,
        sort: 'helpful_votes',
        order: 'desc',
      });

      if (myRequestId !== requestIdRef.current) return;

      const data = res.data || [];
      setReviews(data);
      setSummary(res.summary || null);
      setAspectData(aggregateAspects(data));
    } catch (err) {
      if (myRequestId !== requestIdRef.current) return;
      setError(err.message || 'Failed to load reviews');
      setReviews([]);
      setAspectData({ aspects: [], pros: [], cons: [] });
    } finally {
      if (myRequestId === requestIdRef.current) setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  return { reviews, summary, ...aspectData, loading, error, reload: load };
}

export default useProductReviews;
