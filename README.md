# 404 Studio — 404stud1o.github.io

Personal site of Henry L (404 Studio): music compositions, arrangements and engineering projects.
Rebuilt as a static GitHub Pages site from the original Square Online site (404stud1o.square.site).

## Structure

- `index.html` — home page
- `<page>/index.html` — one folder per page, keeping the original Square URLs (e.g. `/eng-acad-proj/`)
- `assets/css/style.css` — styles, including dark mode
- `assets/js/main.js` — dark mode toggle, language selector (en-GB / zh-HK), mobile menu, contact form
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
