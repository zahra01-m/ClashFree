"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const scheduler_1 = require("./scheduler");
const teachers = [
    { id: 't1', name: 'Dr. Ali', availableDays: [0, 1, 2], maxPerDay: 3 },
    { id: 't2', name: 'Ms. Sara', availableDays: [0, 1, 2, 3, 4], maxPerDay: 4 },
];
const rooms = [
    { id: 'r1', name: 'R-101', capacity: 60, type: 'lecture' },
    { id: 'r2', name: 'Lab-1', capacity: 40, type: 'lab' },
];
const sections = [{ id: 's1', name: 'BSCS-7A', strength: 35 }, { id: 's2', name: 'BSCS-7B', strength: 38 }];
const courses = [
    { id: 'c1', code: 'CSC337', creditHours: 3, type: 'theory', teacherId: 't1', sectionId: 's1' },
    { id: 'c2', code: 'CSC337L', creditHours: 1, type: 'lab', teacherId: 't2', sectionId: 's1' },
    { id: 'c3', code: 'CSC310', creditHours: 3, type: 'theory', teacherId: 't1', sectionId: 's2' },
];
const r = (0, scheduler_1.generate)({ teachers, rooms, sections, courses });
console.log('generate ok:', r.ok, r.ok ? r.stats : r);
if (r.ok) {
    const entries = r.entries.map((e, i) => ({ ...e, id: `e${i}` }));
    const a = entries.find((e) => e.teacherId === 't1');
    const b = entries.find((e) => e.teacherId === 't1' && e.id !== a.id);
    console.log('move onto own teacher clash ->', (0, scheduler_1.checkMove)({
        teachers, rooms, sections, entries, moved: { id: b.id, day: a.day, startSlot: a.startSlot }
    }));
}
console.log('impossible ->', (0, scheduler_1.generate)({ teachers, rooms,
    sections: [{ id: 's1', name: 'BSCS-7A', strength: 90 }], courses: [courses[1]] }));
