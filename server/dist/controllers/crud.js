"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.wrap = void 0;
exports.crud = crud;
/** Express 4 does not catch async errors, so forward them to errorHandler. */
const wrap = (fn) => (req, res, next) => { fn(req, res).catch(next); };
exports.wrap = wrap;
/** One reusable CRUD set (GET list, GET one, POST, PUT, DELETE) for any model. */
function crud(model, populate = '', hooks = {}) {
    const withPop = (q) => (populate ? q.populate(populate) : q);
    return {
        list: (0, exports.wrap)(async (_req, res) => { res.json(await withPop(model.find().sort({ _id: 1 })).lean()); }),
        get: (0, exports.wrap)(async (req, res) => {
            const doc = await withPop(model.findById(req.params.id)).lean();
            if (!doc)
                return void res.status(404).json({ message: 'Not found' });
            res.json(doc);
        }),
        create: (0, exports.wrap)(async (req, res) => { res.status(201).json(await model.create(req.body)); }),
        update: (0, exports.wrap)(async (req, res) => {
            const doc = await model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
            if (!doc)
                return void res.status(404).json({ message: 'Not found' });
            res.json(doc);
        }),
        remove: (0, exports.wrap)(async (req, res) => {
            const blocked = hooks.canDelete ? await hooks.canDelete(req.params.id) : null;
            if (blocked)
                return void res.status(409).json({ message: blocked });
            const doc = await model.findByIdAndDelete(req.params.id);
            if (!doc)
                return void res.status(404).json({ message: 'Not found' });
            if (hooks.afterDelete)
                await hooks.afterDelete(req.params.id);
            res.json({ message: 'Deleted' });
        }),
    };
}
