import { NextFunction, Response } from 'express';
import { AuthRequest } from './auth';

export const allowRoles = (...roles: string[]) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role))
      return res.status(403).json({ message: 'You do not have permission' });
    next();
  };
