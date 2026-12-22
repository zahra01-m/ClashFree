"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.securityHeaders = securityHeaders;
exports.rateLimit = rateLimit;
/** Basic security headers on every API response (no extra package needed). */
function securityHeaders(req, res, next) {
    res.removeHeader('X-Powered-By');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (String(req.headers['x-forwarded-proto'] ?? '') === 'https') {
        res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
    }
    next();
}
/**
 * Limits how many requests one client may send in a time window (protects login from password guessing).
 * Kept in memory, so it resets when the server restarts. Behind Render's proxy the real address is in x-forwarded-for.
 */
function rateLimit(opts) {
    const hits = new Map();
    return (req, res, next) => {
        const now = Date.now();
        if (hits.size > 5000)
            for (const [k, v] of hits)
                if (v.reset < now)
                    hits.delete(k);
        const key = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.ip || 'unknown';
        let h = hits.get(key);
        if (!h || h.reset < now) {
            h = { count: 0, reset: now + opts.windowMs };
            hits.set(key, h);
        }
        h.count++;
        res.setHeader('X-RateLimit-Limit', String(opts.max));
        res.setHeader('X-RateLimit-Remaining', String(Math.max(0, opts.max - h.count)));
        if (h.count > opts.max) {
            res.setHeader('Retry-After', String(Math.ceil((h.reset - now) / 1000)));
            return void res.status(429).json({ message: opts.message });
        }
        next();
    };
}
