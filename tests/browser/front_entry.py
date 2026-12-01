"""Reveal the entryway, swing the oak door, and return to the original room."""
import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from sample_probe import SAMPLE_PROBE
from dew_lesson import sprout_fixture
from garden_tour import expect_room_centered, swipe
from scene_music import SEED_SETUP, button, context_for, taps

parser = argparse.ArgumentParser()
parser.add_argument("--screenshots", type=Path)
args = parser.parse_args()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    context, url, blank = context_for(browser, str(Path('dist').resolve()))
    context.add_init_script(SAMPLE_PROBE)
    page = context.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.set_fixed_time('2026-12-01T12:00:00')
    plant = sprout_fixture()['plant']
    for key in ('tutorial', 'sproutDebut', 'sproutBurstPending', 'dewLesson'):
        plant.pop(key, None)
    life = plant['gardenLife']
    life.update(balance=100, visit={'date':life['day'], 'streak':1, 'claimed':True, 'shown':True})
    page.goto(blank)
    page.evaluate(SEED_SETUP, plant)
    page.goto(url)
    taps(page, 'Open garden')
    expect_room_centered(page, 0)
    door = button(page, 'Oak front door')
    stage = page.locator('.room-picture')
    expect(door).to_have_count(0)
    swipe(page, (90, 125), (258, 125))
    assert stage.evaluate("el => el.scrollLeft") == 0
    expect(door).to_have_attribute('aria-expanded', 'false')
    expect(button(page, 'Previous room')).to_have_count(0)
    art = page.locator('.front-door-art')
    closed = art.evaluate('canvas => canvas.toDataURL()')
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=args.screenshots / 'closed-day.png')

    page.emulate_media(reduced_motion='no-preference')
    door.tap()
    expect(door).to_have_attribute('aria-expanded', 'true')
    poses = art.evaluate("""canvas => new Promise(resolve => {
      const samples = new Set();
      const start = performance.now();
      function sample(now) {
        samples.add(canvas.toDataURL());
        if (now - start < 600) requestAnimationFrame(sample);
        else resolve(samples.size);
      }
      requestAnimationFrame(sample);
    })""")
    assert poses > 2, poses
    opened = art.evaluate('canvas => canvas.toDataURL()')
    assert opened != closed
    # Only the moving leaf paints this part of the interior, past the right
    # jamb. Its top rail should land at the same height across the open face.
    tops = art.evaluate("""canvas => {
      const ctx=canvas.getContext('2d'), scale=canvas.width/248;
      return [122,152].map(x=>{
        const column=ctx.getImageData(Math.round(x*scale),0,1,canvas.height).data;
        for(let y=0;y<canvas.height;y++)if(column[4*y+3]>240)return y;
        return -1;
      });
    }""")
    assert min(tops)>=0 and abs(tops[0]-tops[1])<=1, tops
    if args.screenshots:
        page.screenshot(path=args.screenshots / 'open-day.png')
    page.emulate_media(reduced_motion='reduce')
    door.tap()
    expect(door).to_have_attribute('aria-expanded', 'false')
    assert art.evaluate('canvas => canvas.toDataURL()') == closed
    door.tap()
    taps(page, 'Next room')
    expect_room_centered(page, 0)
    expect(door).to_have_count(0)
    taps(page, 'Previous room')
    expect(door).to_have_attribute('aria-expanded', 'true')
    # Night recolors the fixed wood and desk lamp without closing the door.
    page.clock.set_fixed_time('2026-12-01T21:00:00')
    page.wait_for_function("""previous => {
      const art=document.querySelector('.front-door-art');
      return art.toDataURL() !== previous;
    }""", arg=opened)
    door.tap()
    if args.screenshots:
        page.screenshot(path=args.screenshots / 'closed-night.png')

    page.wait_for_function('sampleStarts.length >= 4')
    assert page.evaluate('sampleStarts') == [
        {'name':name, 'loop':False} for name in ['oak-door.mp3','oak-door-close.mp3']*2
    ]
    taps(page, 'Open iSEED', 'Shop', 'Terracotta pot · 10 coins', 'Buy','Keep shopping','Put down iSEED')
    page.clock.set_fixed_time('2026-12-01T21:00:06')
    taps(page,'Package at the front door','Unwrap JonnyPonicsAir parcel','Tap to open','Place in garden')
    expect(door).to_have_count(0)
    expect(button(page, 'Previous placement room')).to_be_disabled()
    expect(page.locator('[data-destination]')).not_to_have_count(0)
    taps(page, 'Cancel move')
    assert not errors, errors
    print('Passed the front entryway swipe, door animation, reduced motion, lighting and return to placement.')
