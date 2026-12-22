import api from './axios';

export type Row = Record<string, any>;
export interface Option { value: string; label: string }

export const listItems = (endpoint: string) => api.get(endpoint).then((r) => r.data as Row[]);
export const createItem = (endpoint: string, body: Row) => api.post(endpoint, body).then((r) => r.data);
export const updateItem = (endpoint: string, id: string, body: Row) =>
  api.put(`${endpoint}/${id}`, body).then((r) => r.data);
export const removeItem = (endpoint: string, id: string) => api.delete(`${endpoint}/${id}`).then((r) => r.data);
