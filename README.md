# TrustDNA

A production-ready, Myntra-style e-commerce web app. The backend serves data
exclusively from CSV files continuously generated/updated by an external ML
pipeline — there is no SQL or MongoDB anywhere in this stack. Every product
carries a live **trust score**, a **delivery-confidence prediction**,
**authenticity-scored reviews**, and **ML-driven recommendations** — all
sourced from the pipeline's output with zero manual data entry.

## Tech Stack

**Frontend**
- React 19
- Vite
- React Router (v6)
- Axios
- Tailwind CSS
- Framer Motion
- React Hot Toast

**Backend**
- Node.js + Express
- csv-parser
- dotenv
- cors
- Native `fs.watch` (auto-refresh engine)

**Machine Learning (external pipeline, consumed as CSV)**
- Trust Score model
- Delivery Confidence model (XGBoost)
- Review Authenticity model
- Content-based Similarity model

**Storage**
- CSV files only (`backend/src/data/{raw,processed,predictions}/*.csv`)

## Folder Structure

```
TrustDNA/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   ├── axiosInstance.js       # configured axios client
│   │   │   ├── endpoints.js           # central API path registry
│   │   │   └── services/              # one file per resource
│   │   ├── assets/                    # images, fonts, static media
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   ├── product/
│   │   │   ├── product-detail/
│   │   │   ├── filters/
│   │   │   └── search/
│   │   ├── context/                   # React context providers
│   │   ├── hooks/                     # one hook per data domain
│   │   │   ├── useProductFeed.js
│   │   │   ├── useProductDetail.js
│   │   │   ├── useProductReviews.js
│   │   │   ├── useRecommendations.js
│   │   │   ├── useFilters.js
│   │   │   ├── useCategories.js
│   │   │   ├── useRecentlyViewed.js
│   │   │   ├── useDebounce.js
│   │   │   └── useIntersectionObserver.js
│   │   ├── layouts/                   # page shells (header/footer wrappers)
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── ProductDetailPage.jsx
│   │   │   ├── ComingSoonPage.jsx
│   │   │   └── NotFoundPage.jsx
│   │   ├── router/
│   │   │   └── AppRouter.jsx          # all route definitions
│   │   ├── utils/                     # formatting/helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── package.json
│   ├── .env / .env.example
│   └── .gitignore
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── env.js                     # loads & normalizes environment variables
│   │   ├── controllers/                   # one per domain — request handlers only
│   │   │   ├── product.controller.js
│   │   │   ├── category.controller.js
│   │   │   ├── filter.controller.js
│   │   │   ├── search.controller.js
│   │   │   ├── trust.controller.js
│   │   │   ├── delivery.controller.js
│   │   │   ├── review.controller.js
│   │   │   ├── recommendation.controller.js
│   │   │   ├── refresh.controller.js
│   │   │   └── health.controller.js
│   │   ├── routes/                        # Express routers, mounted in index.js
│   │   ├── services/                      # all business logic + CSV access
│   │   │   ├── csvReader.service.js       # parses/watches/caches any CSV
│   │   │   ├── datasetRegistry.service.js # discovers datasets across raw/processed/predictions
│   │   │   ├── product.service.js
│   │   │   ├── category.service.js
│   │   │   ├── filter.service.js
│   │   │   ├── trust.service.js
│   │   │   ├── delivery.service.js
│   │   │   ├── review.service.js
│   │   │   └── recommendation.service.js
│   │   ├── middlewares/                   # cors/logging/error handling
│   │   ├── utils/                         # cache + logger + csv helpers
│   │   ├── data/                          # ML pipeline drops files here
│   │   │   ├── raw/                       # unmodified source extracts
│   │   │   ├── processed/                 # cleaned/joined/feature-engineered tables
│   │   │   ├── predictions/               # direct model output (source of truth per metric)
│   │   │   ├── products.csv               # legacy flat-file scaffold (back-compat)
│   │   │   └── categories.csv             # legacy flat-file scaffold (back-compat)
│   │   ├── app.js                         # Express app (middleware + routes)
│   │   └── server.js                      # process entrypoint
│   ├── package.json
│   ├── .env / .env.example
│   └── .gitignore
│
└── README.md
```

## How CSV data flows

1. The ML pipeline writes/updates CSV files inside `backend/src/data/raw/`,
   `processed/`, and `predictions/` (e.g. `final_product_trust_scores.csv`,
   `product_delivery_probabilities.csv`, `review_authenticity.csv`,
   `product_similarity.csv`, `master_product_features.csv`).
2. `datasetRegistry.service.js` scans all three directories at runtime and
   resolves any dataset by base filename — nothing about the pipeline's
   filenames is hardcoded. When a dataset exists in more than one folder, it
   prefers `processed > predictions > raw` unless a service asks for a
   specific one.
3. `csvReader.service.js` parses the resolved file into JSON and caches it in
   memory, keyed by `folder/name`.
