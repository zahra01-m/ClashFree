import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Request } from 'express';
import User from '../models/User';
import { wrap } from './crud';

const ROLES = ['admin', 'teacher', 'student'];
const meId = (req: Request): string => String((req as any).user?.id ?? (req as any).userId ?? '');

/** A teacher account links to a Teacher, a student account to a Section, an admin to neither. */
function linkFields(role: string, teacher?: string, section?: string) {
  const set: Record<string, unknown> = {};
  const unset: Record<string, 1> = {};
  if (role === 'teacher') { if (teacher) set.teacher = teacher; unset.section = 1; }
  else if (role === 'student') { if (section) set.section = section; unset.teacher = 1; }
  else { unset.teacher = 1; unset.section = 1; }
  return { set, unset };
}

const clean = (u: any) => { const o = u.toObject ? u.toObject() : u; delete o.password; return o; };

export const listUsers = wrap(async (_req, res) => {
  res.json(await User.find().select('-password').populate('teacher section').sort({ _id: 1 }).lean());
});

export const getUser = wrap(async (req, res) => {
  const u = await User.findById(req.params.id).select('-password').populate('teacher section').lean();
  if (!u) return void res.status(404).json({ message: 'Not found' });
  res.json(u);
});

export const createUser = wrap(async (req, res) => {
  const { name, email, password, role = 'student', teacher, section } = req.body;
  if (!name || !email || !password || String(password).length < 6)
    return void res.status(400).json({ message: 'name, email and a password of 6+ characters are required' });
  if (!ROLES.includes(role)) return void res.status(400).json({ message: 'Invalid role' });
  if (await User.findOne({ email: String(email).toLowerCase() }))
    return void res.status(400).json({ message: 'Email already registered' });

  const { set } = linkFields(role, teacher, section);
  const user = await User.create({ name, email, role, password: await bcrypt.hash(String(password), 10), ...set });
  res.status(201).json(clean(user));
});

export const updateUser = wrap(async (req, res) => {
  const id = req.params.id;
  const existing = await User.findById(id);
  if (!existing) return void res.status(404).json({ message: 'Not found' });

  const { name, email, password, role = existing.role, teacher, section } = req.body;
  if (!ROLES.includes(role)) return void res.status(400).json({ message: 'Invalid role' });
  if (id === meId(req) && role !== 'admin')
    return void res.status(400).json({ message: 'You cannot remove your own admin role.' });
  if (email) {
    const other = await User.findOne({ email: String(email).toLowerCase(), _id: { $ne: id } });
    if (other) return void res.status(400).json({ message: 'Email already registered' });
  }
  if (password && String(password).length < 6)
    return void res.status(400).json({ message: 'Password must be 6+ characters' });

  const { set, unset } = linkFields(role, teacher, section);
  const $set: Record<string, unknown> = { ...set, role };
  if (name) $set.name = name;
  if (email) $set.email = String(email).toLowerCase();
  if (password) $set.password = await bcrypt.hash(String(password), 10);

  const user = await User.findByIdAndUpdate(id, { $set, $unset: unset }, { new: true, runValidators: true })
    .select('-password').populate('teacher section');
  res.json(user);
});

export const removeUser = wrap(async (req, res) => {
  const id = req.params.id;
  if (id === meId(req)) return void res.status(409).json({ message: 'You cannot delete your own account.' });
  const target = await User.findById(id);
  if (!target) return void res.status(404).json({ message: 'Not found' });
  if (target.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1)
    return void res.status(409).json({ message: 'This is the last admin account and cannot be deleted.' });
  await target.deleteOne();
  res.json({ message: 'Deleted' });
});

/** PUT /api/account/password - any logged-in user changes their own password. */
export const changePassword = wrap(async (req, res) => {
  let id = '';
  try {
    const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    id = String((jwt.verify(token, process.env.JWT_SECRET ?? '') as any).id);
  } catch { return void res.status(401).json({ message: 'Please log in again.' }); }

  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || String(newPassword).length < 6)
    return void res.status(400).json({ message: 'Current password and a new password of 6+ characters are required' });

  const user: any = await User.findById(id);
  // 400 (not 401) so the client does not treat a typo as an expired login
  if (!user || !(await bcrypt.compare(String(currentPassword), user.password)))
    return void res.status(400).json({ message: 'Current password is wrong' });

  user.password = await bcrypt.hash(String(newPassword), 10);
  await user.save();
  res.json({ message: 'Password changed' });
});
