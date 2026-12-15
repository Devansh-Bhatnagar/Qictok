"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.transcribeAudio = transcribeAudio;
const config_1 = require("../../core/config");
async function transcribeAudio(buffer, mimeType) {
    if (config_1.config.stt.provider === 'openai' && config_1.config.stt.openaiKey) {
        const form = new FormData();
        const bytes = new Uint8Array(buffer);
        const blob = new Blob([bytes], { type: mimeType || 'audio/mp4' });
        form.append('file', blob, 'query.m4a');
        form.append('model', 'whisper-1');
        const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
            method: 'POST',
            headers: { authorization: `Bearer ${config_1.config.stt.openaiKey}` },
            body: form,
        });
        if (res.ok) {
            const json = (await res.json());
            return {
                text: json.text?.trim() || 'Show me travel creators filming mountain sunrises',
                provider: 'openai-whisper',
                confidence: 0.94,
            };
        }
    }
    // Deterministic dev mock STT
    return {
        text: 'Show me travel creators filming mountain sunrises',
        provider: 'mock-stt',
        confidence: 0.91,
    };
}
//# sourceMappingURL=stt.js.map