import { useState } from 'react';
import ResourceManager, { DAY_NAMES, type Column, type Field } from '../components/ResourceManager';
import { Badge, PageHeader } from '../components/ui';

// Field/column lists are defined outside the component so they keep the same identity between renders.
const TEACHER_FIELDS: Field[] = [
  { key: 'name', label: 'Name', type: 'text', required: true },
  { key: 'department', label: 'Department', type: 'text' },
  { key: 'availableDays', label: 'Available days', type: 'days' },
  { key: 'maxLecturesPerDay', label: 'Max lectures per day', type: 'number', default: 4, min: 1, required: true },
];
const TEACHER_COLS: Column[] = [
  { label: 'Name', render: (r) => r.name },
  { label: 'Department', render: (r) => r.department },
  { label: 'Available days', render: (r) => (r.availableDays as number[]).map((d) => DAY_NAMES[d]).join(', ') },
  { label: 'Max/day', render: (r) => r.maxLecturesPerDay },
];

const ROOM_FIELDS: Field[] = [
  { key: 'name', label: 'Room name', type: 'text', required: true },
  { key: 'capacity', label: 'Capacity', type: 'number', min: 1, required: true },
  { key: 'type', label: 'Type', type: 'select', default: 'lecture',
    options: [{ value: 'lecture', label: 'Lecture room' }, { value: 'lab', label: 'Lab' }] },
];
const ROOM_COLS: Column[] = [
  { label: 'Name', render: (r) => r.name },
  { label: 'Capacity', render: (r) => r.capacity },
  { label: 'Type', render: (r) => <Badge tone={r.type === 'lab' ? 'violet' : 'sky'}>{r.type}</Badge> },
];

const SECTION_FIELDS: Field[] = [
  { key: 'name', label: 'Section name (e.g. BSCS-7A)', type: 'text', required: true },
  { key: 'strength', label: 'Strength (students)', type: 'number', min: 1, required: true },
];
const SECTION_COLS: Column[] = [
  { label: 'Name', render: (r) => r.name },
  { label: 'Strength', render: (r) => r.strength },
];

const COURSE_FIELDS: Field[] = [
  { key: 'code', label: 'Course code', type: 'text', required: true },
  { key: 'title', label: 'Title', type: 'text', required: true },
  { key: 'creditHours', label: 'Credit hours (a lab is always one 3-hour session)', type: 'number', default: 3, min: 1, required: true },
  { key: 'type', label: 'Type', type: 'select', default: 'theory',
    options: [{ value: 'theory', label: 'Theory' }, { value: 'lab', label: 'Lab' }] },
  { key: 'teacher', label: 'Teacher', type: 'select', required: true, ref: { endpoint: '/teachers', labelKey: 'name' } },
  { key: 'section', label: 'Section', type: 'select', required: true, ref: { endpoint: '/sections', labelKey: 'name' } },
];
const COURSE_COLS: Column[] = [
  { label: 'Code', render: (r) => r.code },
  { label: 'Title', render: (r) => r.title },
  { label: 'Credits', render: (r) => r.creditHours },
  { label: 'Type', render: (r) => <Badge tone={r.type === 'lab' ? 'violet' : 'indigo'}>{r.type}</Badge> },
  { label: 'Teacher', render: (r) => r.teacher?.name },
  { label: 'Section', render: (r) => r.section?.name },
];

const USER_FIELDS: Field[] = [
  { key: 'name', label: 'Full name', type: 'text', required: true },
  { key: 'email', label: 'Email', type: 'text', required: true },
  { key: 'password', label: 'Password (6+ characters; leave empty when editing to keep it)', type: 'password' },
  { key: 'role', label: 'Role', type: 'select', default: 'student',
    options: [{ value: 'student', label: 'Student' }, { value: 'teacher', label: 'Teacher' }, { value: 'admin', label: 'Admin' }] },
  { key: 'teacher', label: 'Teacher profile (for role Teacher)', type: 'select', ref: { endpoint: '/teachers', labelKey: 'name' } },
  { key: 'section', label: 'Section (for role Student)', type: 'select', ref: { endpoint: '/sections', labelKey: 'name' } },
];
const USER_COLS: Column[] = [
  { label: 'Name', render: (r) => r.name },
  { label: 'Email', render: (r) => r.email },
  { label: 'Role', render: (r) => <Badge tone={r.role === 'admin' ? 'rose' : r.role === 'teacher' ? 'indigo' : 'emerald'}>{r.role}</Badge> },
  { label: 'Linked to', render: (r) => r.teacher?.name ?? r.section?.name ?? (r.role === 'admin' ? '-' : <Badge tone="amber">not linked</Badge>) },
];

const TABS = [
  { id: 'teachers', label: 'Teachers', title: 'teacher', endpoint: '/teachers', fields: TEACHER_FIELDS, columns: TEACHER_COLS },
  { id: 'rooms', label: 'Rooms', title: 'room', endpoint: '/rooms', fields: ROOM_FIELDS, columns: ROOM_COLS },
  { id: 'sections', label: 'Sections', title: 'section', endpoint: '/sections', fields: SECTION_FIELDS, columns: SECTION_COLS },
  { id: 'courses', label: 'Courses', title: 'course', endpoint: '/courses', fields: COURSE_FIELDS, columns: COURSE_COLS },
  { id: 'users', label: 'Users', title: 'user', endpoint: '/users', fields: USER_FIELDS, columns: USER_COLS },
];

export default function ManageData() {
  const [tabId, setTabId] = useState('teachers');
  const tab = TABS.find((t) => t.id === tabId) ?? TABS[0];

  return (
    <div className="space-y-5">
      <PageHeader title="Manage data" subtitle="After changing data, go to Timetable and press Generate again." />
      <div className="anim-fade-up inline-flex flex-wrap gap-1 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTabId(t.id)}
            className={`btn-press rounded-xl px-4 py-2 text-sm font-medium transition ${
              t.id === tabId ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25' : 'text-slate-600 hover:bg-slate-100'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <ResourceManager key={tab.id} title={tab.title} endpoint={tab.endpoint} fields={tab.fields} columns={tab.columns} />
    </div>
  );
}
