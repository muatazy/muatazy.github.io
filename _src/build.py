"""Regenerate the three static pages. Run with --pdf after installing Playwright and Chromium."""
import csv
import os
import sys
from pathlib import Path
from html import escape
from string import Template
import rover  # redraw the chassis
root=Path(__file__).resolve().parents[1]
src=root/'_src'
base='https://muatazy.github.io/'
revision='92c4843cb93c5876f84b25032c3d67f92fd95785'
labs='https://github.com/muatazy/hitsz-robotics-ai-labs'
repo=f'{labs}/tree/{revision}/'
guides=f'{labs}/blob/{revision}/docs/'
email='muataz7705@gmail.com'
pages=['index.html','zh.html','ar.html']
langs=['en','zh-Hans','ar']
def make(lang,pos):
    with (src/'strings.tsv').open(encoding='utf8') as f:
        strings={row[0]:escape(row[pos+1]) for row in csv.reader(f,delimiter='\t')}
    s=strings
    titles=['C++17  /  CMake','JavaScript  /  2D','JavaScript  /  PID','Python  /  Matplotlib']
    plots=[
    '<path d="M50 12v57h90 M85 54l46 -38 M85 54l32 38"/><circle cx="85" cy="54" r="3"/><path class="hi" d="M85 54l54 -16 M130 35l9 3 -6 7"/>',
    '<path d="M10 84 C75 84 80 14 190 14 M10 54 C75 54 80 4 148 4"/><path class="hi" d="M10 69 C75 69 80 8 190 8"/><circle cx="86" cy="39" r="7"/>',
    '<path d="M8 33H196 M8 74H196"/><path class="hi" d="M8 74 C30 74 31 9 56 9 S83 47 105 41 S126 26 150 32 S170 33 195 33"/>',
    '<path d="M5 54 l12 -33 8 38 9 -12 9 23 13 -29 11 16 8 -20 12 34 9 -26 10 21 10 -52 8 24 7 -31 11 23 10 -20 12 31 10 -25 14 12 8 -18"/><path class="hi" d="M6 46 Q28 40 40 51 T78 52 T104 51 T135 23 T169 25 L196 21"/>']
    cards=''
    for i,key in enumerate(['cpp','drive','pid','sensors']):
        cards+=f'''<article><div class="art" dir="ltr"><small>0{i+1}</small><svg viewBox="0 0 200 96" aria-hidden="true">{plots[i]}</svg></div>
        <div class="body"><small dir="ltr">{titles[i]}</small><h3>{s[key]}</h3><p>{s[key+'Text']}</p><p class="result">{s[key+'Result']}</p>
        <a href="{repo}{key}">{s["code"]} <span aria-hidden="true">↗</span><span class="sr"> {s[key]}</span></a></div></article>'''
    short=['en','zh','ar'][pos]
    s['study']=guides+['ownership.md','zh.md','ar.md'][pos]
    s['tabs']=s['panels']=''
    for key,folder,source in [('arm','arm/','arm'),('vision','vision/','vision'),('motion','','drive')]:
        current=key=='arm'
        url=f'lab/{folder}index.html?lang={short}'
        s['tabs']+=f'<button type="button" data-select="{key}" aria-pressed="{str(current).lower()}" aria-controls="panel-{key}">{s[key]}</button>'
        more=f'<a href="{repo}pid">{s["pid"]} ↗</a>' if key=='motion' else ''
        if key == 'vision':
            more=f'<a href="{url}&amp;example=miss">{s["replay"]} ↗</a>'
        hidden='' if current else ' hidden'
        s['panels']+=f'''<div id="panel-{key}" class="experiment"{hidden}>
<iframe title="{s[key]}" src="{url}" loading="lazy" height="560"></iframe>
<div class="evidence"><p>{s[key+'Summary']}</p>
<div><a href="{url}">{s['direct']} ↗</a><a href="{repo}{source}">{s['code']} ↗</a>{more}</div></div>
</div>'''
    s.update(lang=lang,dir='rtl' if pos==2 else 'ltr',url=base+('' if not pos else pages[pos]),
        short=short,cards=cards,site=base,source=repo.rstrip('/'),email=email,
        visionLink=base+'lab/vision/index.html?lang='+short+'&amp;example=miss',
        armLink=base+'lab/arm/index.html?lang='+short,
        name=s['name'].replace('|','<br>'),
        switch=''.join(f'<a lang="{l}" href="{p}"'+(' aria-current="page"' if i==pos else '')+f'>{n}</a>' for i,(l,p,n) in enumerate(zip(langs,pages,['EN','中文','عربي']))))
    (root/pages[pos]).write_text(Template((src/'template.html').read_text(encoding='utf-8')).substitute(s), encoding='utf-8', newline='\n')
    if '--pdf' in sys.argv:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv("CHROME"))
            page=browser.new_page()
            page.set_content(Template((src/'cv.html').read_text(encoding='utf-8')).substitute(s))
            page.evaluate('document.fonts.ready')
            page.pdf(path=str(root/'resume'/('Muataz-Yahya-'+s['short']+'.pdf')),format='A4',print_background=True,tagged=True)
            browser.close()
for i,lang in enumerate(langs):
    make(lang,i)
