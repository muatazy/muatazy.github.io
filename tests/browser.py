"""Run against local static output. Optional AXE_JS points at a local axe.min.js."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    errors = []
    for page, lang in [('index.html','en'),('ar.html','ar'),('zh.html','zh')]:
        for width in (320, 390, 768, 801, 1024, 1440):
            tab = browser.new_page(viewport={'width':width,'height':860}, reduced_motion='reduce')
            tab.on('pageerror', lambda err: errors.append(str(err)))
            tab.goto((ROOT / page).as_uri())
            tab.evaluate('document.fonts.ready')
            assert tab.evaluate('document.documentElement.scrollWidth') <= width, (page,width)
            assert tab.evaluate('Array.from(document.images).every(i=>i.naturalWidth>0)')
            tab.locator('a[href="#lab"]').last.click()
            frame = tab.locator('iframe').element_handle().content_frame()
            frame.wait_for_selector('svg polyline')
            assert frame.evaluate("document.documentElement.lang") == lang
            assert frame.locator('#stats b').first.inner_text() == '0.08 m'
            for mode in ['drive','pid']:
                frame.locator('#'+mode).click()
                frame.wait_for_function("document.body.scrollHeight <= innerHeight", timeout=3000)
                assert frame.evaluate('document.documentElement.scrollWidth <= innerWidth'), (page,width,mode)
                before = frame.locator('#stats').inner_text()
                frame.locator('#i0').press('ArrowRight')
                assert frame.locator('#stats').inner_text() != before
                frame.locator('#play').click()
                frame.locator('#reset').click()
                assert frame.locator('#stats').inner_text() == before
                if mode == 'pid':
                    assert '3.23 %' in before
                if width == 390 and os.getenv('AXE_JS'):
                    for context in ([tab,frame] if mode == 'drive' else [frame]):
                        context.add_script_tag(path=os.environ['AXE_JS'])
                        issues = context.evaluate("""async () => (await axe.run(document, {
                         runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
                         iframes:false})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])""")
                        assert not issues, (lang,mode,issues)
            with tab.expect_download() as download:
                tab.locator('[download]').click()
            assert download.value.suggested_filename == 'Muataz-Yahya-'+lang+'.pdf'
            assert download.value.path().read_bytes().startswith(b'%PDF')
            print(page,width,'ok')
            tab.close()
    assert not errors, errors
    browser.close()
