"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_MODULES = exports.MODULES = void 0;
exports.loadModules = loadModules;
const resolve_1 = require("../core/modules/resolve");
const core_1 = require("./core");
const splash_1 = require("./splash");
const core_auth_1 = require("./core-auth");
const onboarding_1 = require("./onboarding");
const permissions_1 = require("./permissions");
const curator_1 = require("./curator");
const feed_1 = require("./feed");
const emotion_1 = require("./emotion");
const gesture_1 = require("./gesture");
const voice_search_1 = require("./voice-search");
const stories_profile_1 = require("./stories-profile");
const creator_upload_1 = require("./creator-upload");
const filters_1 = require("./filters");
const ar_effects_1 = require("./ar-effects");
const background_replace_1 = require("./background-replace");
const notifications_1 = require("./notifications");
const settings_1 = require("./settings");
const chat_1 = require("./chat");
const calling_1 = require("./calling");
const comments_1 = require("./comments");
const share_1 = require("./share");
/**
 * Every module in QICTOK, in dependency / boot order.
 * Comment out a module or override MODULES_ENABLED to add or remove features.
 */
exports.MODULES = [
    core_1.coreModule,
    splash_1.splashModule,
    core_auth_1.coreAuthModule,
    onboarding_1.onboardingModule,
    permissions_1.permissionsModule,
    curator_1.curatorModule,
    feed_1.feedModule,
    emotion_1.emotionModule,
    gesture_1.gestureModule,
    voice_search_1.voiceSearchModule,
    stories_profile_1.storiesProfileModule,
    creator_upload_1.creatorUploadModule,
    filters_1.filtersModule,
    ar_effects_1.arEffectsModule,
    background_replace_1.backgroundReplaceModule,
    notifications_1.notificationsModule,
    settings_1.settingsModule,
    chat_1.chatModule,
    calling_1.callingModule,
    // Optional modules (off unless explicitly listed in MODULES_ENABLED or set to 'all'):
    comments_1.commentsModule,
    share_1.shareModule,
];
exports.DEFAULT_MODULES = exports.MODULES.filter((m) => m.id !== 'comments' && m.id !== 'share').map((m) => m.id);
function loadModules(raw = process.env.MODULES_ENABLED) {
    const wanted = raw === 'all'
        ? exports.MODULES.map((m) => m.id)
        : raw && raw.trim()
            ? raw.split(',').map((s) => s.trim()).filter(Boolean)
            : exports.DEFAULT_MODULES;
    return (0, resolve_1.resolveModules)(exports.MODULES, new Set(wanted));
}
//# sourceMappingURL=registry.js.map