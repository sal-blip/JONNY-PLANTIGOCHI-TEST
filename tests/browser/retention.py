"""Verify the short opening, a daily return, and Goals & Achievements."""
import re
from pathlib import Path
from datetime import datetime, timezone

from playwright.sync_api import expect, sync_playwright

from dew_lesson import READ_PLANT
from garden_tour import finish_garden_tour
from scene_music import button, context_for, taps

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    context, url, _ = context_for(browser, str(Path('dist').resolve()))
    page = context.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    taps(page, 'Name your seed', 'Keep Monstera', 'Open toy menu', 'Choose Care', 'Choose Water')
    expect(button(page, 'Use gifted Growth Spurt')).to_be_visible()
    page.reload()
    taps(page, 'Use gifted Growth Spurt')
    expect(page.locator('.plant-pixel[data-stage="sprout"]')).to_be_visible()
    assert page.evaluate(READ_PLANT)['gardenLife']['balance'] == 12
    taps(page, 'Maybe later', 'Claim 20 coins')
    finish_garden_tour(page)

    page.reload()
    plant = page.evaluate(READ_PLANT)
    day_after = plant['lastDrink'] + 24 * 60 * 60 * 1000
    page.clock.set_fixed_time(datetime.fromtimestamp(day_after / 1000, timezone.utc))
    page.reload()
    expect(page.locator('.plant-pixel[data-stage="sprout"]')).to_have_attribute('aria-label', re.compile('new leaf'))
    expect(page.get_by_role('dialog', name='Daily rewards')).not_to_be_visible()
    taps(page, 'Open toy menu', 'Choose Care', 'Choose Water')
    page.wait_for_function('''async expected => {
      const db=await new Promise(resolve=>{
        const req=indexedDB.open('plantigochi.pocket.garden',1);
        req.onsuccess=()=>resolve(req.result);
      });
      return await new Promise(resolve=>{
        const req=db.transaction('garden').objectStore('garden').get('current');
        req.onsuccess=()=>{db.close();resolve(JSON.parse(req.result).lastDrink===expected);};
      });
    }''', arg=day_after)

    taps(page, 'Back on toy', 'Back on toy', 'Open Plantigochi menu', 'Goals & Achievements')
    hub = page.get_by_role('dialog', name='Goals & Achievements')
    expect(hub.get_by_text('First new leaf')).to_be_visible()
    hub.get_by_role('button', name='Daily rewards', exact=False).tap()
    expect(page.get_by_role('dialog', name='Daily rewards')).to_be_visible()
    page.get_by_role('button', name=re.compile('Claim .* coins')).tap()
    taps(page, 'Close daily rewards')
    expect(hub).to_be_visible()

    taps(page, 'Browse plants', 'Snake plant · 100 coins', 'Save to wishlist')
    expect(button(page, 'Saved to wishlist')).to_be_visible()
    page.get_by_role('dialog', name='Snake plant').get_by_role('button', name='Back').tap()
    page.get_by_role('button', name=re.compile('Goals & Achievements')).tap()
    expect(hub.get_by_text(re.compile('Snake plant · .* coins to go'))).to_be_visible()
    taps(page, 'Open camera', 'Take photo', 'Enter this photo')
    expect(page.get_by_text('Ribbon saved in your Journal.')).to_be_visible()
    assert any(e['id'].startswith('windowsill-show/') for e in page.evaluate(READ_PLANT)['gardenLife']['events'])

    page.get_by_role('button', name=re.compile('Goals & Achievements')).tap()
    expect(hub.get_by_text('1 earned', exact=True)).to_be_visible()
    taps(page, 'Play Vine Trail')
    expect(page.get_by_role('group', name=re.compile('Vine Trail'))).to_be_visible()
    taps(page, 'Play heart')
    expect(page.locator('.lcd-status')).to_contain_text('Best 1',timeout=10000)
    assert page.evaluate(READ_PLANT)['gardenLife']['vineBest'] == 1
    assert not errors, errors
    browser.close()

print('Passed gifted sprout, daily care, Goals & Achievements, weekly ribbon, wishlist and Vine Trail best.')