4. The cache is kept fresh through **four layered mechanisms**:
   - An `fs.watch` listener on each data directory reloads a file the moment
     it changes (debounced ~300ms so partial writes aren't read mid-flush).
   - An **mtime check on every read** re-parses automatically if a watch
     event was somehow missed.
   - A **polling safety net** (`CSV_REFRESH_INTERVAL_MS`, default 60s)
     re-checks every cached dataset's mtime — for pipelines that replace
     files via atomic rename, which some platforms don't reliably report to
     `fs.watch`.
   - A **manual `POST /api/refresh`** endpoint force-reloads one named
     dataset or every cached dataset on demand.
5. Controllers/services never touch `fs` directly — they always go through
   `csvReader.service.js` and `datasetRegistry.service.js`, keeping CSV I/O
   in one place.
6. Legacy flat files (`backend/src/data/products.csv`, `categories.csv`)
   are still read by `readCsv()` for backward compatibility with the
   original scaffold, but new features read exclusively from
   `raw/processed/predictions`.

## Environment Variables

**frontend/.env**
```
VITE_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:5000
```

**backend/.env**
```
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

# Legacy flat-file scaffold (back-compat only)
DATA_DIR=./src/data
PRODUCTS_CSV=products.csv
CATEGORIES_CSV=categories.csv

# Auto-refresh engine
CSV_REFRESH_INTERVAL_MS=60000

# Pagination & facets
DEFAULT_PAGE_LIMIT=20
MAX_PAGE_LIMIT=100
FACET_MAX_CARDINALITY=100

# Recommendations
DEFAULT_RECOMMENDATION_LIMIT=10
```

> `RAW_DIR`, `PROCESSED_DIR`, and `PREDICTIONS_DIR` are derived automatically
> from `DATA_DIR` (`DATA_DIR/raw`, `DATA_DIR/processed`,
> `DATA_DIR/predictions`) — no separate env vars needed.

## Getting Started

```bash
# Backend
cd backend
npm install
npm run dev        # http://localhost:5000

# Frontend (in a separate terminal)
cd frontend
npm install
npm run dev         # http://localhost:5173
```

The frontend dev server proxies any request to `/api/*` to the backend
(configured in `vite.config.js`), so no CORS issues occur locally. In
production, set `VITE_API_BASE_URL` to your deployed backend's public URL.

## API Endpoints

**Catalog & Discovery**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/products` | Paginated product list — sortable, filterable via dynamic query params (`min_`/`max_` ranges, comma-separated multi-value), free-text search |
| GET | `/api/products/batch?ids=P1,P2` | Fetch multiple products by ID in one call |
| GET | `/api/products/:id` | Single product by ID |
| GET | `/api/categories` | List all categories |
| GET | `/api/filters` | Auto-derived filter facets from the live product dataset |
| GET | `/api/search?q=...` | Free-text product search |
| GET | `/api/search/advanced` | Structured multi-field search (`name`, `brand`, `category`, `color`, `material`) |

**Trust, Delivery & Reviews**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/trust/:id` | Trust score, trust grade, cold-start flag, and explanation signals |
| GET | `/api/delivery/:id` | Delivery-confidence prediction + aggregated historical delivery stats |
| GET | `/api/reviews/:id` | Paginated, authenticity-scored reviews with aspect sentiment and a summary |

**Recommendations**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/recommendations/:id/similar` | Content-based similarity model output |
| GET | `/api/recommendations/:id/frequently-bought-together` | Products co-occurring in the same order |
| GET | `/api/recommendations/:id/customers-also-bought` | Products bought by customers who bought this one |
| GET | `/api/recommendations/:id/recommended` | Blended ranking: `0.5×similarity + 0.3×trust + 0.2×popularity` |
| GET | `/api/recommendations/:id` | Back-compat alias for `/similar` |

**Operations**

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/refresh` | Force-refresh one named dataset (`{ "dataset": "...", "folder": "..." }`) or every cached dataset (empty body) |

## Notes

- All frontend pages and core components are implemented: `LandingPage`,
  `ProductDetailPage`, `ComingSoonPage`, and `NotFoundPage`, wired through
  `router/AppRouter.jsx`. Component groups exist per domain (`product`,
  `product-detail`, `filters`, `search`, `layout`, `common`).
- The ML pipeline's dataset contract is **`product_id`-keyed**, not a single
  flat CSV schema. Key files services depend on:
  - `predictions/final_product_trust_scores.csv` — trust score/grade (single
    source of truth)
  - `predictions/product_delivery_probabilities.csv` — delivery confidence
  - `predictions/review_authenticity.csv` — review authenticity scoring
  - `raw/product_similarity.csv` — similarity model output
  - `processed/master_product_features.csv` — enriched product features used
    to explain trust scores
  - `raw/orders.csv` + `raw/order_items.csv` — basket co-occurrence for
    recommendations
- If the ML pipeline renames or restructures its output files, update the
  relevant service's `*_CANDIDATES` list (e.g. `TRUST_CANDIDATES` in
  `trust.service.js`) rather than hardcoding a filename — every service
  reads through `csvReaderService.readFirstAvailable(...)` so it can degrade
  gracefully if a preferred file isn't present yet.
- The website's auto-refresh engine and the ML pipeline's scheduled runs are
  designed to work together: the scheduler produces new files on a cadence,
  and the auto-refresh engine (watch + mtime + poll + manual endpoint)
  ensures the API reflects them within moments — no redeploy required.
