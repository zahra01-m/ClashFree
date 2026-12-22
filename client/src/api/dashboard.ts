import api from './axios';

export interface Stats {
  teachers: number; rooms: number; sections: number; courses: number;
  labCourses: number; theoryCourses: number; entries: number;
  users: { admins: number; teachers: number; students: number };
  unlinkedUsers: number;
  perDay: number[];
  heatmap: number[][];
  topTeachers: { name: string; hours: number }[];
  roomUsage: { name: string; hours: number; percent: number }[];
}
export const fetchStats = () => api.get('/dashboard/stats').then((r) => r.data as Stats);
