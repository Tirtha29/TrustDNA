import express from 'express';
import cors from 'cors';
import path from 'node:path';
import env from './config/env.js';
import routes from './routes/index.js';
import requestLogger from './middlewares/requestLogger.js';
import notFound from './middlewares/notFound.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();

// --- Core middleware -------------------------------------------------
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// --- Routes ------------------------------------------------------------
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'TrustDNA API is running',
    environment: env.NODE_ENV,
  });
});

// Product photos: filenames come from product_images.csv (e.g.
// "P00001_1.jpg"). The media/ML pipeline is expected to drop the actual
// binaries into DATA_DIR/images - once it does, they're served here with
// zero frontend changes (frontend/src/utils/image.js already builds URLs
// against this exact path). maxAge caches images client-side for a day.
app.use(
  '/images',
  express.static(path.join(env.DATA_DIR, 'images'), {
    maxAge: '1d',
    fallthrough: true,
  })
);

app.use('/api', routes);

// --- Fallbacks -----------------------------------------------------------
app.use(notFound);
app.use(errorHandler);

export default app;
