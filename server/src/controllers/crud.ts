import { Request, RequestHandler, Response } from 'express';
import { Model } from 'mongoose';

/** Express 4 does not catch async errors, so forward them to errorHandler. */
export const wrap = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { fn(req, res).catch(next); };

export interface Hooks {
  /** return a message to block the delete (409), or null to allow it */
  canDelete?: (id: string) => Promise<string | null>;
  /** cleanup after a successful delete */
  afterDelete?: (id: string) => Promise<unknown>;
}

/** One reusable CRUD set (GET list, GET one, POST, PUT, DELETE) for any model. */
export function crud(model: Model<any>, populate = '', hooks: Hooks = {}) {
  const withPop = (q: any) => (populate ? q.populate(populate) : q);
  return {
    list: wrap(async (_req, res) => { res.json(await withPop(model.find().sort({ _id: 1 })).lean()); }),
    get: wrap(async (req, res) => {
      const doc = await withPop(model.findById(req.params.id)).lean();
      if (!doc) return void res.status(404).json({ message: 'Not found' });
      res.json(doc);
    }),
    create: wrap(async (req, res) => { res.status(201).json(await model.create(req.body)); }),
    update: wrap(async (req, res) => {
      const doc = await model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!doc) return void res.status(404).json({ message: 'Not found' });
      res.json(doc);
    }),
    remove: wrap(async (req, res) => {
      const blocked = hooks.canDelete ? await hooks.canDelete(req.params.id) : null;
      if (blocked) return void res.status(409).json({ message: blocked });
      const doc = await model.findByIdAndDelete(req.params.id);
      if (!doc) return void res.status(404).json({ message: 'Not found' });
      if (hooks.afterDelete) await hooks.afterDelete(req.params.id);
      res.json({ message: 'Deleted' });
    }),
  };
}
