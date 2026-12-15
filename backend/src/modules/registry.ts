import type { BackendModule } from '../core/modules/types';
import { resolveModules } from '../core/modules/resolve';
import { coreModule } from './core';
import { splashModule } from './splash';
import { coreAuthModule } from './core-auth';
import { onboardingModule } from './onboarding';
import { permissionsModule } from './permissions';
import { curatorModule } from './curator';
import { feedModule } from './feed';
import { emotionModule } from './emotion';
import { gestureModule } from './gesture';
import { voiceSearchModule } from './voice-search';
import { storiesProfileModule } from './stories-profile';
import { creatorUploadModule } from './creator-upload';
import { filtersModule } from './filters';
import { arEffectsModule } from './ar-effects';
import { backgroundReplaceModule } from './background-replace';
import { notificationsModule } from './notifications';
import { settingsModule } from './settings';
import { chatModule } from './chat';
import { callingModule } from './calling';
import { commentsModule } from './comments';
import { shareModule } from './share';

/**
 * Every module in QICTOK, in dependency / boot order.
 * Comment out a module or override MODULES_ENABLED to add or remove features.
 */
export const MODULES: BackendModule[] = [
  coreModule,
  splashModule,
  coreAuthModule,
  onboardingModule,
  permissionsModule,
  curatorModule,
  feedModule,
  emotionModule,
  gestureModule,
  voiceSearchModule,
  storiesProfileModule,
  creatorUploadModule,
  filtersModule,
  arEffectsModule,
  backgroundReplaceModule,
  notificationsModule,
  settingsModule,
  chatModule,
  callingModule,
  // Optional modules (off unless explicitly listed in MODULES_ENABLED or set to 'all'):
  commentsModule,
  shareModule,
];

export const DEFAULT_MODULES = MODULES.filter(
  (m) => m.id !== 'comments' && m.id !== 'share',
).map((m) => m.id);

export function loadModules(raw = process.env.MODULES_ENABLED): BackendModule[] {
  const wanted =
    raw === 'all'
      ? MODULES.map((m) => m.id)
      : raw && raw.trim()
        ? raw.split(',').map((s) => s.trim()).filter(Boolean)
        : DEFAULT_MODULES;
  return resolveModules(MODULES, new Set(wanted));
}
