import type { NextFunction, Request, Response } from 'express';

/** One call to a timetable endpoint. Every one of these calls makes the Core API call the Scheduler API. */
export interface Activity { id: number; time: string; label: string; method: string; path: string; status: number; ms: number }

const MAX = 50;
const buffer: Activity[] = [];
let counter = 0;

const labelFor = (path: string) =>
  path.startsWith('/generate') ? 'Generate timetable'
  : path.startsWith('/check') ? 'Check a move'
  : path.startsWith('/entry') ? 'Save a moved class'
  : 'Timetable request';

/** Express middleware: remembers the last 50 POST / PUT calls under /timetable (kept in memory only). */
export function activityLogger(req: Request, res: Response, next: NextFunction) {
  if (req.method !== 'POST' && req.method !== 'PUT') return next();
  const started = Date.now();
  const path = req.path; // relative to /timetable
  res.on('finish', () => {
    buffer.unshift({
      id: ++counter, time: new Date().toISOString(), label: labelFor(path),
      method: req.method, path: `/timetable${path}`, status: res.statusCode, ms: Date.now() - started,
    });
    if (buffer.length > MAX) buffer.length = MAX;
  });
  next();
}

export const getActivity = (): Activity[] => buffer.slice();
