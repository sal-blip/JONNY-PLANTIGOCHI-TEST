"""Listen for the decoded count and payout cues on free and paid spins."""
from pathlib import Path
from sample_probe import SAMPLE_PROBE
from playwright.sync_api import sync_playwright, expect
from dew_lesson import sprout_fixture
from scene_music import SEED_SETUP, context_for, taps

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for draw,win in [(0,'coin-win'),(.85,'growth-win'),(.99,'collector-win')]:
        ctx,url,blank=context_for(browser,str(Path('dist').resolve()))
        ctx.add_init_script("""const randomValues=crypto.getRandomValues.bind(crypto);
            crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===2
            ? a.fill(Math.floor(DRAW * 2**32)):randomValues(a);
""".replace('DRAW',str(draw)))
        ctx.add_init_script(SAMPLE_PROBE)
        page=ctx.new_page()
        page.set_default_timeout(10000)
        page.emulate_media(reduced_motion='no-preference')
        paths=[]
        page.on('request',lambda req:paths.append(req.url.split('/')[-1]) if '/sfx/' in req.url else None)
        page.goto(blank)
        plant=sprout_fixture()['plant']
        plant.pop('sproutDebut',None)
        plant['gardenTour']='rewards'
        wallet=plant['gardenLife']
        wallet.update(tokenBook={'bought':1,'spent':0},visit={'date':wallet['day'],'streak':1,'claimed':False})
        page.evaluate(SEED_SETUP,plant)
        page.goto(url)
        taps(page,'Open daily rewards')
        expected=[]
        for label in (['Spin for free','Spin for 1 token'] if draw==0 else ['Spin for free']):
            taps(page,label)
            expect(page.get_by_role('heading',name='You won',exact=False)).to_be_visible(timeout=10000)
            expected.extend([{'name':'slots-extended-2.mp3','loop':False},{'name':win+'.mp3','loop':False}])
            page.wait_for_function('count=>sampleStarts.length>=count',arg=len(expected))
            assert page.evaluate('sampleStarts')==expected
            if draw==0:taps(page,'Back to rewards')
        assert paths==['slots-extended-2.mp3',win+'.mp3'],paths
        print('Verified one reel cue per spin and',win,flush=True)
        ctx.close()
    browser.close()
