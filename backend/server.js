const config = require('./config/env'); // loads and validates .env first
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const connectDB = require('./config/db');
const ApiError = require('./utils/ApiError');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Behind Render/Vercel proxies: trust X-Forwarded-* so req.secure/req.ip are correct
if (config.isProd) app.set('trust proxy', 1);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (Postman, curl, health checks) which send no Origin
      if (!origin || config.clientUrls.includes(origin)) return callback(null, true);
      return callback(new ApiError(403, `Origin ${origin} not allowed by CORS`));
    },
    credentials: true, // allow the browser to send/receive the refresh cookie
  })
);

app.use(express.json({ limit: config.jsonBodyLimit }));
app.use(cookieParser());
if (!config.isTest) app.use(morgan(config.isProd ? 'tiny' : 'dev'));

app.get('/api/health', (_req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/tasks', require('./routes/taskRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));

app.use(notFound);
app.use(errorHandler);

connectDB()
  .then(() => {
    app.listen(config.port, () => console.log(`Server running on port ${config.port} (${config.nodeEnv})`));
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });

module.exports = app;
