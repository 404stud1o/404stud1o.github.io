#!/usr/bin/env python3
"""Keep the music demo lists up to date, for every year that has a demos page (including future ones).

The demos live on one page per year: /mus-2022-demos/, /mus-2023-demos/, ... Any folder named
mus-YYYY-demos is picked up, so a new year (e.g. mus-2028-demos) needs no change to this script.
Each demo card has a line "completion: YYYY-MM-DD", or "(in progress)" while it is still being written.
This script:
  1. keeps the demos on each year page in completion order, oldest first (the way the pages are laid out),
     with demos in progress after the finished ones;
  2. fills the home page "latest music compositions & arrangements" with the three most recently completed
     demos across all years (demos in progress aren't listed there until they have a completion date);
  3. makes the "demos by year" list on /mus-demos/ show one button per year page, in year order, adding a
     button when a new year page appears and removing one whose page is gone;
  4. adds any year page missing from sitemap.xml.

It changes nothing when everything is already up to date, so it is safe to run any time:
    python3 scripts/sort-demos.py
The "Sort projects and demos" workflow runs it whenever a demos page changes.
"""
import glob
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME = 'index.html'
BY_YEAR = 'mus-demos/index.html'
SITEMAP = 'sitemap.xml'
SITE_URL = 'https://404stud1o.github.io'
LATEST = 3

PAGE_RE = re.compile(r'^mus-(\d{4})-demos$')
CARD_RE = re.compile(r'<article class="demo-card" id="([^"]+)">.*?</article>', re.S)
DATE_RE = re.compile(r'completion:\s*(\d{4})-(\d{2})-(\d{2})')
IN_PROGRESS = '(in progress)'
LATER = (9999, 12, 31)  # sort key for demos in progress: after every finished one


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    with open(os.path.join(ROOT, path), 'w', encoding='utf-8') as f:
        f.write(text)


def year_pages():
    """All mus-YYYY-demos pages, oldest year first."""
    pages = []
    for path in glob.glob(os.path.join(ROOT, 'mus-*-demos', 'index.html')):
        route = os.path.basename(os.path.dirname(path))
        m = PAGE_RE.match(route)
        if m:
            pages.append((int(m.group(1)), route))
    return sorted(pages)


def completion(card, code, route):
    """(year, month, day), or None for a demo still in progress."""
    m = DATE_RE.search(card)
    if m:
        return tuple(int(x) for x in m.groups())
    if IN_PROGRESS in card:
        return None
    sys.exit('Demo %s on /%s/ has no "completion: YYYY-MM-DD" or "(in progress)" line.' % (code, route))


def sort_year_page(route):
    path = '%s/index.html' % route
    doc = read(path)
    found = list(CARD_RE.finditer(doc))
    demos = [(completion(m.group(0), m.group(1), route), n, m.group(1), m.group(0)) for n, m in enumerate(found)]
    if len(found) > 1:
        ordered = sorted(demos, key=lambda d: (d[0] or LATER, d[1]))  # same day keeps its order
        new_doc = doc
        for m, d in zip(reversed(found), reversed(ordered)):
            new_doc = new_doc[:m.start()] + d[3] + new_doc[m.end():]
        if new_doc != doc:
            write(path, new_doc)
            print('Sorted /%s/' % route)
    return [(d[0], route, d[2], d[3]) for d in demos]


