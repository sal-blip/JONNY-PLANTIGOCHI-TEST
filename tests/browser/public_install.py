"""Exercise tab-first onboarding, daily deferral and browser-specific installation help."""
import argparse
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from dew_lesson import READ_PLANT, sprout_fixture
from scene_music import SEED_SETUP, context_for, taps

ANDROID='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'
SAFARI='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1'
CHROME_IOS=SAFARI.replace('Version/18.0','CriOS/130.0')
source=str(Path('dist').resolve())
parser=argparse.ArgumentParser()
parser.add_argument('--webkit',action='store_true', help='Run iPhone paths on the WebKit engine')
args=parser.parse_args()

def public(browser,ua,installed=False):
    ctx,url,blank=context_for(browser,source,installed=installed)
    ctx.add_init_script(f"Object.defineProperty(navigator,'userAgent',{{value:{ua!r}}})")
    page=ctx.new_page()
    page.set_default_timeout(10000)
    return ctx,url,blank,page

def tour(browser,ua):
    ctx,url,_,page=public(browser,ua)
    page.goto(url)
    expect(page.get_by_role('button',name='Start playing')).to_be_visible()
    taps(page,'Take a peek','Next','Continue')
    for game in ('Vine Trail','Dew Catch','Leaf Pairs'):
        expect(page.get_by_role('img',name=game+' on the Plantigochi display')).to_be_visible()
    taps(page,'Continue','Start playing','Name your seed','Keep Monstera','Open toy menu','Choose Care','Choose Water')
    expect(page.get_by_role('button',name='Use gifted Growth Spurt')).to_be_visible()
    expect(page.get_by_label('Home Screen invitation')).to_have_count(0)
    saved=page.evaluate(READ_PLANT)
    page.reload()
    expect(page.get_by_role('button',name='Use gifted Growth Spurt')).to_be_visible()
    assert page.evaluate(READ_PLANT)['id']==saved['id']
    ctx.close()

def settled(page,blank):
    plant=sprout_fixture()['plant']
    for key in ('tutorial','sproutDebut','sproutBurstPending','dewLesson','gardenTour'):
        plant.pop(key,None)
    page.goto(blank)
    page.evaluate(SEED_SETUP,plant)
    return plant['id']

def invite(browser,ua,kind):
    ctx,url,blank,page=public(browser,ua)
    plant_id=settled(page,blank)
    today=datetime.now().replace(hour=15,minute=0,second=0,microsecond=0)
    page.clock.set_fixed_time(today)
    page.goto(url)
    later=page.get_by_role('button',name='Maybe tomorrow')
    expect(later).to_be_visible(timeout=15000)
    taps(page,'Maybe tomorrow')
    page.reload()
    expect(page.get_by_role('button',name='Open garden')).to_be_visible()
    page.wait_for_timeout(4600)
    expect(later).to_have_count(0)
    page.clock.set_fixed_time(today+timedelta(days=1))
    expect(later).to_be_visible(timeout=15000)
    if kind=='native':
        page.evaluate("""() => {
          const e=new Event('beforeinstallprompt',{cancelable:true});
          window.asked=0;e.prompt=async()=>{if(navigator.userActivation.isActive)asked++};
          e.userChoice=Promise.resolve({outcome:'dismissed'});dispatchEvent(e);
        }""")
    taps(page,'Install Plantigochi')
    if kind=='native':
        assert page.evaluate('asked')==1
        page.reload()
        expect(page.get_by_role('button',name='Open garden')).to_be_visible()
        page.wait_for_timeout(4600)
        expect(later).to_have_count(0)
    else:
        expect(page.get_by_role('heading',name='How to install')).to_be_visible()
        if kind=='embedded':
            expect(page.get_by_text('Open in browser',exact=True)).to_be_visible()
        else:
            expect(page.get_by_text('Add to Home Screen',exact=True)).to_be_visible()
            expect(page.get_by_text('In Chrome on iPhone' if kind=='ios-chrome' else 'In Safari, tap Share',exact=False)).to_be_visible()
        expect(page.get_by_role('button',name='Back up garden')).to_be_visible()
        taps(page,'Close menu')
    assert page.evaluate(READ_PLANT)['id']==plant_id
    ctx.close()
    print(kind,'passed reminder, snooze, next-day return and install path',flush=True)

with sync_playwright() as pw:
    browser=pw.webkit.launch() if args.webkit else pw.chromium.launch(executable_path='/usr/bin/chromium')
    for ua,kind in ([(SAFARI,'safari'),(CHROME_IOS,'ios-chrome')] if args.webkit else
                    [(ANDROID,'native'),(SAFARI+' [FBAN/FBIOS]','embedded')]):
        tour(browser,ua)
        invite(browser,ua,kind)
    # Cross-browser handoff links also work before a player names a seed.
    ctx,url,_,page=public(browser,CHROME_IOS if args.webkit else ANDROID)
    page.goto(url+'#install')
    if args.webkit:
        expect(page.get_by_text('In Chrome on iPhone',exact=False)).to_be_visible()
    else:
        expect(page.get_by_text('Add to Home screen or Install app',exact=True)).to_be_visible()
    taps(page,'Close menu','Start playing','Name your seed')
    expect(page.get_by_role('button',name='Keep Monstera')).to_be_visible()
    ctx.close()
    ctx,url,blank,page=public(browser,SAFARI if args.webkit else ANDROID,installed=True)
    settled(page,blank)
    page.goto(url+'#install')
    expect(page.get_by_role('button',name='Open garden')).to_be_visible()
    page.wait_for_timeout(4600)
    expect(page.get_by_label('Home Screen invitation')).to_have_count(0)
    ctx.close()
    browser.close()
