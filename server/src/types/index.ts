// Shared TypeScript interfaces: the data shapes of the models and of the API requests / responses.
export type Role = 'admin' | 'teacher' | 'student';
export type RoomType = 'lecture' | 'lab';
export type CourseType = 'theory' | 'lab';

export interface IUser { _id: string; name: string; email: string; password: string; role: Role; teacher?: string; section?: string }
export interface ITeacher { _id: string; name: string; department?: string; availableDays: number[]; maxLecturesPerDay: number }
export interface IRoom { _id: string; name: string; capacity: number; type: RoomType }
export interface ISection { _id: string; name: string; strength: number }
export interface ICourse { _id: string; code: string; title: string; creditHours: number; type: CourseType; teacher: string; section: string }
export interface ITimetableEntry { _id: string; course: string; teacher: string; room: string; section: string; day: number; startSlot: number; duration: 1 | 3 }

// request bodies
export interface LoginBody { email: string; password: string }
export interface RegisterBody extends LoginBody { name: string; role?: 'teacher' | 'student' }
export interface MoveBody { entryId?: string; day: number; startSlot: number }

// responses
export interface AuthResponse { token: string; user: { id: string; name: string; email: string; role: Role } }
export interface CheckResult { valid: boolean; reason?: string }
export interface GenerateResult { message: string; count: number }
export interface ApiError { message: string; errors?: string[] }

/** JWT payload created at login */
export interface JwtPayload { id: string; role: Role }
