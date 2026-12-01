"""Buy two plants, reopen the installed game, unwrap the parcels, and place one."""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from dew_lesson import READ_PLANT, sprout_fixture
from scene_music import SEED_SETUP, context_for, taps, button

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    ctx, url, blank = context_for(browser, str(Path('dist').resolve()))
    page = ctx.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror',lambda err:errors.append(str(err)))
    p = sprout_fixture()['plant']
    for key in ('tutorial','sproutDebut','sproutBurstPending','dewLesson'):
        p.pop(key,None)
    life=p['gardenLife']
    life.update(balance=280,visit={'date':life['day'],'streak':1,'claimed':True,'shown':True})
    page.goto(blank)
    page.evaluate(SEED_SETUP,p)
    page.goto(url)
    taps(page,'Open garden','Open iSEED','Shop','Snake plant · 100 coins','Buy')
    receipt=page.get_by_role('dialog',name='Delivery for you')
    expect(receipt).to_contain_text('Your Snake plant is at the front door.')
    taps(page,'Keep shopping','Raven ZZ · 180 coins','Buy','Go to front door')
    expect(button(page,'Oak front door')).to_be_visible()
    page.reload()
    taps(page,'Open garden','Plant delivery at the front door','Oak front door')
    marker=button(page,'Plant delivery at the front door')
    box=button(page,'Unwrap JonnyPonicsAir parcel')
    expect(marker).to_be_visible()
    expect(box).to_be_visible()
    wallet=lambda:page.evaluate(READ_PLANT)['gardenLife']
    assert wallet()['balance']==0 and len(wallet()['deliveries'])==2
    page.screenshot(path='/tmp/delivery-porch.png')
    box.tap()
    expect(button(page,'Place in garden')).to_have_count(0)
    taps(page,'Leave at door')
    assert len(wallet()['deliveries'])==2
    page.emulate_media(reduced_motion='no-preference')
    box.tap()
    scene=page.locator('dialog.parcel-reveal')
    expect(scene).to_have_attribute('data-phase','sealed')
    assert scene.locator('.sprout-rays').evaluate('el=>getComputedStyle(el).animationName')=='parcel-rays'
    scene.locator('.parcel-box').evaluate('el=>Promise.all(el.getAnimations().map(a=>a.finished))')
    page.screenshot(path='/tmp/delivery-sealed.png')
    taps(page,'Tap to open parcel')
    expect(scene).to_have_attribute('data-phase','burst')
    expect(scene.locator('.parcel-clouds i')).to_have_count(6)
    expect(button(page,'Place in garden')).to_have_count(0)
    expect(scene).to_have_accessible_name('Snake plant')
    taps(page,'Keep in inventory')
    expect(marker).to_be_visible()
    page.emulate_media(reduced_motion='reduce')
    box.tap()
    taps(page,'Tap to open')
    expect(scene).to_have_accessible_name('Raven ZZ')
    page.screenshot(path='/tmp/delivery-unwrapped.png')
    taps(page,'Place in garden')
    page.locator('[data-destination]').first.tap()
    taps(page,'Move in')
    state=page.evaluate(READ_PLANT)
    assert [r['species'] for r in state['graduates'] if r.get('source')=='shop']==['raven-zz']
    assert [r['species'] for r in state['waitingPlants'] if r.get('delivered')]==['snake-plant']
    assert wallet()['deliveries']==[] and wallet()['balance']==0
    expect(marker).to_have_count(0)
    assert not errors,errors
    print('Passed ordering, receipt, reload, sealed preview, animated and reduced-motion unwrapping, queued pickup, inventory and placement.')
