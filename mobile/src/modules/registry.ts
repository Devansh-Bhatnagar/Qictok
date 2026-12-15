import { config } from '../core/config';
import { setSlotEntries, type SlotEntry } from '../core/slots/SlotHost';
import type { MobileModule } from './types';
import { DEFAULT_MOBILE_MODULES } from './modules.config';
import { parseEnabled, resolveModules } from './resolve';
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
import { backgroundReplaceModule } from './background-replace';
import { arEffectsModule } from './ar-effects';
import { notificationsModule } from './notifications';
import { settingsModule } from './settings';
import { chatModule } from './chat';
import { callingModule } from './calling';
import { commentsModule } from './comments';
import { shareModule } from './share';

export const MOBILE_MODULES: MobileModule[] = [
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
  backgroundReplaceModule,
  arEffectsModule,
  notificationsModule,
  settingsModule,
  chatModule,
  callingModule,
  commentsModule,
  shareModule,
];

export function bootMobileModules(rawEnabled = config.modulesEnabled): MobileModule[] {
  const enabledSet = parseEnabled(rawEnabled, DEFAULT_MOBILE_MODULES);
  const resolved = resolveModules(MOBILE_MODULES, enabledSet);

  const slots = new Map<string, SlotEntry[]>();
  for (const mod of resolved) {
    for (const c of mod.slots ?? []) {
      const list = slots.get(c.slot) ?? [];
      list.push({ id: c.id, order: c.order ?? 100, render: c.render });
      slots.set(c.slot, list);
    }
  }
  setSlotEntries(slots);
  return resolved;
}
