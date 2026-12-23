import './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import connectDB from './config/db.js';
import { fileURLToPath } from 'node:url';
import dns from 'node:dns';

import authRoutes from './routes/auth.routes.js';
import otpRoutes from './routes/otp.routes.js';
import internRoutes from './routes/intern.routes.js';
import commentRoutes from './routes/comment.routes.js';
import reviewRoutes from './routes/review.routes.js';
import letterRoutes from './routes/letter.routes.js';
import { errorHandler } from './middleware/error.js';
import documentRoutes from './routes/document.routes.js';
import publicProfileRoutes from './routes/publicProfile.routes.js';
import platformRoutes from './routes/platform.routes.js';
import mediaRoutes from './routes/media.routes.js';
import adminRoutes from './routes/admin.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import calendarRoutes from './routes/calendar.routes.js';
import institutionRoutes from './routes/institution.js';

import path from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const app = express();

app.use(helmet());
const allowedOrigins = new Set((process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean));

if (process.env.NODE_ENV !== 'production') {
  [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5000',
    'http://127.0.0.1:5000'
  ].forEach((origin) => allowedOrigins.add(origin));
}

app.use(cors({
  origin(origin, callback) {
    const isLocalDevelopmentOrigin =
      process.env.NODE_ENV !== 'production' &&
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || '');

    if (!origin || allowedOrigins.has(origin) || isLocalDevelopmentOrigin) {
      return callback(null, true);
    }

    const error = new Error('Origin is not allowed by CORS.');
    error.status = 403;
    return callback(error);
  },
  credentials: true
}));

app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) =>
  res.json({ ok: true, service: 'saandrone API' })
);

app.use('/api', publicProfileRoutes);
app.use('/api/platform', platformRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/institutions', institutionRoutes);
app.use('/api/media', mediaRoutes);
app.use('/media', express.static(path.resolve('public_media'), { fallthrough: false, maxAge: '1d', setHeaders: (res) => res.setHeader('X-Content-Type-Options','nosniff') }));
app.use('/api/auth', otpRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/interns', internRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/letters', letterRoutes);
app.use('/api/documents', documentRoutes);

app.use(errorHandler);

const projectRoot = path.resolve(__dirname, '../../');
const frontendPath = path.join(projectRoot, 'client', 'dist');

// Serve React production build
app.use(express.static(frontendPath));

// React Router fallback
app.get('*', (req, res, next) => {
  res.sendFile(
    path.join(frontendPath, 'index.html'),
    (err) => {
      if (err) next(err);
    }
  );
});

dns.setServers(['8.8.8.8', '8.8.4.4']);

const port = process.env.PORT || 5000;

await connectDB();
app.listen(port, '0.0.0.0', () => {
  console.log(`saandrone API listening on ${port}`);
});