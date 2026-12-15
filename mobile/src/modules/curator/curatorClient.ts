import { realtime } from '../../core/services/realtime';
import type { Mood } from '../../core/state/session';

export function emitContextShift(mood: Mood) {
  realtime.send({
    type: 'context',
    mood,
    localHour: new Date().getHours(),
    dayOfWeek: new Date().getDay(),
    locationType: 'home',
  });
}

export function subscribeFeedRerank(cb: (items: any[], context: any) => void): () => void {
  return realtime.on('feed:rerank', (evt) => {
    if (Array.isArray(evt.items)) {
      cb(evt.items, evt.context);
    }
  });
}
