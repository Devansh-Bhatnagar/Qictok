"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseEnabled = parseEnabled;
exports.resolveModules = resolveModules;
function parseEnabled(raw, defaults) {
    const v = (raw ?? '').trim();
    if (!v)
        return new Set(Object.entries(defaults).filter(([, on]) => on).map(([id]) => id));
    if (v === 'all')
        return new Set(Object.keys(defaults));
    const set = new Set(v.split(',').map((s) => s.trim()).filter(Boolean));
    set.add('core');
    return set;
}
function resolveModules(installed, enabled) {
    const byId = new Map(installed.map((m) => [m.id, m]));
    for (const id of enabled)
        if (!byId.has(id))
            throw new Error(`Module "${id}" is enabled but not installed.`);
    const active = installed.filter((m) => enabled.has(m.id));
    for (const m of active) {
        for (const dep of m.dependsOn) {
            if (!byId.has(dep))
                throw new Error(`Module "${m.id}" needs "${dep}", which is not installed.`);
            if (!enabled.has(dep))
                throw new Error(`Module "${m.id}" needs "${dep}" (switched off). Turn "${dep}" on or turn "${m.id}" off.`);
        }
    }
    const out = [];
    const state = new Map();
    const visit = (m, path) => {
        const s = state.get(m.id);
        if (s === 'done')
            return;
        if (s === 'visiting')
            throw new Error(`Dependency cycle: ${[...path, m.id].join(' -> ')}`);
        state.set(m.id, 'visiting');
        for (const dep of m.dependsOn)
            visit(byId.get(dep), [...path, m.id]);
        state.set(m.id, 'done');
        out.push(m);
    };
    for (const m of active)
        visit(m, []);
    return out;
}
//# sourceMappingURL=resolve.js.map