import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import PageLoader from '../components/common/PageLoader.jsx';
import ComingSoonPage from '../pages/ComingSoonPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';

/**
 * Route-level code splitting: the Landing Page and Product Details Page
 * bundles are only fetched when the user actually navigates to them,
 * with <PageLoader /> shown while the chunk downloads (see <Suspense>
 * below). This is real lazy loading, not just a cosmetic delay.
 */
const LandingPage = lazy(() => import('../pages/LandingPage.jsx'));
const ProductDetailPage = lazy(() => import('../pages/ProductDetailPage.jsx'));

const pageTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.22, ease: 'easeInOut' },
};

function AnimatedPage({ children }) {
  return (
    <motion.div
      initial={pageTransition.initial}
      animate={pageTransition.animate}
      exit={pageTransition.exit}
      transition={pageTransition.transition}
    >
      {children}
    </motion.div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<AnimatedPage><LandingPage /></AnimatedPage>} />
        <Route path="/products" element={<AnimatedPage><ComingSoonPage label="Product Listing" /></AnimatedPage>} />
        <Route path="/products/:productId" element={<AnimatedPage><ProductDetailPage /></AnimatedPage>} />
        <Route path="/category/:categorySlug" element={<AnimatedPage><ComingSoonPage label="Category" /></AnimatedPage>} />
        <Route path="/cart" element={<AnimatedPage><ComingSoonPage label="Cart" /></AnimatedPage>} />
        <Route path="/checkout" element={<AnimatedPage><ComingSoonPage label="Checkout" /></AnimatedPage>} />
        <Route path="/wishlist" element={<AnimatedPage><ComingSoonPage label="Wishlist" /></AnimatedPage>} />
        <Route path="/account" element={<AnimatedPage><ComingSoonPage label="Account" /></AnimatedPage>} />
        <Route path="/search" element={<AnimatedPage><ComingSoonPage label="Search Results" /></AnimatedPage>} />
        <Route path="*" element={<AnimatedPage><NotFoundPage /></AnimatedPage>} />
      </Routes>
    </AnimatePresence>
  );
}

function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <AnimatedRoutes />
      </Suspense>
    </BrowserRouter>
  );
}

export default AppRouter;
