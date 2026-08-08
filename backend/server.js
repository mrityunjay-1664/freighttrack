// FreightTrack — Express app
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './src/routes/auth.js';
import shipmentRoutes from './src/routes/shipments.js';
import trackingRoutes from './src/routes/tracking.js';
import dashboardRoutes from './src/routes/dashboard.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use(express.static(path.join(__dirname, '../frontend/dist')));

// SPA fallback — serve index.html for any non-API route (client-side router)
app.get(/^\/(?!api).*/, (req, res, next) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'), err => err && next());
});

app.get('/api/health', (req, res) => res.json({ status: 'online', app: 'FreightTrack' }));
app.use('/api/auth', authRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/dashboard', dashboardRoutes);

const PORT = process.env.PORT || 5200;
app.listen(PORT, () => console.log(`FreightTrack API on http://localhost:${PORT}`));
