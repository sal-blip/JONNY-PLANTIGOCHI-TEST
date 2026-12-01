"""Reach the greenhouse through the studio, furnish a bench, and revisit the saved room."""
import os
from parcel_steps import unwrap_to_place
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from dew_lesson import READ_PLANT, sprout_fixture
from scene_music import SEED_SETUP, context_for, taps

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    ctx, url, blank = context_for(browser, str(Path('dist').resolve()))
    page = ctx.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    plant = sprout_fixture()['plant']
    for key in ('tutorial','sproutDebut','sproutBurstPending','dewLesson'):
        plant.pop(key,None)
    life = plant['gardenLife']
    life.update(balance=200, visit={'date':life['day'],'streak':1,'claimed':True,'shown':True})
    for i,(species,slot) in enumerate([
        ('snake-plant','back-0-0'),('moth-orchid','back-0-4'),
        ('monkey-tail-cactus','left-0-1'),('queen-anthurium','right-1-1'),
        ('snake-plant','left-2-2'),('golden-pothos','back-1-2'),
        ('bird-of-paradise','entrance-left-0-0'),('moth-orchid','entrance-right-1-1')
    ]):
        plant['graduates'].append(dict(id=f'bench-{i}',name=species,species=species,source='shop',
            generation=1,plantedAt=1,movedAt=2,slot='greenhouse/'+slot))
    page.goto(blank)
    page.evaluate(SEED_SETUP,plant)
    page.goto(url)
    def capture(name):
        if folder:=os.getenv('GARDEN_SCREENSHOTS'):
            Path(folder).mkdir(exist_ok=True,parents=True)
            page.screenshot(path=Path(folder)/(name+'.png'))
    taps(page,'Open garden','Next room')
    door=page.get_by_role('button',name='Enter greenhouse',exact=True)
    width=page.viewport_size['width']
    assert door.bounding_box()['x']>=width
    capture('studio-arrival')
    from garden_tour import swipe
    swipe(page,(290,108),(150,108))
    page.wait_for_function("""() => {
      const r=document.querySelector('[data-greenhouse-door]').getBoundingClientRect();
      return r.left>0 && r.right<innerWidth-30;
    }""")
    capture('studio-door')
    page.emulate_media(reduced_motion='no-preference')
    # The doorway is centered on the projected side wall (native x=30..160).
    passage=page.locator('.studio-passage').bounding_box()
    bounds=door.bounding_box()
    center=(bounds['x']+bounds['width']/2-passage['x'])/passage['width']
    assert abs(center-95/160)<.015,center

    # A second left swipe enters; a right swipe returns to the same framing.
    swipe(page,(290,108),(150,108))
    expect(page.get_by_role('button',name='Plant studio',exact=True)).to_be_visible()
    expect(page.locator('.greenhouse-curtain')).to_be_hidden()
    swipe(page,(110,370),(250,370))
    expect(door).to_be_visible()
    expect(page.locator('.greenhouse-curtain')).to_be_hidden()
    assert abs(door.bounding_box()['x']-bounds['x'])<=1

    # Tap near the recessed pull on the near jamb at phone scale.
    bounds=door.bounding_box()
    door.tap(position={'x':bounds['width']*.82,'y':bounds['height']*.57})
    expect(page.locator('.greenhouse-curtain')).to_be_hidden()
    expect(page.get_by_role('img',name='Greenhouse with glass walls',exact=False)).to_be_visible()
    expect(page.locator('.greenhouse-curtain')).to_be_hidden()
    capture('greenhouse')
    layers=page.locator('.room-frame .room-depth')
    def pixels(layer):
        return layers.nth(layer).evaluate("canvas=>canvas.toDataURL()")
    view,structure=pixels(0),pixels(1)
    page.wait_for_function("previous=>document.querySelector('.room-depth').toDataURL()!==previous",arg=view)
    assert pixels(1)==structure
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(200)
    still=pixels(0)
    page.wait_for_timeout(550)
    assert pixels(0)==still
    expect(page.locator('[data-water-plant="bench-0"]')).to_be_visible()
    page.locator('[data-slot="greenhouse/back-0-0"][data-occupied]').tap()
    taps(page,'Water plant')
    expect(page.get_by_role('meter',name='Water reservoir')).to_have_attribute('aria-valuenow','100')
    taps(page,'Close menu')
    expect(page.locator('[data-water-plant="bench-0"]')).to_have_count(0)
    taps(page,'Plant studio')
    bounds=door.bounding_box()
    assert 0<bounds['x']<width-bounds['width']-30,bounds
    taps(page,'Open iSEED','Shop','Maneki-neko · 30 coins','Buy')
    unwrap_to_place(page)
    taps(page,'Next placement room','Next placement room','Enter greenhouse')
    expect(page.locator('.greenhouse-curtain')).to_be_hidden()
    expect(page.locator('[data-destination]')).to_have_count(40)
    taps(page,'Place at Lower entrance bench, left, spot 2','Place here')
    expect(page.get_by_role('button',name='Maneki-neko · Lower entrance bench, left, spot 2')).to_be_visible()
    page.reload()
    taps(page,'Open garden','Next room','Next room','Enter greenhouse','Maneki-neko · Lower entrance bench, left, spot 2',
         'Move to another spot')
    swipe(page,(110,370),(250,370))
    taps(page,'Place at Studio stool','Place here')
    saved=page.evaluate(READ_PLANT)
    assert saved['gardenLife']['balance']==170
    assert saved['graduates'][0]['soilWateredAt'] > saved['graduates'][0]['movedAt']
    assert next(i['slot'] for i in saved['gardenLife']['items'] if i['sku']=='neko')=='1/stool'
    taps(page,'Enter greenhouse','Open iSEED','Share')
    expect(page.get_by_role('heading',name='Greenhouse')).to_be_visible()
    taps(page,'Take photo','Open captured photos')
    expect(page.get_by_alt_text('Selected garden photo')).to_be_visible()
    assert not errors,errors
    if os.getenv('GARDEN_SCREENSHOTS'):
        night=page.evaluate("() => {const d=new Date();d.setHours(21,30,0,0);return d.toISOString()}")
        page.clock.set_fixed_time(night)
        page.reload()
        taps(page,'Open garden','Next room','Next room','Enter greenhouse')
        expect(page.get_by_role('button',name='Plant studio',exact=True)).to_be_visible()
        expect(page.locator('.greenhouse-curtain')).to_be_hidden()
        capture('greenhouse-night')
    print('Passed greenhouse entry, return, bench placement, watering, reload, cross-door move and camera.')
