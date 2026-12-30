(() => {
  const section = document.getElementById('vjam');
  const scenes = section.querySelectorAll('.vj-scene');
  const choices = section.querySelectorAll('.vj-choice');
  const modes = section.querySelectorAll('.vj-mode button');
  const open = section.querySelector('.vj-open');
  let selected = 0, mode = 0;
  function show() {
    scenes.forEach((scene, i) => {
      scene.hidden = i !== selected;
      choices[i].setAttribute('aria-pressed', i === selected);
      [...scene.children].forEach((link, j) => { link.hidden = j !== mode; });
    });
    modes.forEach((button, i) => button.setAttribute('aria-pressed', i === mode));
    open.href = scenes[selected].children[mode].href;
  }
  choices.forEach((button, i) => button.addEventListener('click', () => {
    selected = i;
    show();
  }));
  modes.forEach((button, i) => button.addEventListener('click', () => {
    mode = i;
    show();
  }));

  // The original alpha fixes the lettering and all seven apertures in place.
  const logo = section.querySelector('.vj-mark');
  const original = logo.querySelector('img');
  const canvas = logo.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Bounds in the original 3000 x 2247 artwork. Only sample the print inside each strip.
  const strips = [
    [671, 328, 1594, 174], [980, 547, 940, 116], [1210, 707, 556, 80],
    [1388, 808, 248, 62], [1246, 1413, 473, 80], [985, 1537, 1007, 139],
    [640, 1750, 1720, 175]
  ];
  let frame = 0;
  function paint() {
    const phase = frame * Math.PI / 36;
    ctx.setTransform(canvas.width / 3000, 0, 0, canvas.height / 2247, 0, 0);
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(original, 0, 0, 3000, 2247);
    ctx.globalCompositeOperation = 'source-atop';
    strips.forEach(([x, y, w, h], i) => {
      const t = phase * (i === 5 ? 3 : 2) - i * .92;
      const beat = (.5 - .5 * Math.cos(t)) ** 2;
      const swell = 1.09 + beat * (i === 5 ? .59 : .32);
      const swing = Math.sin(t) * (i % 2 ? -1 : 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.translate(x + w * (.5 + swing * .063), y + h * .5);
      ctx.rotate(swing * h / w * .34);
      ctx.scale(swell, swell + .22);
      ctx.drawImage(original, -x - w / 2, -y - h / 2, 3000, 2247);
      ctx.restore();
    });
    frame = (frame + 1) % 72;
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer, visible = false;
  const pause = logo.querySelector('button');
  function sync() {
    clearInterval(timer);
    canvas.hidden = reduced.matches;
    pause.hidden = reduced.matches;
    if (reduced.matches || document.hidden || !visible || pause.getAttribute('aria-pressed') === 'true') return;
    paint();
    timer = setInterval(paint, 1000 / 12);
  }
  pause.addEventListener('click', () => {
    pause.setAttribute('aria-pressed', pause.getAttribute('aria-pressed') !== 'true');
    sync();
  });
  function init() {
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(logo);
  }
  if (original.complete && original.naturalWidth) init();
  else original.addEventListener('load', init, {once: true});
})();
