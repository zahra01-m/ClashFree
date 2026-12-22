import axios from 'axios';
import mongoose from 'mongoose';
import { Request, Response } from 'express';
import { getActivity } from '../services/activityLog';

/**
 * GET /api/system/status  (admin only)
 * Core API pings the Scheduler API and reports whether the two services can talk.
 *  - /health  -> is the scheduler alive?
 *  - /check with the service key -> does the key match? (401 means key mismatch)
 */
export async function systemStatus(_req: Request, res: Response) {
  const base = (process.env.SCHEDULER_URL || 'http://localhost:5001').replace(/\/$/, '');
  const key = process.env.SCHEDULER_KEY || '';
  const started = Date.now();

  const scheduler: { ok: boolean; keyOk: boolean; latencyMs: number | null; url: string; message: string } = {
    ok: false, keyOk: false, latencyMs: null, url: base, message: '',
  };

  try {
    const health = await axios.get(`${base}/health`, { timeout: 8000, validateStatus: () => true });
    scheduler.latencyMs = Date.now() - started;
    scheduler.ok = health.status === 200;
    if (!scheduler.ok) {
      scheduler.message = `Scheduler answered with status ${health.status}`;
    } else {
      // A guarded route with an empty body: 401 = wrong key, anything else = key accepted.
      const probe = await axios.post(`${base}/check`, {}, {
        timeout: 8000, headers: { 'x-service-key': key }, validateStatus: () => true,
      });
      scheduler.keyOk = probe.status !== 401;
      scheduler.message = scheduler.keyOk
        ? 'Connected'
        : 'Scheduler rejected the key. SCHEDULER_KEY (Core API) must equal SERVICE_KEY (Scheduler).';
    }
  } catch (e: any) {
    scheduler.message = e.code === 'ECONNABORTED'
      ? 'Scheduler did not answer in time (free hosting may be waking up, try again in 30 seconds).'
      : 'Scheduler is unreachable. Check that it is running and SCHEDULER_URL is correct.';
  }

  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const ready = mongoose.connection.readyState;
  res.json({
    core: {
      ok: true, uptimeSec: Math.round(process.uptime()), node: process.version,
      db: { ok: ready === 1, state: states[ready] ?? 'unknown', name: mongoose.connection.name || '' },
    },
    scheduler,
  });
}

/** GET /api/health  (public) - used by Render's health check */
export const health = (_req: Request, res: Response) => { res.json({ status: 'ok', service: 'core-api' }); };

/** GET /api/system/activity  (admin only) - the most recent timetable calls handled by the Core API */
export const activity = (_req: Request, res: Response) => { res.json(getActivity()); };
