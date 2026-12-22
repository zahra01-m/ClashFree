import axios, { AxiosError } from 'axios';

export class SchedulerUnavailableError extends Error {
  constructor(msg = 'Scheduler service is unreachable') { super(msg); }
}

// Created lazily so dotenv has already loaded SCHEDULER_URL / SCHEDULER_KEY
function client() {
  return axios.create({
    baseURL: process.env.SCHEDULER_URL,                         // e.g. http://localhost:5001
    timeout: Number(process.env.SCHEDULER_TIMEOUT_MS) || 60000, // free hosts need time to wake up
    headers: { 'x-service-key': process.env.SCHEDULER_KEY ?? '' },
  });
}

export async function callScheduler<T>(path: '/generate' | '/check', body: unknown): Promise<T> {
  try {
    const { data } = await client().post<T>(path, body);
    return data;
  } catch (err) {
    const e = err as AxiosError;
    if (!e.response) throw new SchedulerUnavailableError(); // down, timeout, wrong URL
    throw e;                                                 // 400/401 from the scheduler
  }
}
