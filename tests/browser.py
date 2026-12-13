"""Offline Chromium checks. Set AXE_JS to a local axe.min.js to add accessibility checks."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def audit(context):
    if not os.getenv('AXE_JS'):
        return
    context.add_script_tag(path=os.environ['AXE_JS'])
    issues = context.evaluate("""async () => (await axe.run(document, {
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
        iframes:false})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])""")
    assert not issues, issues


def panel(tab, key, lang):
    button = tab.locator('button[data-select="'+key+'"]')
    button.click()
    assert button.get_attribute('aria-pressed') == 'true'
    assert tab.locator('.experiment:visible').count() == 1
    node = tab.locator('#panel-'+key+' iframe')
    node.scroll_into_view_if_needed()
    frame = node.element_handle().content_frame()
    frame.wait_for_selector('button')
    frame.wait_for_function('document.documentElement.lang === "'+lang+'"')
    assert frame.locator("h1").inner_text() in frame.title()
    return frame


def fits(frame):
    frame.wait_for_function('document.body.scrollHeight <= innerHeight', timeout=5000)
    assert frame.evaluate('document.documentElement.scrollWidth <= innerWidth')


def exercise(tab, lang, width):
    assert tab.locator('.langs').get_attribute('aria-label') == {
        'en':'Language', 'ar':'اللغة', 'zh':'语言'}[lang]
    robot = panel(tab,'arm',lang)
    robot.locator('#negative').click()
    assert '-' in robot.locator('#q2').inner_text()
    robot.locator('#outside').click()
    assert robot.locator('#machine').is_hidden()
    robot.locator('#reach').click()
    assert robot.locator('#machine').is_visible()
    assert 'warn' in robot.locator('#state').get_attribute('class')
    robot.locator('#reset').click()
    robot.locator('#t0').press('ArrowRight')
    assert robot.locator('#v0').inner_text() == '361 mm'
    assert robot.evaluate("""Array.from(document.querySelectorAll('svg text')).every(t =>
        getComputedStyle(t).direction === 'ltr' && t.getBBox().x >= -320 &&
        t.getBBox().x + t.getBBox().width <= 320)""")
    fits(robot)
    if width == 390:
        audit(tab)
        audit(robot)
    vision = panel(tab,'vision',lang)
    vision.locator('#miss').click()
    assert 'wrong' in vision.locator('#answer').get_attribute('class')
    vision.locator('summary').click()
    assert '311 / 400' in vision.locator('#rows').inner_text()
    vision.locator('#overlay').click()
    assert vision.locator('#regions').is_hidden()
    vision.locator('#reset').click()
    vision.locator('#solidPart').click()
    vision.locator('#p0').press('ArrowRight')
    assert vision.locator('#n0').inner_text() == '101%'
    fits(vision)
    if width == 390:
        audit(vision)
    frame = panel(tab,'motion',lang)
    frame.wait_for_selector('svg polyline')
    assert frame.locator('#stats b').first.inner_text() == '0.08 m'
    for mode in ['drive','pid']:
        frame.locator('#'+mode).click()
        assert frame.evaluate("""Array.from(document.querySelectorAll('svg text'))
            .every(t=>getComputedStyle(t).direction==='ltr')""")
        fits(frame)
        before = frame.locator('#stats').inner_text()
        frame.locator('#i0').press('ArrowRight')
        assert frame.locator('#stats').inner_text() != before
        frame.locator('#play').click()
        frame.locator('#reset').click()
        assert frame.locator('#stats').inner_text() == before
        if mode == 'pid':
            assert '3.23 %' in before
        if width == 390:
            audit(frame)
    # Each mode retains its values. Resetting one leaves the other intact.
    frame.locator('#i0').press('ArrowRight')
    frame.locator('#drive').click()
    frame.locator('#i0').press('ArrowRight')
    assert frame.locator('#i0').input_value() == '0.35'
    frame.locator('#pid').click()
    assert frame.locator('#i0').input_value() == '12.5'
    tab.wait_for_function('''() => {
        const url = new URL(document.querySelector('#panel-motion .evidence a').href);
        return url.searchParams.get('mode')==='pid' && url.searchParams.get('values')==='12.5,1,5';
    }''')
    if width == 390:
        full = tab.context.browser.new_page(viewport=tab.viewport_size)
        full.goto(tab.locator('#panel-motion .evidence a').first.evaluate('link=>link.href'))
        assert full.locator('#pid').get_attribute('aria-pressed') == 'true'
        assert full.locator('#i0').input_value() == '12.5'
        assert full.locator('html').get_attribute('lang') == lang
        full.goto(tab.locator('#panel-vision .evidence a').last.evaluate('link=>link.href'))
        assert full.locator('#sample').inner_text() == '#140001'
        assert 'wrong' in full.locator('#answer').get_attribute('class')
        full.close()
    frame.locator('#reset').click()
    frame.locator('#drive').click()
    assert frame.locator('#i0').input_value() == '0.35'
    assert panel(tab,'arm',lang).locator('#v0').inner_text() == '361 mm'


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
        errors = []
        for page, lang in [('index.html','en'),('ar.html','ar'),('zh.html','zh')]:
            for width in (320, 390, 768, 801, 1024, 1440):
                tab = browser.new_page(viewport={'width':width,'height':860}, reduced_motion='reduce')
                tab.set_default_timeout(8000)
                tab.on('pageerror', lambda err: errors.append(str(err)))
                tab.goto((ROOT / page).as_uri())
                tab.evaluate('document.fonts.ready')
                assert tab.evaluate('document.documentElement.scrollWidth') <= width, (page,width)
                assert tab.evaluate('Array.from(document.images).every(i=>i.naturalWidth>0)')
                tab.locator('.hero a[href="#lab"]').click()
                exercise(tab,lang,width)
                with tab.expect_download() as download:
                    tab.locator('[download]').click()
                assert download.value.suggested_filename == 'Muataz-Yahya-'+lang+'.pdf'
                data = download.value.path().read_bytes()
                assert data.startswith(b'%PDF') and data == (ROOT/'resume'/download.value.suggested_filename).read_bytes()
                print(page,width,'ok',flush=True)
                tab.close()
        assert not errors, errors
        browser.close()
