"""Offline integrity checks for the static Research Notes collection."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import sys

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
BLOG = ROOT / 'blog'


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = []
        self.links = []
        self.local = []
        self.cards = []
        self.current = None
        self.math = 0
        self.figures = 0
        self.headings = 0
        self.has_question = False
        source = path.read_text(encoding='utf-8')
        assert not re.search(r'〔(?:fig|m|x|d)\d+〕|class="katex-error"|file://|/Users/', source), path
        self.feed(source)
        self.close()
        assert len(set(self.ids)) == len(self.ids), f'Duplicate id in {path}'
        assert self.headings == 1, f'Expected one main title in {path}'

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids.append(a['id'])
        if tag == 'h1':
            self.headings += 1
        if tag == 'article':
            self.current = a
        if tag == 'a' and self.current is not None:
            self.cards.append((a['href'], self.current))
        if tag == 'img':
            self.figures += 1
            assert 'alt' in a, a
        if a.get('class') == 'question':
            self.has_question = True
        if a.get('class') == 'formula':
            self.math += 1
            assert a.get('data-tex') or (a.get('title') and a.get('aria-label')), a
        if tag == 'a':
            self.links.append(a.get('href', ''))
        for key in ('src', 'href'):
            if key in a:
                u = urlsplit(a[key])
                assert u.scheme.lower() in ('', 'http', 'https', 'mailto', 'data'), a[key]
                if not u.scheme and not u.netloc:
                    self.local.append(u)

    def handle_endtag(self, tag):
        if tag == 'article':
            self.current = None


def main():
    front = Page(BLOG / 'index.html')
    cards = dict(front.cards)
    assert len(cards) == len(front.cards), 'Duplicate collection URL'
    sections = Counter(a.get('data-section') for a in cards.values())
    assert set(sections) == {'selected', 'essays', 'questions', 'notes'}, sections
    paths = {f.parent.relative_to(BLOG).as_posix() + '/' for f in BLOG.rglob('index.html') if f.parent != BLOG}
    assert set(cards) <= paths, f'Missing articles: {set(cards) - paths}'
    redirects = paths - set(cards)
    for url in redirects:
        path = BLOG / url / 'index.html'
        markup = path.read_text(encoding='utf-8')
        target = re.search(r'<meta http-equiv="refresh" content="0; url=([^"]+)">', markup)
        assert target and 'content="noindex"' in markup, f'Unlisted article: {url}'
        href = target.group(1)
        assert f'<link rel="canonical" href="{href}">' in markup and f'<a href="{href}">' in markup, url
        destination = (path.parent / href).resolve().relative_to(BLOG).as_posix() + '/'
        assert destination in cards, f'Redirect without a published destination: {url}'
    assert not (ROOT / '_blog/2026-08-30-first-note.md').exists(), 'Starter post still publishes'
    links = 0
    totals = Counter()
    for url, data in [('', {}), *front.cards]:
        path = BLOG / url / 'index.html'
        page = Page(path) if url else front
        if data.get('data-kind') == 'Synthesis':
            assert page.math > 0 and 'katex-display' in path.read_text(encoding='utf-8'), url
        if data.get('data-kind') == 'Zhihu answer':
            assert page.has_question, f'Missing original question in {url}'
        totals.update(images=page.figures, formulas=page.math)
        for anchor in page.ids:
            if re.fullmatch(r'(?:cite|ref)-\d+', anchor):
                assert '#' + anchor in page.links, f'Missing note link or backlink in {url}: {anchor}'
                if anchor.startswith('cite-'):
                    totals['citations'] += 1
        local_ids = set(page.ids)
        for u in page.local:
            target = (path.parent / unquote(u.path)).resolve() if u.path else path
            assert target == ROOT or ROOT in target.parents, (path, u.path)
            assert target.exists(), (path, u.path)
            if target.is_dir():
                assert (target / 'index.html').is_file(), (path, u.path)
            if not u.path and u.fragment:
                assert unquote(u.fragment) in local_ids, (path, u.fragment)
            links += 1
    print(f'journal ok: {len(cards)} articles, {len(redirects)} redirects, {links} local links, {totals["images"]} images, '
          f'{totals["formulas"]} equations, {totals["citations"]} footnotes')


if __name__ == '__main__':
    main()
