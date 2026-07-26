import express from 'express';
import cors from 'cors';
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

app.use('/api', routes);

// --- Fallbacks -----------------------------------------------------------
app.use(notFound);
app.use(errorHandler);

export default app;
