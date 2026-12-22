"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dns_1 = __importDefault(require("dns"));
dns_1.default.setServers(['8.8.8.8', '1.1.1.1']);
require("dotenv/config");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const mongoose_1 = __importDefault(require("mongoose"));
const Course_1 = __importDefault(require("./models/Course"));
const Room_1 = __importDefault(require("./models/Room"));
const Section_1 = __importDefault(require("./models/Section"));
const Teacher_1 = __importDefault(require("./models/Teacher"));
const TimetableEntry_1 = __importDefault(require("./models/TimetableEntry"));
const User_1 = __importDefault(require("./models/User"));
async function seed() {
    await mongoose_1.default.connect(process.env.MONGO_URI);
    await Promise.all([Course_1.default.deleteMany({}), Room_1.default.deleteMany({}), Section_1.default.deleteMany({}),
        Teacher_1.default.deleteMany({}), TimetableEntry_1.default.deleteMany({}), User_1.default.deleteMany({})]);
    const [ali, sara, usman] = await Teacher_1.default.create([
        { name: 'Dr. Ali', department: 'CS', availableDays: [0, 1, 2, 3], maxLecturesPerDay: 3 },
        { name: 'Ms. Sara', department: 'CS', availableDays: [0, 1, 2, 3, 4], maxLecturesPerDay: 4 },
        { name: 'Mr. Usman', department: 'CS', availableDays: [1, 2, 3, 4], maxLecturesPerDay: 4 },
    ]);
    await Room_1.default.create([
        { name: 'R-101', capacity: 60, type: 'lecture' }, { name: 'R-102', capacity: 45, type: 'lecture' },
        { name: 'R-103', capacity: 45, type: 'lecture' }, { name: 'Lab-1', capacity: 40, type: 'lab' },
        { name: 'Lab-2', capacity: 40, type: 'lab' },
    ]);
    const [s7a, s7b] = await Section_1.default.create([
        { name: 'BSCS-7A', strength: 35 }, { name: 'BSCS-7B', strength: 38 },
    ]);
    const mk = (code, title, creditHours, type, teacher, section) => ({ code, title, creditHours, type, teacher: teacher._id, section: section._id });
    await Course_1.default.create([
        mk('CSC337', 'Advanced Web Technologies', 3, 'theory', ali, s7a),
        mk('CSC337L', 'Web Technologies Lab', 1, 'lab', ali, s7a),
        mk('CSC310', 'Design of Algorithms', 3, 'theory', sara, s7a),
        mk('CSC312', 'Operating Systems', 3, 'theory', usman, s7a),
        mk('CSC337', 'Advanced Web Technologies', 3, 'theory', ali, s7b),
        mk('CSC337L', 'Web Technologies Lab', 1, 'lab', sara, s7b),
        mk('CSC310', 'Design of Algorithms', 3, 'theory', usman, s7b),
        mk('CSC312', 'Operating Systems', 3, 'theory', sara, s7b),
    ]);
    const hash = (p) => bcryptjs_1.default.hash(p, 10);
    await User_1.default.create([
        { name: 'Admin', email: 'admin@clashfree.com', password: await hash('admin123'), role: 'admin' },
        { name: 'Dr. Ali', email: 'ali@clashfree.com', password: await hash('teacher123'), role: 'teacher', teacher: ali._id },
        { name: 'Student 7A', email: 'student7a@clashfree.com', password: await hash('student123'), role: 'student', section: s7a._id },
    ]);
    console.log('Seed done. Logins:\n  admin@clashfree.com / admin123\n  ali@clashfree.com / teacher123\n  student7a@clashfree.com / student123');
    await mongoose_1.default.disconnect();
}
seed().catch((e) => { console.error(e); process.exit(1); });
