const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const recordRoutes = require('./routes/recordRoutes');
const errorHandler = require('./middleware/errorHandler');

// Load environment variables from .env
dotenv.config();

const app = express();

// Global middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'ChainVerify API',
    timestamp: new Date().toISOString(),
  });
});

// Mount ledger API routes
app.use('/api', recordRoutes);

// Handle unknown routes cleanly
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized error-handling middleware (must be registered last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Connect to MongoDB before starting the HTTP server
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[Server] ChainVerify API running on http://localhost:${PORT}`);
  });
};

startServer();
