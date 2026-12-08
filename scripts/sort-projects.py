#!/usr/bin/env python3
"""Keep the engineering project pages in date order and the home page highlights up to date.

Every project has a code like #202612-VB03AMCL: year and month (YYYYMM), a dash, then the project's own code.
This script:
  1. sorts the projects on /eng-acad-proj/ and /eng-pers-proj/ from newest to oldest by that year and month
     (projects from the same month keep the order they already have; a group of projects shown close
     together stays together and moves with its newest project);
  2. rebuilds the "project highlights" section on the home page with the three newest projects across
     both pages.

It changes nothing when everything is already in order, so it is safe to run any time:
    python3 scripts/sort-projects.py
The "Sort engineering projects" workflow runs it whenever either project page changes.
"""
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['eng-acad-proj', 'eng-pers-proj']
HOME = 'index.html'
HIGHLIGHTS = 3

CODE_RE = re.compile(r'^(\d{6})-[A-Z0-9]+$')
SECTION_RE = re.compile(r'<section class="blk blk-row(?: tight)?">.*?</section>', re.S)
ITEM_RE = re.compile(r'<div class="row-item" id="([^"]+)">')


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    with open(os.path.join(ROOT, path), 'w', encoding='utf-8') as f:
        f.write(text)


def month(code):
    m = CODE_RE.match(code)
    if not m:
        sys.exit('Project code %r is not in the YYYYMM-XXXXXXXX format.' % code)
    return int(m.group(1))


def split_items(section):
    """Return (opening tag, [(code, item html)]) for one row section."""
    opening = re.match(r'<section[^>]*>', section).group(0)
    starts = [m.start() for m in ITEM_RE.finditer(section)]
    body_end = section.rindex('</section>')
    items = []
    for n, start in enumerate(starts):
        end = starts[n + 1] if n + 1 < len(starts) else body_end
        items.append((ITEM_RE.match(section, start).group(1), section[start:end]))
    return opening, items


def sort_page(route):
    path = '%s/index.html' % route
    doc = read(path)
    sections = list(SECTION_RE.finditer(doc))
    if not sections:
        return doc, []
    groups = []
    for n, m in enumerate(sections):
        opening, items = split_items(m.group(0))
        items.sort(key=lambda it: -month(it[0]))  # stable: same month keeps its order
        groups.append((max(month(c) for c, _ in items), n, opening, items))
    groups.sort(key=lambda g: (-g[0], g[1]))
    rebuilt = [opening + ''.join(h for _, h in items) + '</section>' for _, _, opening, items in groups]
    # put the sorted sections back where the old ones were (they sit one after another)
    first, last = sections[0].start(), sections[-1].end()
    between = doc[first:last]
    for m in sections:
        between = between.replace(m.group(0), '\0', 1)
    gaps = between.split('\0')
    out = gaps[0] + ''.join(sec + gaps[i + 1] for i, sec in enumerate(rebuilt))
    new_doc = doc[:first] + out + doc[last:]
    if new_doc != doc:
        write(path, new_doc)
        print('Sorted %s' % route)
    projects = []
    for _, _, _, items in groups:
        for code, item in items:
            projects.append((month(code), route, code, item))
    return new_doc, projects


def highlight_card(route, code, item):
    href = '/%s/#%s' % (route, code)
    img = re.search(r'<div class="row-media">.*?(<img [^>]*>)', item, re.S)
    if img:
        tag = re.sub(r'\s(?:class|style)="[^"]*"', '', img.group(1))
        fig = '<a class="fig ar-1_1 size-medium" href="%s">%s</a>' % (href, tag)
    else:
        fig = ('<a class="fig ar-1_1 size-medium is-placeholder" href="%s" aria-label="%s">'
               '<span class="placeholder" aria-hidden="true"></span></a>') % (href, code)
    title = re.search(r'<h2 class="item-title"[^>]*>(.*?)</h2>', item, re.S).group(1)
    return ('<div class="card" id="%s">%s<h3 class="card-title" style="font-size: 18.72px">%s</h3>'
            '<div class="rich" style="font-size: 15.00px"><p>#%s</p></div><div class="btn-row">'
            '<a class="btn btn-fill" style="--btn: #e6e6e6; --btn-fg: #000000" href="%s"><span>view details</span></a>'
            '</div></div>') % (code, fig, title, html.escape(code), href)


def update_home(projects):
    doc = read(HOME)
    start = doc.find('<section id="project-highlights"')
    if start < 0:
        print('No project highlights section on the home page.')
        return
    grid = doc.index('<div class="grid"', start)
    grid = doc.index('>', grid) + 1
    end = doc.index('</div></section>', grid)
    # newest first; projects from the same month keep page order (academic page, then personal)
    newest = sorted(projects, key=lambda p: -p[0])[:HIGHLIGHTS]
    cards = ''.join(highlight_card(route, code, item) for _, route, code, item in newest)
    new_doc = doc[:grid] + cards + doc[end:]
    if new_doc != doc:
        write(HOME, new_doc)
        print('Updated project highlights: %s' % ', '.join(c for _, _, c, _ in newest))


def main():
    projects = []
    for route in PAGES:
        _, found = sort_page(route)
        projects += found
    update_home(projects)


if __name__ == '__main__':
    main()
