"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
function errorHandler(err, _req, res, _next) {
    if (err.name === 'ValidationError')
        return res.status(400).json({ message: err.message });
    if (err.name === 'CastError')
        return res.status(400).json({ message: 'Invalid id' });
    if (err.code === 11000)
        return res.status(400).json({ message: 'That value already exists' });
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
}
