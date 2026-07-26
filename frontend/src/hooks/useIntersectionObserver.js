import { useEffect, useRef } from 'react';

/**
 * Fires `onIntersect` whenever the returned ref's element enters the
 * viewport. Used to trigger infinite-scroll loading of the next page.
 */
export function useIntersectionObserver(onIntersect, { enabled = true, rootMargin = '400px' } = {}) {
  const targetRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const node = targetRef.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) onIntersect();
        });
      },
      { rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [onIntersect, enabled, rootMargin]);

  return targetRef;
}

export default useIntersectionObserver;
