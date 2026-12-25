// On a big or very sharp wall screen everything comes out tiny, so wall.html draws the hub at about 1600 by 900 and enlarges it to fill the glass.
{
  const size = () => Math.min(innerWidth, innerHeight) / 900, f = document.querySelector('#wall');
  if (f) {
    const fit = () => { const z = Math.max(size(), 1); f.style.cssText = `zoom:${z};width:${innerWidth / z}px;height:${innerHeight / z}px`; };
    fit(); addEventListener('resize', fit);
    f.src = './?kiosk=1'; f.focus();
  } else if (top === self && /[?&]kiosk/.test(location.search) && size() > 1.1) location.replace('wall.html');
}
