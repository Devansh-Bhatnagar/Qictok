"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.userId = userId;
const tokens_1 = require("../auth/tokens");
function requireAuth(req, res, next) {
    const header = req.header('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
        res.status(401).json({ error: 'missing_token' });
        return;
    }
    try {
        req.userId = (0, tokens_1.verifyAccessToken)(token).sub;
        next();
    }
    catch {
        res.status(401).json({ error: 'invalid_token' });
    }
}
function userId(req) {
    if (!req.userId)
        throw new Error('requireAuth middleware missing');
    return req.userId;
}
//# sourceMappingURL=auth.js.map