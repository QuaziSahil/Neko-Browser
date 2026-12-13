# Neko Browser 2.0

This repository contains the launch website, the signed 2.0 APK, two finished 20-second films and their renderer. Keep this repository private. The Android development project and signing files are separate.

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

Upload only the contents of `dist/` to a static HTTPS host that serves anonymous binary downloads. All links are relative. For a subdirectory deployment, adjust the paths in `site/_headers` before building. On hosts without support for that file, configure the APK path to use `application/vnd.android.package-archive` and attachment filename `Neko-2.0.apk`. Avoid SPA rewrites for missing media.

On first publication use the plain build. Once the public site and APK both work, build again with the HTTPS site root including its trailing slash.

```powershell
npm run build -- $env:SITE_URL
```

The URL option verifies anonymous downloads and a decoded QR before adding a desktop QR for the installation section. Upload the refreshed build. Use `npm test -- $env:SITE_URL` to test the public site. Set SITE_URL only when a verified target exists.

## Signed release

- Package `app.neko.browser` · version 2.0 · version code 2 · Android 9+
- File `site/downloads/Neko-2.0.apk` · 1,578,095 bytes
- SHA-256 `a4384f002eaf26f6ac11cfd4d442539ff6a565285a800f368b7a6b570a0c7864`
- Signing certificate SHA-256 `18bf1fe6e1a51711704f1e4135e7f6e4bdddaa556c77e018743d172f1cc23ff1`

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

