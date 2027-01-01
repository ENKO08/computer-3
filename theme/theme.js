// Light and dark theme for every CALMA page. Runs in the <head>, before anything is painted.
// The first visit follows the device; pressing the button saves a choice in localStorage.
(function () {
  var KEY = 'calm-theme', DARK_BAR = '#11151B';
  var root = document.documentElement;
  var device = matchMedia('(prefers-color-scheme: dark)');
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var chosen = saved(), running = false, fade = 0;

  function saved() {
    try { var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch (e) { return null; }
  }
  function wanted() { return chosen || (device.matches ? 'dark' : 'light'); }

  /** Put the wanted theme on the page. Canvas drawings listen for the event and repaint straight away. */
  function apply() {
    var theme = wanted();
    if (root.getAttribute('data-theme') !== theme) {
      root.setAttribute('data-theme', theme);
      dispatchEvent(new CustomEvent('calm-theme', { detail: theme }));
    }
    label();
  }
  function label() {
    var dark = wanted() === 'dark', text = dark ? 'Switch to light mode' : 'Switch to dark mode';
    document.querySelectorAll('.theme-btn').forEach(function (b) { b.setAttribute('aria-label', text); b.title = text; });
    document.querySelectorAll('meta[name=theme-color]').forEach(function (m) {
      if (!m.dataset.light) m.dataset.light = m.content;
      m.content = dark ? DARK_BAR : m.dataset.light;
    });
  }

  /** The new theme opens as a circle from the middle of the button. */
  function reveal(button) {
    var r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty('--theme-x', x + 'px');
    root.style.setProperty('--theme-y', y + 'px');
    root.classList.add('theme-vt');
    running = true;
    var change = document.startViewTransition(apply);
    change.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () { /* the browser skipped the animation; the theme has still changed */ });
    change.finished.catch(function () {}).then(function () {
      running = false;
      // Pressed again while the circle was opening: go to the theme that was asked for last.
      if (root.getAttribute('data-theme') !== wanted()) reveal(button);
      else root.classList.remove('theme-vt');
    });
  }

  function press(button) {
    chosen = wanted() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, chosen); } catch (e) { /* storage is blocked: the choice lasts for this page */ }
    if (running) { label(); return; }
    if (calm.matches) { apply(); return; }
    if (document.startViewTransition) { reveal(button); return; }
    root.classList.add('theme-fade');
    clearTimeout(fade);
    fade = setTimeout(function () { root.classList.remove('theme-fade'); }, 320);
    apply();
  }

  // <theme-toggle></theme-toggle> works the same in the plain HTML pages and in both versions of React.
  customElements.define('theme-toggle', class extends HTMLElement {
    connectedCallback() {
      if (this.firstChild) return;
      var rays = 'M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4';
      this.innerHTML = '<button type="button" class="theme-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<g class="sun"><circle cx="12" cy="12" r="4.2"/><path d="' + rays + '"/></g><path class="moon" d="M20 14.2A8.3 8.3 0 0 1 9.8 4 8.3 8.3 0 1 0 20 14.2z"/></svg></button>';
      var button = this.firstChild;
      button.addEventListener('click', function () { press(button); });
      label();
    }
  });

  apply();
  document.addEventListener('DOMContentLoaded', label);
  device.addEventListener('change', apply);
  // Another tab changed the theme, or the back button brought this page out of the browser's memory.
  addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) { chosen = saved(); apply(); } });
  addEventListener('pageshow', function (e) { if (e.persisted) { chosen = saved(); apply(); } });
})();
