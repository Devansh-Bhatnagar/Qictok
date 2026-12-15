import { config } from '../config';
import { emitToUser, emitToUsers, isOnline, onClientMessage } from '../realtime/hub';
import type { ModuleContext, ServiceRegistry } from './types';

function createServices(): ServiceRegistry {
  const map = new Map<string, unknown>();
  return {
    provide: (name, service) => void map.set(name, service),
    get: <T>(name: string) => map.get(name) as T | undefined,
  };
}

/**
 * One service registry per process. Modules call optional partners through it (for example
 * services.get('notifications.notify')), so a partner that is switched off is simply absent.
 */
export const services = createServices();

export function createContext(enabled: string[]): ModuleContext {
  return {
    config,
    enabled,
    isEnabled: (id) => enabled.includes(id),
    services,
    realtime: { emitToUser, emitToUsers, onClientMessage, isOnline },
    // eslint-disable-next-line no-console
    log: (...a) => console.log('[qictok]', ...a),
  };
}
