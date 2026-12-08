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
(Releases > Audio masters), and the players stream them from there.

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

## Engineering projects (sorted automatically)

Every project code starts with the year and month, e.g. `#202612-VB03AMCL`. Whenever `eng-acad-proj/index.html`
or `eng-pers-proj/index.html` changes on `main`, the "Sort engineering projects" workflow
(`.github/workflows/sort-projects.yml`) runs `scripts/sort-projects.py`, which:

- sorts the projects on both pages from newest to oldest (projects from the same month keep their current order,
  and a group shown close together moves as one group);
- fills the home page "project highlights" with the three newest projects across both pages.

So to add a project, put its `row-item` anywhere on the right page with a code in that format and push; the order
and the home page sort themselves out. You can also run the script yourself: `python3 scripts/sort-projects.py`.
