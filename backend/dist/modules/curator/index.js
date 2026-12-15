"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.curatorModule = void 0;
const context_1 = require("../../core/modules/context");
const hub_1 = require("../../core/realtime/hub");
const curator_1 = require("./curator");
exports.curatorModule = {
    id: 'curator',
    version: '1.0.0',
    dependsOn: ['core-auth'],
    register() {
        context_1.services.provide('curator.rerankAndPush', curator_1.rerankAndPush);
        (0, hub_1.onClientMessage)('context', async (uid, msg) => {
            await (0, curator_1.rerankAndPush)(uid, {
                mood: msg.mood,
                localHour: typeof msg.localHour === 'number' ? msg.localHour : undefined,
                dayOfWeek: typeof msg.dayOfWeek === 'number' ? msg.dayOfWeek : undefined,
                locationType: msg.locationType,
            }, 'client_context');
        });
    },
};
//# sourceMappingURL=index.js.map