# Neko Browser 2.7.0

The Android website includes six films, interactive demos, screen previews, the signed APK and its release feed. Keep the Android development project and signing files separate.

## Run and test

Use Node.js 24, npm and Chrome or Edge. Run these commands in the project root.

```powershell
npm ci
npm start
```

Open http://127.0.0.1:4189/ to preview the website. The server handles video byte ranges and APK attachments. Use another terminal for builds and tests.

```powershell
npm run build
npm test
```

The build verifies the APK, checks the static asset list and creates `dist/` and `artifacts/neko-site.zip`. Tests launch a temporary server on loopback. Browser screenshots and results go in `artifacts/`. The tests cover 360, 390, 768 and 1440 CSS pixels. If Chrome and Edge are unavailable, run `npx playwright install chromium` once.

## Publish

The production build prepares both site/ and dist/ on https://nekobrowser.vercel.app/. Run npm run build and npm test before pushing. After deployment, run npm test -- https://nekobrowser.vercel.app/ to check the public release.

## Signed release

The signed Neko-2.7.0.apk is build 14 for Android 9+ and contains 1,863,091 bytes. The build reads site/downloads/latest.json to render the version, size, three download links and SHA-256. Keep the versioned APK and the feed together when publishing. Edit scripts/home.template.html and run npm run build. Include the generated site/index.html, site/_headers and site/media/install.png when committing. Earlier APKs through 2.6.1 remain available at their original links.

## Film gallery

The featured 2.4.0 film, Tab Bento, One Trip Twelve Tabs, Sakuga, the announcement and the original film are in site/media. Each MP4 has an English WebVTT track. Only posters load before playback.

## Launch films

See `film/export/` for the portrait and landscape masters and posters. English captions are in `site/media/neko.vtt`. The website loads an optimized 1080p landscape encode on demand. Article, animation, font and software credits are in [the notices](site/notices/Credits.txt).

Install FFmpeg with libx264 and AAC on PATH. Place the two original release recordings in the ignored `film/clips/` folder as `release-guard.mp4` and `release-demo.mp4`. The private local project and private handoff include them. Keep raw footage out of hosting and Git.

```powershell
npm run proof
npm run render
```

Use `npm run render -- --portrait` or `--wide` for one layout. Add `--canvas` to test the fallback. The renderer decodes the original variable-rate recordings by frame index, prepares a Three.js orthographic phone with a CanvasTexture, draws vector animation and captions, synthesizes a score, then encodes 600 frames at 30 fps. The proof command writes stills to `film/cache/` and posters to `film/export/`. Edit shot timings and titles in `film/scene.js` and audio in `film/score.mjs`.

Refresh the site media after editing the landscape film.

```powershell
ffmpeg -y -i film/export/neko-wide.mp4 -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p -movflags +faststart -c:a copy site/media/neko.mp4
ffmpeg -y -i film/export/neko-wide.jpg -c:v libwebp -quality 88 site/media/poster.webp
```

Update the WebVTT file if shot timings change. Rebuild and retest before publishing.
