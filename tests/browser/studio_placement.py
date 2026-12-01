"""Check the studio sill, stool and foreground via the installed shop and room UI."""
import os
from parcel_steps import unwrap_to_place
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from dew_lesson import READ_PLANT, sprout_fixture
from scene_music import SEED_SETUP, context_for, taps

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    context, url, blank = context_for(browser, str(Path('dist').resolve()))
    page = context.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    plant = sprout_fixture()['plant']
    for key in ('tutorial', 'sproutDebut', 'sproutBurstPending', 'dewLesson'):
        plant.pop(key, None)
    life = plant['gardenLife']
    life.update(balance=100, visit={'date':life['day'], 'streak':1, 'claimed':True, 'shown':True})
    for i,slot in enumerate(['1/window-middle','1/desk-end','1/middle-floor-5','1/front-2']):
        plant['graduates'].append(dict(id=f'example-{i}', name='Snake plant', species='snake-plant',
            source='shop', generation=1, plantedAt=1, movedAt=2, slot=slot))
    page.goto(blank)
    page.evaluate(SEED_SETUP,plant)
    page.goto(url)
    taps(page,'Open garden','Open iSEED','Shop','Maneki-neko · 30 coins','Buy')
    unwrap_to_place(page)
    taps(page,'Next placement room')
    room=page.locator('.room-frame').nth(1)
    expect(room.locator('[data-destination]')).to_have_count(42)  # 45 shared minus four residents, plus stand
    if folder:=os.getenv('GARDEN_SCREENSHOTS'):
        Path(folder).mkdir(exist_ok=True, parents=True)
        page.screenshot(path=Path(folder)/'studio-spots.png')
    taps(page,'Place at Right studio windowsill','Place here')
    target=page.get_by_role('button',name='Maneki-neko · Right studio windowsill',exact=True)
    target.tap()
    taps(page,'Move to another spot','Place at Studio stool','Place here')
    taps(page,'Maneki-neko · Studio stool','Move to another spot','Place at Front studio floor, spot 4','Place here')
    expect(page.get_by_role('button',name='Maneki-neko · Front studio floor, spot 4',exact=True)).to_be_visible()
    page.reload()
    taps(page,'Open garden','Next room')
    item=page.get_by_role('button',name='Maneki-neko · Front studio floor, spot 4',exact=True)
    expect(item).to_be_visible()
    expect(page.locator('[data-water-plant="example-0"]')).to_be_visible()
    page.locator('[data-slot="1/window-middle"][data-occupied]').tap()
    taps(page,'Water plant')
    expect(page.get_by_role('meter',name='Water reservoir')).to_have_attribute('aria-valuenow','100')
    taps(page,'Close menu')
    expect(page.locator('[data-water-plant="example-0"]')).to_have_count(0)
    if folder:
        page.screenshot(path=Path(folder)/'studio-depth.png')
    saved=page.evaluate(READ_PLANT)
    assert saved['gardenLife']['balance']==70
    assert next(i['slot'] for i in saved['gardenLife']['items'] if i['sku']=='neko')=='1/front-4'
    assert not errors,errors
    browser.close()
    print('Passed studio sill purchase, stool and foreground placement, watering and reload.')
