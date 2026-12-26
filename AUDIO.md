# Tide Station audio

Use O → Replay Intro with sound on to hear the entire opening. A fresh browser may require a gesture before it can play sound. Press L to mute. Open Menu → Island settings → Audio Choreography for live readings and five listening tests.

## Optional audio files

Use a cue name from [audioManifest.ts](src/data/audioManifest.ts) as the filename, including case. Place assets directly in public/audio/ and restart Vite or rebuild for production. The supported extensions, in preference order, are ogg, mp3, wav, m4a, webm, aac and flac. Howler selects a compatible format. Missing or undecodable files leave the procedural layer in place.

For example, use plank.wav for a single bridge clack and engine.ogg for a seamless engine loop. Use music-explore.ogg, music-night.ogg and music-race.ogg for the three music beds. The earlier music.ogg works as the daytime fallback. Export matching, seamless lengths with aligned downbeats for the best crossfades. The synthetic music shares a 16-step clock at 0.2 seconds per step. Keep sample starts tight, trim long tails and leave headroom on loud hits.

## Verification

Run npm test and npm run typecheck, then npm run build. To exercise the audio route, run node server.cjs and npm run dev on separate ports. Open /tests/audio-tour.html on the Vite origin, enable sound and enter the island. Use a fresh test profile since the drive can earn achievements. This development fixture supplies an in-memory WAV horn and displays peak stereo levels, cue counts, surfaces, impacts, mix changes and music states. Stress mix stops the route and requests 48 simultaneous voices. The cap is 24. The fixture is excluded from the production build.
