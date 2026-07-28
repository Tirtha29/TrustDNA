# TrustDNA

A production-ready, Myntra-style e-commerce web app. The backend serves data
exclusively from CSV files continuously generated/updated by an external ML
pipeline — there is no SQL or MongoDB anywhere in this stack.

## Tech Stack

**Frontend**
- React 19
- Vite
- React Router (v6)
- Axios
- Tailwind CSS
- Framer Motion

**Backend**
- Node.js + Express
- csv-parser
- dotenv
- cors

**Storage**
- CSV files only (`backend/src/data/*.csv`)

## Folder Structure

```
TrustDNA/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   ├── axiosInstance.js       # configured axios client
│   │   │   ├── endpoints.js           # central API path registry
│   │   │   └── services/              # one file per resource (products, categories)
│   │   ├── assets/                    # images, fonts, static media
│   │   ├── components/                # shared/reusable UI components (not built yet)
│   │   ├── context/                   # React context providers (cart, auth, etc.)
│   │   ├── hooks/                     # custom hooks
│   │   ├── layouts/                   # page shells (header/footer wrappers)
│   │   ├── pages/                     # route-level pages (not built yet)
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
│   │   │   └── env.js                 # loads & normalizes environment variables
│   │   ├── controllers/               # request handlers
│   │   ├── routes/                    # Express routers
│   │   ├── services/
│   │   │   ├── csvReader.service.js   # reads/watches/caches CSV files from ML pipeline
│   │   │   ├── product.service.js
│   │   │   └── category.service.js
│   │   ├── middlewares/               # cors/logging/error handling
│   │   ├── utils/                     # cache + logger
│   │   ├── data/                      # CSV files land here (from the ML pipeline)
│   │   ├── app.js                     # Express app (middleware + routes)
│   │   └── server.js                  # process entrypoint
│   ├── package.json
│   ├── .env / .env.example
│   └── .gitignore
│
└── README.md
```

## How CSV data flows

1. The ML pipeline writes/updates `products.csv` and `categories.csv` inside
   `backend/src/data/`.
2. `csvReader.service.js` parses these files into JSON and caches them in
   memory (`utils/cache.js`).
3. An `fs.watch` listener on the data directory invalidates and re-parses a
   file the moment it changes, so API responses reflect the latest ML output
   almost immediately.
4. A polling fallback (`CSV_REFRESH_INTERVAL_MS`, default 60s) force-refreshes
   the cache as a safety net, in case a watcher event is missed (common with
   pipelines that write via atomic rename/replace).
5. Controllers/services never touch `fs` directly — they always go through
   `csvReader.service.js`, keeping CSV I/O in one place.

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
DATA_DIR=./src/data
PRODUCTS_CSV=products.csv
CATEGORIES_CSV=categories.csv
CSV_REFRESH_INTERVAL_MS=60000
```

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

## API Endpoints (initial set)

| Method | Path                                   | Description                     |
|--------|-----------------------------------------|----------------------------------|
| GET    | `/api/health`                          | Health check                    |
| GET    | `/api/products`                        | List products (paginated, sortable, filterable by `category`) |
| GET    | `/api/products/search?q=...`           | Search products                 |
| GET    | `/api/products/category/:categorySlug` | Products in a category          |
| GET    | `/api/products/:productId`             | Single product by id            |
| GET    | `/api/categories`                      | List categories                 |
| GET    | `/api/categories/:categorySlug`        | Single category by slug         |

## Notes

- No pages/components have been implemented yet — `router/AppRouter.jsx`
  wires up all planned routes to a lightweight scaffold placeholder so the
  app runs end-to-end. Replace each with a real page as it's built.
- CSV column names in `products.csv` / `categories.csv` are treated as the
  contract with the ML pipeline (`id, name, brand, category, price,
  discountedPrice, rating, imageUrl, trustScore` and `slug, name, parent`
  respectively). Adjust `product.service.js` / `category.service.js` if the
  pipeline's schema differs.
