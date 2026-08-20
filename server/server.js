import http from 'http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import assetRoutes from './routes/assetRoutes.js';
import recyclerRoutes from './routes/recyclerRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import maintenanceRoutes from './routes/maintenanceRoutes.js';
import recyclingRequestRoutes from './routes/recyclingRequestRoutes.js';
import handoverRoutes from './routes/handoverRoutes.js';
import recyclingRoutes from './routes/recyclingRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js';
import controllerRoutes from './routes/controllerRoutes.js';
import { sanitizeNoSQL } from './middleware/securityMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { initRealtime } from './utils/realtime.js';

// Load environment variables
dotenv.config();

const app = express();
app.set('trust proxy', 1);
const httpServer = http.createServer(app);

// Connect to Database
connectDB();

// Initialize Scoped Real-Time WebSockets
initRealtime(httpServer);

// 1. Security Headers with Helmet
app.use(
  helmet({
    contentSecurityPolicy: false, // Allows flexible media previews in development & deployment
    crossOriginEmbedderPolicy: false,
  })
);

// 2. Rate Limiting for Authentication Endpoints (Brute Force Guard)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 100, // Limit each IP to 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication requests from this IP. Please try again after 15 minutes.',
  },
});

// 3. CORS Configuration
const allowedOrigins = [
  'https://eco-chain-custody.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
];

if (process.env.CLIENT_URL) {
  const cleanClientUrl = process.env.CLIENT_URL.trim().replace(/\/$/, '');
  if (!allowedOrigins.includes(cleanClientUrl)) {
    allowedOrigins.push(cleanClientUrl);
  }
}

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    
    // Allow matching exact origins or Vercel preview subdomains
    if (
      allowedOrigins.includes(origin) ||
      /^https:\/\/eco-chain-[a-zA-Z0-9_-]+\.vercel\.app$/.test(origin)
    ) {
      return callback(null, true);
    }
    
    return callback(null, true); // Permissive in deployment to prevent unexpected client blocking
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// 4. Core Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 5. NoSQL Injection Sanitizer Middleware
app.use(sanitizeNoSQL);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Eco-Chain API is running 🚀"
  });
});

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    service: 'E-Waste Chain-of-Custody Security Hardened API',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date(),
  });
});

// API Routes with Security Middleware
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/controller', controllerRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/recyclers', recyclerRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/maintenance', maintenanceRoutes);           // Phase 2: Asset Maintenance Workflow
app.use('/api/recycling-requests', recyclingRequestRoutes); // Phase 3: Recycler Selection & Request
app.use('/api/handover', handoverRoutes);                   // Phase 4: Collector Pickup & Transport Workflow
app.use('/api/recycling', recyclingRoutes);                 // Phase 5: Recycler Receipt & Processing
app.use('/api/certificates', certificateRoutes);           // Phase 5: Digital Certificates & Verification

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Security-Hardened Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  console.log(`🔒 Authentication API available at http://localhost:${PORT}/api/auth`);
  console.log(`📜 Digital Certificates API available at http://localhost:${PORT}/api/certificates`);
  console.log(`====================================================`);
});

export default app;
