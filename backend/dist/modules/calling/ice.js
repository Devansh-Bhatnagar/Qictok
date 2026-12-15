"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildIceServers = buildIceServers;
const node_crypto_1 = __importDefault(require("node:crypto"));
const config_1 = require("../../core/config");
/**
 * Generates ephemeral coturn static-auth-secret HMAC-SHA1 credentials
 * paired with public STUN fallback servers.
 */
function buildIceServers(userId, nowSec = Math.floor(Date.now() / 1000)) {
    const servers = config_1.config.calls.stunUrls.map((url) => ({ urls: url }));
    if (config_1.config.calls.turnUrls.length > 0 && config_1.config.calls.turnSecret) {
        const expiry = nowSec + config_1.config.calls.turnTtlSeconds;
        const username = `${expiry}:${userId}`;
        const credential = node_crypto_1.default
            .createHmac('sha1', config_1.config.calls.turnSecret)
            .update(username)
            .digest('base64');
        servers.push({
            urls: config_1.config.calls.turnUrls,
            username,
            credential,
        });
    }
    return servers;
}
//# sourceMappingURL=ice.js.map