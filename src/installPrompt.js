export function phonePlatform(device){
  if(/iPad|iPhone|iPod/.test(device.userAgent) || (device.platform==='MacIntel' && device.maxTouchPoints>1))return 'ios';
  return /Android/i.test(device.userAgent)?'android':'desktop';
}

// Keep the one-use browser invitation even if it arrives before React mounts.
export function createInstallPrompt(browser) {
  const display = browser.matchMedia?.('(display-mode: standalone)');
  const subscribers = new Set();
  let invitation = null;
  let state = 'manual';

  const isStandalone = () => Boolean(display?.matches || browser.navigator.standalone === true);
  const getState = () => isStandalone() ? 'installed' : state;
  function notify() { for (const update of subscribers) update(); }
  function setState(next) { state = next; notify(); }

  browser.addEventListener('beforeinstallprompt', event => {
    if (getState() === 'installed') return;
    event.preventDefault();
    invitation = event;
    setState('available');
  });
  browser.addEventListener('appinstalled', () => {
    invitation = null;
    setState('installed');
  });
  display?.addEventListener('change', notify);

  async function prompt() {
    if (!invitation || getState() !== 'available') return 'unavailable';
    const event = invitation;
    invitation = null;
    setState('prompting');
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (state === 'prompting') setState(choice?.outcome === 'accepted' ? 'accepted' : 'manual');
      return choice?.outcome;
    } catch {
      if (state === 'prompting') setState('manual');
      return 'unavailable';
    }
  }

  return {
    getState, isStandalone, prompt,
    subscribe(update) {
      subscribers.add(update);
      return () => subscribers.delete(update);
    },
  };
}
