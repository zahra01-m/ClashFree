import api from './axios';
import type { Entry, Kind } from '../types';

export const generateTimetable = () =>
  api.post('/timetable/generate').then((r) => r.data as { message: string; count: number });

export const checkMove = (p: { entryId: string; day: number; startSlot: number }) =>
  api.post('/timetable/check', p).then((r) => r.data as { valid: boolean; reason?: string });

export const saveMove = (id: string, p: { day: number; startSlot: number }) =>
  api.put(`/timetable/entry/${id}`, p).then((r) => r.data);

export const fetchTimetable = (kind: Kind, value: string) =>
  api.get(`/timetable/${kind}/${encodeURIComponent(value)}`).then((r) => r.data as Entry[]);

export const fetchMine = () => api.get('/timetable/me').then((r) => r.data as Entry[]);
