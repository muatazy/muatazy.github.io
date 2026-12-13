"""Offline link, metadata, language, and local asset tests."""
from html.parser import HTMLParser
from pathlib import Path
import os
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Check(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.urls = [], []
        self.h1 = self.canonical = 0
        self.lang = None

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == 'h1':
            self.h1 += 1
        if tag == 'html':
            self.lang = attr['lang']
        if attr.get('rel') == 'canonical':
            self.canonical += 1
        if tag == 'img':
            assert 'alt' in attr
        if 'id' in attr:
            self.ids.append(attr['id'])
        for key in ('href', 'src'):
            if key in attr:
                self.urls.append(attr[key])


for page, language in [('index.html','en'), ('zh.html','zh-Hans'), ('ar.html','ar'), ('lab/index.html','en'), ('lab/arm/index.html','en'), ('lab/vision/index.html','en')]:
    doc = ROOT / page
    parser = Check()
    parser.feed(doc.read_text(encoding='utf-8'))
    assert parser.lang == language and parser.h1 == 1
    assert len(parser.ids) == len(set(parser.ids))
    if doc.parent == ROOT:
        assert parser.canonical == 1
        codes = {x.split('/')[6] for x in parser.urls if x.startswith('https://github.com/muatazy/hitsz-robotics-ai-labs/')}
        assert len(codes) == 1 and re.fullmatch('[a-f0-9]{40}', codes.pop())
        assert len({x for x in parser.urls if x.startswith('mailto:')}) == 1
    for href in parser.urls:
        url = urlsplit(href)
        if url.scheme == 'mailto':
            assert re.fullmatch(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9.-]+', url.path) and not url.query
        elif url.scheme:
            assert url.scheme == 'https' and url.hostname in ('github.com','en.hitsz.edu.cn','muatazy.github.io')
        elif url.path:
            assert (doc.parent / url.path).is_file(), href
        else:
            assert url.fragment in parser.ids, href
    print(page, len(parser.urls), 'targets checked')

# When a matching lab checkout is available, verify both membership and content.
if os.environ.get('LAB_WEB'):
    def files(directory):
        return {p.relative_to(directory):p.read_bytes() for p in directory.rglob('*') if p.is_file()}
    source = files(Path(os.environ['LAB_WEB']))
    assert source and source == files(ROOT/'lab'), 'Copied web files do not match the lab'
    print(len(source), 'matching lab files')
