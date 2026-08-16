const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const { initDatabase } = require('./db');
const { router: authRouter } = require('./routes/auth');
const dashboardRouter = require('./routes/dashboard');
const masterRouter = require('./routes/master');
const studentsRouter = require('./routes/students');
const enrollmentsRouter = require('./routes/enrollments');
const teachersRouter = require('./routes/teachers');
const batchesRouter = require('./routes/batches');
const paymentsRouter = require('./routes/payments');
const settingsRouter = require('./routes/settings');
const emailsRouter = require('./routes/emails');
const exportRouter = require('./routes/export');
const attendanceRouter = require('./routes/attendance');
const mocktestsRouter = require('./routes/mocktests');

// Ensure DB is initialized
initDatabase();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'AECS Class Management 2083/84',
    organization: 'Abroad Education Consultancy Services Pvt. Ltd.',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/master', masterRouter);
app.use('/api/students', studentsRouter);
app.use('/api/enrollments', enrollmentsRouter);
app.use('/api/teachers', teachersRouter);
app.use('/api/batches', batchesRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/mocktests', mocktestsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/emails', emailsRouter);
app.use('/api/export', exportRouter);

// Serve static client assets in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));

// Fallback for SPA routing in production
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  const indexPath = path.join(clientDist, 'index.html');
  if (require('fs').existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.json({ message: 'AECS Class Management API Server is running. Client Vite dev server runs at http://localhost:5173' });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error', details: err.message });
});

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(` AECS Class Management System Server`);
  console.log(` Organization: Abroad Education Consultancy Services`);
  console.log(` Session: 2083/84 (Asia/Kathmandu)`);
  console.log(` Server listening on: http://localhost:${PORT}`);
  console.log(`====================================================`);
});
