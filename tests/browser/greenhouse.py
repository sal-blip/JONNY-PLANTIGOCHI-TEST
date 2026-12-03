"""Reach the greenhouse through the studio, furnish a bench, and revisit the saved room."""
import os
from parcel_steps import unwrap_to_place
from pathlib import Path
from time import time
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
    # Unlock the next suite so a pan past the doorway would reveal another room.
    for slot in range(4):
        plant['graduates'].append(dict(id=f'indoor-{slot}', name='Fern',species='monstera',
            generation=1,plantedAt=1,movedAt=2,slot=slot))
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

    # Watch the camera during the finger stroke as well as the final location.
    def held_swipe(start,end):
        cdp=ctx.new_cdp_session(page)
        try:
            def touch(kind,x,y):
                cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[] if kind=='touchEnd' else [dict(x=x,y=y)],timestamp=time()))
            touch('touchStart',*start)
            page.wait_for_timeout(460)
            for fraction in (.25,.5,.75,1):
                touch('touchMove',*(a+(b-a)*fraction for a,b in zip(start,end)))
                page.wait_for_timeout(95)
            trace=page.evaluate('window.crossingTrace')
            assert trace['drift']<=trace['allowed']+1,trace
            assert page.locator('.greenhouse-curtain').is_hidden()
            touch('touchEnd',*end)
        finally:
            cdp.detach()

    def cross(start,end,destination,held=False,allowed=0,action=None):
        page.evaluate("""allowed => {
          const stage=document.querySelector('.room-picture'), veil=document.querySelector('.greenhouse-curtain');
          const origin=stage.scrollLeft, frame=stage.querySelector('.room-frame');
          const trace=window.crossingTrace={drift:0,allowed,black:null,fadeOut:false,fadeIn:false};
          const motion=()=>{trace.drift=Math.max(trace.drift,Math.abs(stage.scrollLeft-origin))};
          document.addEventListener('pointermove',motion);
          const observer=new MutationObserver(()=>{
            if(frame.isConnected)return;
            trace.black=Number(getComputedStyle(veil).opacity);
            document.removeEventListener('pointermove',motion);
            observer.disconnect();
          });
          observer.observe(stage,{subtree:true,childList:true});
          function sample(){
            const opacity=Number(getComputedStyle(veil).opacity);
            if(!veil.hidden && opacity>0 && opacity<1)trace[frame.isConnected?'fadeOut':'fadeIn']=true;
            if(trace.black===null || !veil.hidden)requestAnimationFrame(sample);
          }
          requestAnimationFrame(sample);
        }""",allowed)
        if action: action()
        elif held: held_swipe(start,end)
        else: swipe(page,start,end)
        expect(destination).to_be_visible()
        expect(page.locator('.greenhouse-curtain')).to_be_hidden()
        trace=page.evaluate("window.crossingTrace")
        assert trace['drift']<=allowed+1 and trace['black']>=.99 and trace['fadeOut'] and trace['fadeIn'],trace

    cross((290,108),(150,108),page.get_by_role('button',name='Plant studio',exact=True))
    cross((110,370),(250,370),door)
    assert abs(door.bounding_box()['x']-bounds['x'])<=1

    cross((290,108),(150,108),page.get_by_role('button',name='Plant studio',exact=True),held=True)
    cross((110,370),(250,370),door,held=True)

    # Approach from the studio in one long drag. The camera can reveal the door,
    # but must stop there even when the finger continues toward the next suite.
    stage=page.locator('.room-picture')
    threshold=stage.evaluate("e=>e.scrollLeft")
    page.emulate_media(reduced_motion='reduce')
    taps(page,'Previous room')
    approach=threshold-stage.evaluate("e=>e.scrollLeft")
    assert 0<approach<270,approach
    page.emulate_media(reduced_motion='no-preference')
    cross((350,108),(35,108),page.get_by_role('button',name='Plant studio',exact=True),held=True,allowed=approach)
    cross((110,370),(250,370),door,held=True)

    # A swipe restores focus to the door. It should only display a ring for keyboard input.
    expect(door).to_be_focused()
    assert door.evaluate("e=>getComputedStyle(e).outlineStyle")== 'none'
    assert door.evaluate("e=>getComputedStyle(e).boxShadow")== 'none'
    page.keyboard.press('Tab')
    page.keyboard.press('Shift+Tab')
    expect(door).to_be_focused()
    assert door.evaluate("e=>getComputedStyle(e).outlineStyle") not in ('none','hidden')

    # Some phone browsers retain :focus-visible when a swipe moves focus.
    # Switch input modality while leaving native keyboard focus on the door.
    page.evaluate("window.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch'}))")
    assert door.evaluate("e=>e.matches(':focus-visible') && getComputedStyle(e).outlineStyle==='none' && getComputedStyle(e).boxShadow==='none'")

    # The door is the next chevron stop even with another unlocked suite.
    forward=page.get_by_role('button',name='Next room',exact=True)
    back=page.get_by_role('button',name='Previous room',exact=True)
    exit_door=page.get_by_role('button',name='Plant studio',exact=True)
    expect(forward).to_have_attribute('title','Greenhouse')
    cross(None,None,exit_door,action=forward.tap)
    expect(forward).to_have_attribute('title','Living room 2')
    cross(None,None,page.get_by_role('img',name='Living room 2 with',exact=False),action=forward.tap)
    expect(back).to_have_attribute('title','Greenhouse')
    cross(None,None,exit_door,action=lambda: page.keyboard.press('ArrowLeft'))
    cross(None,None,door,action=back.tap)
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
    taps(page,'Next placement room','Next placement room','Next placement room')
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
    # A smaller garden can enter through the same chevron and ends at the greenhouse.
    small_ctx, url, blank=context_for(browser, str(Path('dist').resolve()))
    fresh=small_ctx.new_page()
    fresh.goto(blank)
    fresh.evaluate(SEED_SETUP,{**plant,'graduates':[]})
    fresh.goto(url)
    taps(fresh,'Open garden','Next room','Next room','Next room')
    expect(fresh.get_by_role('button',name='Plant studio',exact=True)).to_be_visible()
    expect(fresh.locator('[data-room-direction=right]')).to_be_disabled()
    taps(fresh,'Previous room')
    expect(fresh.get_by_role('button',name='Next room',exact=True)).to_have_attribute('title','Greenhouse')
    small_ctx.close()
    if os.getenv('GARDEN_SCREENSHOTS'):
        night=page.evaluate("() => {const d=new Date();d.setHours(21,30,0,0);return d.toISOString()}")
        page.clock.set_fixed_time(night)
        page.reload()
        taps(page,'Open garden','Next room','Next room','Enter greenhouse')
        expect(page.get_by_role('button',name='Plant studio',exact=True)).to_be_visible()
        expect(page.locator('.greenhouse-curtain')).to_be_hidden()
        capture('greenhouse-night')
    print('Passed greenhouse entry, return, bench placement, watering, reload, cross-door move and camera.')
