import api from './axios';

export interface SystemStatus {
  core: { ok: boolean; uptimeSec?: number; node?: string; db?: { ok: boolean; state: string; name: string } };
  scheduler: { ok: boolean; keyOk: boolean; latencyMs: number | null; url: string; message: string };
}
export interface Activity { id: number; time: string; label: string; method: string; path: string; status: number; ms: number }

export const fetchSystemStatus = () => api.get('/system/status').then((r) => r.data as SystemStatus);
export const fetchActivity = () => api.get('/system/activity').then((r) => r.data as Activity[]);
