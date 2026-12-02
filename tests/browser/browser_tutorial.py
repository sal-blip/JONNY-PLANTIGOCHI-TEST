"""Recover a garden from the former browser-play release into a fresh installation."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from dew_lesson import READ_PLANT, sprout_fixture
from scene_music import SEED_SETUP, context_for, taps

parser=argparse.ArgumentParser()
parser.add_argument('--transfer',choices=['chromium-to-webkit','webkit-to-chromium'])
args=parser.parse_args()
source = str(Path('dist').resolve())
with sync_playwright() as pw, TemporaryDirectory() as directory:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    webkit=pw.webkit.launch() if args.transfer else None
    original=webkit if args.transfer=='webkit-to-chromium' else browser
    destination=webkit if args.transfer=='chromium-to-webkit' else browser
    ctx, url, blank = context_for(original, source, installed=False)
    page = ctx.new_page()
    page.goto(blank)
    legacy = sprout_fixture()['plant']
    page.evaluate(SEED_SETUP, legacy)
    page.evaluate("localStorage.setItem('plantigochi.browser-play','yes')")
    page.goto(url+'#play')
    expect(page.get_by_role('button',name='Play Vine Trail')).to_be_visible()
    page.goto(url+'#install')
    expect(page.get_by_role('heading',name='How to install')).to_be_visible()
    with page.expect_download() as download:
        taps(page,'Back up garden')
    file = Path(directory)/download.value.suggested_filename
    download.value.save_as(file)
    assert page.evaluate(READ_PLANT)['id'] == legacy['id']
    installed, url, _ = context_for(destination, source)
    app = installed.new_page()
    app.goto(url)
    expect(app.get_by_role('button',name='Restore a garden')).to_be_visible()
    app.get_by_label('Garden backup',exact=True).set_input_files(file)
    taps(app,'Restore this garden')
    expect(app.get_by_role('button',name='Play Vine Trail')).to_be_visible()
    assert app.evaluate(READ_PLANT)['id'] == legacy['id']
    app.reload()
    expect(app.get_by_role('button', name='Play Vine Trail')).to_be_visible()
    expect(app.get_by_role('heading', name='Welcome back, gardener')).to_have_count(0)
    assert app.evaluate(READ_PLANT)['id'] == legacy['id']
    old, url, blank = context_for(browser, source, installed=False)
    tab = old.new_page()
    tab.goto(blank)
    tab.evaluate("([key, plant]) => localStorage.setItem(key, JSON.stringify(plant))",
                 [sprout_fixture()['key'], legacy])
    tab.goto(url+'#install')
    expect(tab.get_by_role('heading', name='How to install')).to_be_visible()
    expect(tab.get_by_role('button', name='Back up garden')).to_be_visible()
    old.close()
    print('Saved browser gardens bypass the tour, export a backup, and resume the same lesson after restore and relaunch.')
    for context in (installed,ctx):
        context.unroute_all(behavior='wait')
        context.close()
    if webkit: webkit.close()
    browser.close()