def latest_card(route, code, card):
    href = '/%s/#%s' % (route, code)
    img = re.search(r'<div class="demo-media">.*?(<img [^>]*>)', card, re.S)
    if img:
        tag = re.sub(r'\s(?:class|style)="[^"]*"', '', img.group(1))
        fig = '<a class="fig ar-1_1 size-medium" href="%s">%s</a>' % (href, tag)
    else:
        fig = ('<a class="fig ar-1_1 size-medium is-placeholder" href="%s" aria-label="%s">'
               '<span class="placeholder" aria-hidden="true"></span></a>') % (href, html.escape(code))
    title = re.search(r'<h2 class="item-title"[^>]*>(.*?)</h2>', card, re.S).group(1)
    date = '%04d-%02d-%02d' % completion(card, code, route)
    return ('<div class="card" id="%s">%s<h3 class="card-title" style="font-size: 18.72px">#%s<br>%s</h3>'
            '<div class="rich" style="font-size: 15.00px"><p>completion: %s</p></div><div class="btn-row">'
            '<a class="btn btn-fill" style="--btn: #e6e6e6; --btn-fg: #000000" href="%s"><span>view details</span></a>'
            '</div></div>') % (code, fig, html.escape(code), title, date, href)


def replace_grid(doc, section_start, cards):
    grid = doc.index('<div class="grid"', section_start)
    grid = doc.index('>', grid) + 1
    end = doc.index('</div></section>', grid)
    return doc[:grid] + cards + doc[end:]


def update_home(demos):
    doc = read(HOME)
    start = doc.find('<section id="latest-music-compositions-arrangements"')
    if start < 0:
        print('No latest music section on the home page.')
        return
    # newest completion first; demos completed on the same day keep page order
    newest = sorted((d for d in demos if d[0]), key=lambda d: d[0], reverse=True)[:LATEST]
    new_doc = replace_grid(doc, start, ''.join(latest_card(route, code, card) for _, route, code, card in newest))
    if new_doc != doc:
        write(HOME, new_doc)
        print('Updated latest demos: %s' % ', '.join(code for _, _, code, _ in newest))


def update_by_year(pages):
    if not os.path.exists(os.path.join(ROOT, BY_YEAR)):
        return
    doc = read(BY_YEAR)
    start = doc.find('<section id="demos-by-year"')
    if start < 0:
        return
    grid = doc.index('<div class="grid"', start)
    grid = doc.index('>', grid) + 1
    end = doc.index('</div></section>', grid)
    existing = {}
    for m in re.finditer(r'<div class="card">.*?href="/(mus-\d{4}-demos)/".*?</div></div>', doc[grid:end], re.S):
        existing[m.group(1)] = m.group(0)
    template = next(iter(existing.values()), None)
    cards = []
    for year, route in pages:
        if route in existing:
            cards.append(existing[route])
        elif template:
            # copy the look of the existing buttons for the new year
            card = re.sub(r'(<h3 class="card-title"[^>]*>)\d{4}(</h3>)', r'\g<1>%d\g<2>' % year, template)
            cards.append(re.sub(r'href="/mus-\d{4}-demos/"', 'href="/%s/"' % route, card))
        else:
            cards.append('<div class="card"><h3 class="card-title" style="font-size: 23.37px">%d</h3><div class="btn-row">'
                         '<a class="btn btn-fill" style="--btn: #ffbf80; --btn-fg: #000000" href="/%s/"><span>view contents</span>'
                         '</a></div></div>' % (year, route))
    new_doc = doc[:grid] + ''.join(cards) + doc[end:]
    if new_doc != doc:
        write(BY_YEAR, new_doc)
        print('Updated demos by year: %s' % ', '.join(str(y) for y, _ in pages))


def update_sitemap(pages):
    if not os.path.exists(os.path.join(ROOT, SITEMAP)):
        return
    doc = read(SITEMAP)
    missing = ''.join('<url><loc>%s/%s/</loc></url>' % (SITE_URL, route) for _, route in pages
                      if '%s/%s/<' % (SITE_URL, route) not in doc)
    if missing:
        write(SITEMAP, doc.replace('</urlset>', missing + '</urlset>'))
        print('Added to sitemap: %s' % missing)


def main():
    pages = year_pages()
    demos = []
    for _, route in pages:
        demos += sort_year_page(route)
    update_home(demos)
    update_by_year(pages)
    update_sitemap(pages)


if __name__ == '__main__':
    main()
