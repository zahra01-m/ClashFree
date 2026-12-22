import dns from 'dns';
dns.setServers(['8.8.8.8','1.1.1.1']);
import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL ?? 'http://localhost:5173' }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'core-api' }));
app.use('/api', routes);
app.use(errorHandler);

async function start() {
  for (const key of ['MONGO_URI', 'JWT_SECRET', 'SCHEDULER_URL', 'SCHEDULER_KEY'])
    if (!process.env[key]) { console.error(`Missing ${key} in server/.env`); process.exit(1); }

  await mongoose.connect(process.env.MONGO_URI as string);
  console.log('MongoDB connected');
  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => console.log(`Core API listening on :${port}`));
}
start().catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });

