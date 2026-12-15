#!/usr/bin/env bash
# End-to-end smoke test against a running backend (default http://localhost:4000).
# Requires: curl, node (used for JSON parsing). Demo user must be seeded.
set -euo pipefail
API="${API:-http://localhost:4000}"
PHONE="${PHONE:-+919000000001}"
CODE="${CODE:-123456}"
j() { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const o=JSON.parse(s);console.log($1)})"; }
pass() { printf ' PASS %s\n' "$1"; }

echo "== health"; curl -sf "$API/health" | j 'o.status+" db="+o.db'
echo "== auth: request OTP"; curl -sf -X POST "$API/auth/otp/request" -H 'content-type: application/json' -d "{\"phone\":\"$PHONE\"}" | j 'JSON.stringify(o)'
echo "== auth: wrong OTP"; code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API/auth/otp/verify" -H 'content-type: application/json' -d "{\"phone\":\"$PHONE\",\"code\":\"000000\"}"); [ "$code" = 401 ] && pass "wrong code -> 401"
curl -sf -X POST "$API/auth/otp/request" -H 'content-type: application/json' -d "{\"phone\":\"$PHONE\"}" >/dev/null
LOGIN=$(curl -sf -X POST "$API/auth/otp/verify" -H 'content-type: application/json' -d "{\"phone\":\"$PHONE\",\"code\":\"$CODE\"}")
TOKEN=$(echo "$LOGIN" | j 'o.accessToken'); REFRESH=$(echo "$LOGIN" | j 'o.refreshToken')
echo "$LOGIN" | j '" logged in as @"+o.user.handle+" isNewUser="+o.isNewUser'
echo "== auth: no token"; code=$(curl -s -o /dev/null -w '%{http_code}' "$API/feed"); [ "$code" = 401 ] && pass "no token -> 401"
echo "== auth: refresh"; R2=$(curl -sf -X POST "$API/auth/refresh" -H 'content-type: application/json' -d "{\"refreshToken\":\"$REFRESH\"}"); TOKEN=$(echo "$R2" | j 'o.accessToken'); pass "rotated"
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API/auth/refresh" -H 'content-type: application/json' -d "{\"refreshToken\":\"$REFRESH\"}"); [ "$code" = 401 ] && pass "old refresh token reuse -> 401"
H=(-H "authorization: Bearer $TOKEN" -H 'content-type: application/json')

echo "== me / consents"; curl -sf "${H[@]}" "$API/me/consents" | j 'JSON.stringify(o)'
echo "== feed (relaxed, 9 PM, home)"
curl -sf "${H[@]}" "$API/feed?mood=relaxed&localHour=21&dayOfWeek=4&locationType=home&limit=5" | j 'o.context.moodLabel+" | "+o.context.contextLabel+"\n"+o.items.map(i=>" "+i.score.toFixed(3)+" @"+i.author.handle.padEnd(12)+" "+i.post.caption.padEnd(28)+" -> "+i.reason).join("\n")'
echo "== search/voice (text)"
curl -sf "${H[@]}" -X POST "$API/search/voice" -d '{"text":"Show me travel creators filming mountain sunrises","dayOfWeek":6,"mood":"relaxed"}' | j '" topics="+o.parsed.topics+" wants="+o.parsed.wants+"\n videos="+o.results.videos.length+" creators="+o.results.creators.map(c=>"@"+c.handle).join(",")+" places="+o.results.places.map(p=>p.name).join(",")+"\n "+o.contextChip'
echo "== search/voice (audio, mock STT)"
head -c 2048 /dev/urandom > /tmp/qictok_audio.m4a
curl -sf -H "authorization: Bearer $TOKEN" -X POST "$API/search/voice" -F "audio=@/tmp/qictok_audio.m4a;type=audio/mp4" | j '" transcript=\""+o.transcript.text+"\" provider="+o.transcript.provider'
echo "== profile"; curl -sf "${H[@]}" "$API/profiles/ananya" | j '" "+o.profile.display_name+" @"+o.profile.handle+" followers="+o.profile.followers_count+" arCards="+o.arCards.map(c=>c.title).join(",")+" highlights="+o.highlights.map(h=>h.title).join(",")'
echo "== stories"; curl -sf "${H[@]}" "$API/stories" | j '" rings: "+o.rings.map(r=>r.displayName).join(", ")'
echo "== follow / unfollow"; curl -sf "${H[@]}" -X POST "$API/follows/00000000-0000-4000-8000-000000000007" | j '" "+JSON.stringify(o)'; curl -sf "${H[@]}" -X DELETE "$API/follows/00000000-0000-4000-8000-000000000007" | j '" "+JSON.stringify(o)'
echo "== create post"; curl -sf "${H[@]}" -X POST "$API/posts" -d '{"caption":"Sunset trek in the mountains","tags":["travel"],"media":{"url":"https://example.com/v.mp4"}}' | j '" id="+o.id+" ai_tags="+o.ai_tags'
echo "== reaction (explicit)"; curl -sf "${H[@]}" -X POST "$API/reactions" -d '{"postId":"00000000-0000-4000-a000-000000000002","type":"fire","inputMethod":"air_swipe"}' | j '" "+o.type+" source="+o.source+" via="+o.input_method'
echo "== intent/predict"; curl -sf "${H[@]}" -X POST "$API/intent/predict" -d '{"watchMs":14000,"clipDurationMs":15000,"gestureStart":"long_press","gazeOnScreenRatio":0.95,"mood":"joyful"}' | j '" top="+o.topAction+" suggested="+o.suggestedReaction+" "+JSON.stringify(o.probabilities)'
echo "== emotion/infer (liked, wearable HR)"
curl -sf "${H[@]}" -X POST "$API/emotion/infer" -d '{"postId":"00000000-0000-4000-a000-000000000005","watchCompletion":1,"face":{"smile":0.85,"browFurrow":0.05,"eyeWiden":0.4,"mouthOpen":0.5},"gaze":{"onScreenRatio":0.96,"fixationMs":5200},"heartRate":{"bpm":78,"baselineBpm":66,"source":"wearable","quality":0.9}}' | j '" label="+o.label+" confidence="+o.confidence+" recorded="+o.recorded+" bloom="+(o.ui&&o.ui.bloom)+" signals="+o.signalsUsed'
echo "== emotion/infer (rPPG trace, 72 bpm synthetic)"
TRACE=$(node -e 'const fps=30,g=[];for(let i=0;i<fps*10;i++)g.push(120+0.8*Math.sin(2*Math.PI*1.2*i/fps)+0.1*Math.random());console.log(JSON.stringify({fps,green:g}))')
curl -sf "${H[@]}" -X POST "$API/emotion/infer" -d "{\"postId\":\"00000000-0000-4000-a000-000000000006\",\"face\":{\"smile\":0.1,\"browFurrow\":0.7,\"eyeWiden\":0.1},\"gaze\":{\"onScreenRatio\":0.3,\"fixationMs\":600},\"heartRate\":{\"source\":\"rppg\",\"rppgTrace\":$TRACE}}" | j '" label="+o.label+" confidence="+o.confidence+" heartRateBpm="+o.heartRateBpm+" recorded="+o.recorded'
echo "== reactions summary"; curl -sf "${H[@]}" "$API/reactions/post/00000000-0000-4000-a000-000000000005" | j '" "+JSON.stringify(o.summary)'
echo "== consent off -> emotion blocked"
curl -sf "${H[@]}" -X PUT "$API/me/consents" -d '{"biometrics":false}' >/dev/null
code=$(curl -s -o /dev/null -w '%{http_code}' "${H[@]}" -X POST "$API/emotion/infer" -d '{"postId":"00000000-0000-4000-a000-000000000005","face":{"smile":1,"browFurrow":0,"eyeWiden":0}}'); [ "$code" = 403 ] && pass "biometrics off -> 403"
curl -sf "${H[@]}" -X PUT "$API/me/consents" -d '{"biometrics":true}' >/dev/null
echo "== websocket live re-rank"
TOKEN="$TOKEN" API="$API" node scripts/ws-check.js
echo "ALL SMOKE TESTS PASSED"
