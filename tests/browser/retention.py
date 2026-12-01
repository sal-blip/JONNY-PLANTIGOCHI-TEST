"""Verify the short opening, a daily return, and Goals & Achievements."""
import re
from pathlib import Path
from datetime import datetime, timezone

from playwright.sync_api import expect, sync_playwright

from dew_lesson import READ_PLANT
from garden_tour import finish_garden_tour
from scene_music import SEED_SETUP, button, context_for, taps

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    context, url, blank = context_for(browser, str(Path('dist').resolve()))
    context.add_init_script('''Object.defineProperty(navigator, 'clipboard', {
      value:{writeText:async text=>{window.copiedAchievement=text;}},configurable:true,
    });
    navigator.share=async data=>{window.sharedAchievement=data;};''')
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
    first_leaf = hub.get_by_role('button',name='Share First new leaf')
    first_leaf.tap()
    taps(page,'Share link','Copy achievement link')
    payload=page.evaluate('sharedAchievement')
    assert 'unfurled its first new leaf' in payload['text']
    assert payload['url'].endswith('/achievements/first-new-leaf')
    assert page.evaluate('copiedAchievement').endswith('/achievements/first-new-leaf')
    expect(hub.get_by_role('link',name='Save image')).to_have_attribute('href',re.compile('/social/achievements/first-new-leaf.png$'))
    first_leaf.tap()
    hub.get_by_role('button', name='Daily rewards', exact=False).tap()
    expect(page.get_by_role('dialog', name='Daily rewards')).to_be_visible()
    page.get_by_role('button', name=re.compile('Claim .* coins')).tap()
    taps(page, 'Close daily rewards')
    expect(hub).to_be_visible()

    taps(page, 'Browse plants', 'Wishlist · Snake plant', 'Wishlist · Terracotta pot')
    expect(button(page, 'Wishlist · Snake plant')).to_have_attribute('aria-pressed','true')
    expect(page.get_by_role('dialog', name='Snake plant')).to_have_count(0)
    expect(page.get_by_role('checkbox', name='My wishlist')).to_have_count(0)
    taps(page, 'Wishlist')
    expect(button(page,'Wishlist')).to_have_attribute('aria-pressed','true')
    expect(button(page, 'Snake plant · 100 coins')).to_be_visible()
    expect(button(page, 'Wishlist · Terracotta pot')).to_have_attribute('aria-pressed','true')
    taps(page, 'Wishlist · Terracotta pot')
    expect(button(page, 'Wishlist · Terracotta pot')).to_have_count(0)
    assert page.evaluate(READ_PLANT)['gardenLife']['wishlistItems'] == ['snake-plant']
    taps(page, 'Snake plant · 100 coins')
    page.get_by_role('dialog', name='Snake plant').get_by_role('button', name='Back').tap()
    page.get_by_role('button', name=re.compile('Goals & Achievements')).tap()
    wishlist=hub.get_by_role('region',name='Active goals').locator('li').filter(has_text='Snake plant')
    expect(wishlist).to_contain_text(re.compile('Ready to buy|coins to go'))
    taps(page, 'Open camera', 'Take photo', 'Enter this photo')
    expect(page.get_by_text('Ribbon saved in your Journal.')).to_be_visible()
    assert any(e['id'].startswith('windowsill-show/') for e in page.evaluate(READ_PLANT)['gardenLife']['events'])

    page.get_by_role('button', name=re.compile('Goals & Achievements')).tap()
    expect(hub.get_by_text('1 earned', exact=True)).to_be_visible()
    expect(hub.get_by_role('region',name='Completed goals').get_by_text('Weekly Windowsill Show',exact=True)).to_be_visible()
    expect(hub.get_by_role('region',name='Active goals').get_by_text('Weekly Windowsill Show',exact=True)).to_have_count(0)
    taps(page, 'Play Vine Trail')
    expect(page.get_by_role('group', name=re.compile('Vine Trail'))).to_be_visible()
    taps(page, 'Play heart')
    expect(page.locator('.lcd-status')).to_contain_text('Best 1',timeout=10000)
    assert page.evaluate(READ_PLANT)['gardenLife']['vineBest'] == 1
    saved=page.evaluate(READ_PLANT)
    saved['gardenLife'].update(vineBest=24,firstPotPlaced=True)
    saved['graduates'].append(dict(id='snake-prize',name='Snake plant',species='snake-plant',source='shop',
        generation=1,plantedAt=1,movedAt=2,slot=0))
    page.goto(blank)
    page.evaluate(SEED_SETUP,saved)
    page.goto(url)
    taps(page,'Open Plantigochi menu','Goals & Achievements')
    active=hub.get_by_role('region',name='Active goals')
    completed=hub.get_by_role('region',name='Completed goals')
    expect(active.get_by_text('Collect 30 suns in one run.')).to_be_visible()
    expect(completed.get_by_text('Set out a pot')).to_be_visible()
    expect(active.get_by_text('Set out a pot')).to_have_count(0)
    expect(completed.get_by_text('Snake plant')).to_be_visible()
    expect(hub.get_by_role('button',name='Share Vine Trail · 10 suns')).to_have_count(1)
    expect(hub.get_by_role('button',name='Share Vine Trail · 20 suns')).to_have_count(1)
    expect(hub.get_by_role('button',name='Share Vine Trail · 30 suns')).to_have_count(0)
    assert not errors, errors
    browser.close()

print('Passed gifted sprout, daily care, Goals & Achievements, weekly ribbon, wishlist and Vine Trail best.')
