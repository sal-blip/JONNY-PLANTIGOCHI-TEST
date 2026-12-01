"""Listen for the decoded count and payout cues on the first rewards spin."""
from pathlib import Path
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
            window.spinAudio=[];
            const start=AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start=function(...args){
              if(this.buffer?.duration>2 && this.buffer.duration<5)
                spinAudio.push({loop:this.loop,time:performance.now()});
              return start.apply(this,args);
            };""".replace('DRAW',str(draw)))
        page=ctx.new_page()
        page.set_default_timeout(10000)
        page.emulate_media(reduced_motion='no-preference')
        paths=[]
        page.on('request',lambda req:paths.append(req.url.split('/')[-1]) if '/sfx/' in req.url else None)
        page.goto(blank)
        plant=sprout_fixture()['plant']
        plant.pop('sproutDebut',None)
        plant['gardenTour']='rewards'
        page.evaluate(SEED_SETUP,plant)
        page.goto(url)
        taps(page,'Open daily rewards','Spin for free')
        expect(page.get_by_role('heading',name='You won',exact=False)).to_be_visible(timeout=10000)
        page.wait_for_function('spinAudio.some(s=>s.loop) && spinAudio.some(s=>!s.loop)')
        assert paths==['reel-count.mp3',win+'.mp3'],paths
        print('Verified reel count and',win,flush=True)
        ctx.close()
    browser.close()
