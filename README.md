# 404 Studio — 404stud1o.github.io

Personal site of Henry L (404 Studio): music compositions, arrangements and engineering projects.
Rebuilt as a static GitHub Pages site from the original Square Online site (404stud1o.square.site).

## Structure

- `index.html` — home page
- `<page>/index.html` — one folder per page, keeping the original Square URLs (e.g. `/eng-acad-proj/`)
- `assets/css/style.css` — styles, including dark mode
- `assets/js/main.js` — dark mode toggle, mobile menu, Instagram feed, audio players, contact form
- `assets/audio/tracks.json` — track list for the audio players (built by a workflow, see below)
- `scripts/` — the scripts the workflows run
- `assets/images/` — page images
- `assets/logo_v2_1x1_circled.png` — 404 Studio logo and favicon
- `404.html`, `sitemap.xml`, `robots.txt`

## Notes

- Items link by their own codes, e.g. `/eng-acad-proj/#2026-2000T203` or `/mus-2026-demos/#HL015`.
- The contact form formats the enquiry and opens the visitor's email app, addressed to hli.404stud1o@gmail.com.
- Fonts: Outfit (Latin), Zev Hei TC (Chinese), Font Awesome icons.

Found a problem? [Report or suggest an issue](https://github.com/404stud1o/404stud1o.github.io/issues).

## Instagram feed (home page)

The "instagram feed" section on the home page shows the 3 newest posts from @404stud1o_.
A GitHub Action (`.github/workflows/instagram-feed.yml`) runs every day at 05:17 UTC (or by hand from the Actions tab).
It fetches the posts with the Instagram API, saves them to `assets/instagram/`, and publishes the site if anything changed.
Until the first successful run, the home page keeps showing the cards that were there before.

Repository secrets it needs (Settings > Secrets and variables > Actions):

- `IG_TOKEN`: a long-lived Instagram user access token for @404stud1o_ (Meta app > Instagram > API setup with Instagram business login > Generate token).
- `GH_PAT`: a fine-grained GitHub token for this repository only, with "Secrets: Read and write". It lets the workflow save a renewed Instagram token. Without it, the token still renews if Instagram keeps the same token string.

## Audio players (demo pages)

Each track button from the old site is now a built-in player: play button, waveform you can click or drag to seek,
time and duration, and a caption with the file format, bit depth, sample rate and bitrate.
The audio files themselves are not in the repository. They are lossless masters attached to the `audio` release
(Releases > Audio Masters), and the players stream them from there.

To add or replace a track:

1. Open the `audio` release on GitHub and click Edit.
2. Drag in the file, named after its track id, e.g. `hl016.flac` and `hl016-instr.flac`. Uploading a file with an
   existing name replaces that track. Any format ffmpeg can read works (FLAC, WAV, AIFF, ALAC, MP3 and so on);
   a format browsers can't play gets a lossless `.stream.flac` copy for playback automatically.
3. Click Update release.

The "Update audio tracks" workflow (`.github/workflows/audio-tracks.yml`) then reads every new or changed file with
ffprobe, draws its waveform, updates `assets/audio/tracks.json` and publishes the site. If it doesn't start by itself,
run it from the Actions tab. Unchanged files are skipped, and deleting a file from the release removes its player data.

Track ids in use: `hl001` to `hl015`, with `-accom` (piano accompaniment) or `-instr` (instrumental) for the second
track of an item. A new id also needs a player slot on its page, inside the item's `<div class="tracks">`:

```html
<div class="track" data-track="hl016" data-label="listen now"></div>
```

## Sorted lists (projects and demos)

The "Sort projects and demos" workflow (`.github/workflows/sort-lists.yml`) runs two scripts whenever a project or
demos page changes on `main`. Both change nothing when everything is already in order, and you can run them yourself:
`python3 scripts/sort-projects.py` and `python3 scripts/sort-demos.py`.

### Engineering projects: `scripts/sort-projects.py`

Every project code starts with the year and month, e.g. `#202612-VB03AMCL`. The script:

- sorts the projects on `/eng-acad-proj/` and `/eng-pers-proj/` from newest to oldest (projects from the same month
  keep their current order, and a group shown close together moves as one group);
- fills the home page "project highlights" with the three newest projects across both pages.

To add a project, put its `row-item` anywhere on the right page with a code in that format and push.

### Music demos: `scripts/sort-demos.py`

Every demo card has a `completion: YYYY-MM-DD` line, or `(in progress)` while it is still being written (those sort after the finished ones and stay off the home page until they get a date). The script picks up every `mus-YYYY-demos` folder, so future years
need no changes to it, and:

- keeps the demos on each year page in completion order, oldest first;
- fills the home page "latest music compositions & arrangements" with the three most recently completed demos
  across all years;
- keeps the "demos by year" buttons on `/mus-demos/` matching the year pages that exist, adding a button for a new
  year and removing one whose page is gone;
- adds any new year page to `sitemap.xml`.

To start a new year, copy `mus-2027-demos/` to `mus-2028-demos/` (changing the year in its title), add the demo
cards, and push; the year button, sitemap and home page follow.

## Installing as an app (Android and iOS)

The site installs as a standalone app: on Android, Chrome offers "Install app"; on iPhone and iPad, Safari's
Share > Add to Home Screen. It then opens full screen with the 404 Studio icon instead of as a browser bookmark.

- `manifest.webmanifest` sets the app's name, icons (`assets/pwa/`), colours and the shortcuts shown on a long press
  of the icon (Music, Engineering, About, Contact).
- `sw.js` (service worker) keeps pages you've opened available offline and shows `/offline/` for ones you haven't.
  Pages and data always come from the network first when there is a connection, so updates show straight away.
  It only handles this site's own pages: other projects on 404stud1o.github.io (QR_Generator, AmbientClean, ...) pass
  straight through. Audio is never cached.
- The title / status bar colour follows the site's light or dark setting.
