import type { Express } from 'express';
import type { config } from '../config';
import type { ClientHandler } from '../realtime/hub';

/** Shared services a module offers to others (looked up by name, so modules never import each other's internals). */
export interface ServiceRegistry {
  provide<T>(name: string, service: T): void;
  get<T>(name: string): T | undefined;
}

export interface ModuleContext {
  config: typeof config;
  /** Ids of all enabled modules, in start order. */
  enabled: string[];
  isEnabled(id: string): boolean;
  services: ServiceRegistry;
  realtime: {
    emitToUser(userId: string, event: Record<string, unknown>): void;
    emitToUsers(userIds: string[], event: Record<string, unknown>): void;
    onClientMessage(type: string, handler: ClientHandler): void;
    isOnline(userId: string): boolean;
  };
  log(...args: unknown[]): void;
}

/** Backend half of a plug-and-play module (Module Plan 1.4). */
export interface BackendModule {
  id: string;
  version: string;
  dependsOn: string[];
  /** Folder with this module's SQL migrations, relative to backend/ (run with npm run migrate:module -- <id>). */
  migrationsDir?: string;
  /** Mount routes. URLs stay as they were before the split. */
  register(app: Express, ctx: ModuleContext): void;
  /** Background jobs; return a stop function. */
  startJobs?(ctx: ModuleContext): () => void;
}
