"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpError = void 0;
exports.parse = parse;
exports.errorHandler = errorHandler;
const zod_1 = require("zod");
class HttpError extends Error {
    status;
    code;
    constructor(status, code, message) {
        super(message ?? code);
        this.status = status;
        this.code = code;
    }
}
exports.HttpError = HttpError;
function parse(schema, data) {
    const result = schema.safeParse(data);
    if (!result.success)
        throw result.error;
    return result.data;
}
function errorHandler(err, _req, res, _next) {
    if (err instanceof zod_1.ZodError) {
        res.status(400).json({ error: 'validation_error', issues: err.issues });
        return;
    }
    if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.code, message: err.message });
        return;
    }
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
}
//# sourceMappingURL=errors.js.map