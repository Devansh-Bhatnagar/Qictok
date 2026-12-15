"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.services = void 0;
exports.createContext = createContext;
const config_1 = require("../config");
const hub_1 = require("../realtime/hub");
function createServices() {
    const map = new Map();
    return {
        provide: (name, service) => void map.set(name, service),
        get: (name) => map.get(name),
    };
}
/**
 * One service registry per process. Modules call optional partners through it (for example
 * services.get('notifications.notify')), so a partner that is switched off is simply absent.
 */
exports.services = createServices();
function createContext(enabled) {
    return {
        config: config_1.config,
        enabled,
        isEnabled: (id) => enabled.includes(id),
        services: exports.services,
        realtime: { emitToUser: hub_1.emitToUser, emitToUsers: hub_1.emitToUsers, onClientMessage: hub_1.onClientMessage, isOnline: hub_1.isOnline },
        // eslint-disable-next-line no-console
        log: (...a) => console.log('[qictok]', ...a),
    };
}
//# sourceMappingURL=context.js.map