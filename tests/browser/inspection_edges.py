"""Tap edge plants from the resting living room and check the actual soil anchor."""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from dew_lesson import sprout_fixture
from scene_music import SEED_SETUP, context_for, taps

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    context, url, blank = context_for(browser, str(Path('dist').resolve()))
    page = context.new_page()
    plant = sprout_fixture()['plant']
    for key in ('tutorial', 'sproutDebut', 'sproutBurstPending', 'dewLesson'):
        plant.pop(key, None)
    spots = [(0, 36), ('0/floor-row-1', 25), ('0/floor-row-8', 375)]
    plant['graduates'] = [dict(id=f'edge-{i}', name='Pothos', species='golden-pothos',
        generation=1, plantedAt=1, movedAt=2, slot=slot) for i, (slot, _) in enumerate(spots)]
    plant['gardenLife']['items'] = [dict(id='frog', sku='bog-frog-pot', slot=0)]
    page.goto(blank)
    page.evaluate(SEED_SETUP, plant)
    page.goto(url)
    taps(page, 'Open garden')
    stage = page.locator('.room-picture')
    start = stage.evaluate('el => el.scrollLeft')
    frame = page.locator('[data-room-index="0"]')
    for i,(slot,x) in enumerate(spots):
        page.emulate_media(reduced_motion='no-preference' if i==1 else 'reduce')
        target = page.locator(f'[data-slot="{slot}"][data-occupied]')
        # A real finger can tap the visible portion of a partially clipped hit
        # area without the automation tool first scrolling it fully into view.
        box=target.bounding_box()
        cx=max(2,min(page.viewport_size['width']-2,box['x']+box['width']/2))
        page.touchscreen.tap(cx,box['y']+box['height']/2)
        dialog = page.get_by_role('dialog')
        expect(dialog).to_be_visible()
        def offset():
            return frame.evaluate('''(el,x) => {
                const r=el.getBoundingClientRect();
                return r.left+r.width*x/400-innerWidth/2;
            }''', x)
        page.wait_for_function("""() => !document.querySelector('.room-lens').getAnimations().length &&
            !document.querySelector('.room-strip').getAnimations().length""")
        error = offset()
        assert abs(error) <= 2, (slot, error)
        print(f'{slot}: centered within {abs(error):.1f} CSS pixels')
        taps(page, 'Close menu')
        page.wait_for_function("""() => !document.querySelector('.room-lens').getAnimations().length &&
            !document.querySelector('.room-strip').getAnimations().length""")
        assert abs(stage.evaluate('el => el.scrollLeft') - start) <= 1, (slot,start,stage.evaluate('el => el.scrollLeft'))
    context.close()
    browser.close()
