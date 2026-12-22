import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { wrap } from './crud';

const sign = (id: string, role: string) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET ?? '', { expiresIn: '7d' });

export const register = wrap(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || password.length < 6)
    return void res.status(400).json({ message: 'name, email and a password of 6+ characters are required' });
  if (await User.findOne({ email: String(email).toLowerCase() }))
    return void res.status(400).json({ message: 'Email already registered' });

  // Admin accounts are never created through the public API (use the seed script)
  const safeRole = role === 'teacher' ? 'teacher' : 'student';
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10), role: safeRole });
  res.status(201).json({ token: sign(String(user._id), user.role), user: { id: user._id, name, email, role: user.role } });
});

export const login = wrap(async (req, res) => {
  const { email, password } = req.body;
  const user: any = await User.findOne({ email: String(email ?? '').toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password ?? ''), user.password)))
    return void res.status(401).json({ message: 'Wrong email or password' });
  res.json({ token: sign(String(user._id), user.role), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});
