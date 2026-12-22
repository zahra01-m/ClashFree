import dns from 'dns';
dns.setServers(['8.8.8.8','1.1.1.1']);
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Course from './models/Course';
import Room from './models/Room';
import Section from './models/Section';
import Teacher from './models/Teacher';
import TimetableEntry from './models/TimetableEntry';
import User from './models/User';

async function seed() {
  await mongoose.connect(process.env.MONGO_URI as string);
  await Promise.all([Course.deleteMany({}), Room.deleteMany({}), Section.deleteMany({}),
    Teacher.deleteMany({}), TimetableEntry.deleteMany({}), User.deleteMany({})]);

  const [ali, sara, usman]: any[] = await Teacher.create([
    { name: 'Dr. Ali', department: 'CS', availableDays: [0, 1, 2, 3], maxLecturesPerDay: 3 },
    { name: 'Ms. Sara', department: 'CS', availableDays: [0, 1, 2, 3, 4], maxLecturesPerDay: 4 },
    { name: 'Mr. Usman', department: 'CS', availableDays: [1, 2, 3, 4], maxLecturesPerDay: 4 },
  ]);
  await Room.create([
    { name: 'R-101', capacity: 60, type: 'lecture' }, { name: 'R-102', capacity: 45, type: 'lecture' },
    { name: 'R-103', capacity: 45, type: 'lecture' }, { name: 'Lab-1', capacity: 40, type: 'lab' },
    { name: 'Lab-2', capacity: 40, type: 'lab' },
  ]);
  const [s7a, s7b]: any[] = await Section.create([
    { name: 'BSCS-7A', strength: 35 }, { name: 'BSCS-7B', strength: 38 },
  ]);
  const mk = (code: string, title: string, creditHours: number, type: string, teacher: any, section: any) =>
    ({ code, title, creditHours, type, teacher: teacher._id, section: section._id });
  await Course.create([
    mk('CSC337', 'Advanced Web Technologies', 3, 'theory', ali, s7a),
    mk('CSC337L', 'Web Technologies Lab', 1, 'lab', ali, s7a),
    mk('CSC310', 'Design of Algorithms', 3, 'theory', sara, s7a),
    mk('CSC312', 'Operating Systems', 3, 'theory', usman, s7a),
    mk('CSC337', 'Advanced Web Technologies', 3, 'theory', ali, s7b),
    mk('CSC337L', 'Web Technologies Lab', 1, 'lab', sara, s7b),
    mk('CSC310', 'Design of Algorithms', 3, 'theory', usman, s7b),
    mk('CSC312', 'Operating Systems', 3, 'theory', sara, s7b),
  ]);

  const hash = (p: string) => bcrypt.hash(p, 10);
  await User.create([
    { name: 'Admin', email: 'admin@clashfree.com', password: await hash('admin123'), role: 'admin' },
    { name: 'Dr. Ali', email: 'ali@clashfree.com', password: await hash('teacher123'), role: 'teacher', teacher: ali._id },
    { name: 'Student 7A', email: 'student7a@clashfree.com', password: await hash('student123'), role: 'student', section: s7a._id },
  ]);

  console.log('Seed done. Logins:\n  admin@clashfree.com / admin123\n  ali@clashfree.com / teacher123\n  student7a@clashfree.com / student123');
  await mongoose.disconnect();
}
seed().catch((e) => { console.error(e); process.exit(1); });

