// Russian is the HTML fallback. Each page supplies its own local translations.
const languageButtons = [...document.querySelectorAll('[data-lang]')];
const languages = languageButtons.map(button => button.dataset.lang);
const menuToggle = document.querySelector('.mobile-menu-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
const menuBackdrop = document.querySelector('.mobile-menu-backdrop');
const languageKey = 'tune-tots-language';
const pageLinks = document.querySelectorAll('a[href^="../"], a[href^="made-by/"]');

const languagePicker = document.querySelector('.languages');
const languageToggle = languagePicker.querySelector('.language-toggle');
const languageOptions = document.getElementById('language-options');

function showLanguages(open) {
  if (open && document.body.classList.contains('menu-open')) setMenu(false);
  languageToggle.setAttribute('aria-expanded', String(open));
  languageOptions.hidden = !open;
}

languagePicker.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') showLanguages(true);
});
languagePicker.addEventListener('pointerleave', event => {
  if (event.pointerType === 'mouse' && !languageOptions.contains(document.activeElement)) showLanguages(false);
});
languageToggle.addEventListener('click', event => {
  // A mouse click often follows the hover that opened the list.
  showLanguages(event.pointerType === 'mouse' || languageOptions.hidden);
});
languagePicker.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    showLanguages(false);
    languageToggle.focus({preventScroll:true});
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    showLanguages(true);
    const index = languageButtons.indexOf(document.activeElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = index < 0 ? (step === 1 ? 0 : -1) : (index + step) % languages.length;
    languageButtons.at(next).focus();
  }
});
languagePicker.addEventListener('focusout', event => {
  if (!languagePicker.contains(event.relatedTarget)) showLanguages(false);
});
document.addEventListener('pointerdown', event => {
  if (!languagePicker.contains(event.target)) showLanguages(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') showLanguages(false);
});

function setMenu(open) {
  if (open) showLanguages(false);
  const lang = document.documentElement.lang;
  const close = { ru: 'Закрыть меню', en: 'Close menu', hy: 'Փակել ընտրացանկը' };
  document.body.classList.toggle('menu-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? close[lang] : menuToggle.dataset.open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
  mobileMenu.inert = !open;
}

function toggleMenu() {
  setMenu(!document.body.classList.contains('menu-open'));
}
menuToggle.addEventListener('click', toggleMenu);
menuBackdrop.addEventListener('click', () => setMenu(false));
mobileMenu.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('menu-open')) {
    setMenu(false);
    menuToggle.focus();
  }
});
matchMedia('(min-width: 1200px)').addEventListener('change', () => setMenu(false));

// Keep the original text, emphasis and line breaks for a round trip back to RU.
const fields = [];
for (const attr of ['key', 'alt', 'aria-label', 'content']) {
  for (const el of document.querySelectorAll('[data-' + attr + ']')) {
    const key = el.getAttribute('data-' + attr);
    const ru = attr === 'key' ? el.innerHTML : el.getAttribute(attr);
    fields.push({ el, attr, key, ru });
  }
}

function readLanguage() {
  const query = new URL(location.href).searchParams.get('lang');
  if (languages.includes(query)) return query;
  try { return localStorage.getItem(languageKey); } catch { return 'ru'; }
}

function applyLanguage(requested) {
  const lang = languages.includes(requested) && typeof translations !== 'undefined' ? requested : 'ru';
  if (lang !== document.documentElement.lang) {
    document.documentElement.lang = lang;
    for (const {el, attr, key, ru} of fields) {
      const text = translations[key]?.[lang] ?? ru;
      if (attr === 'key') el.innerHTML = text;
      else el.setAttribute(attr, text);
    }
  }
  languageToggle.textContent = {ru:'RU', en:'EN', hy:'ՀԱՅ'}[lang];
  languageToggle.setAttribute('aria-label', languagePicker.getAttribute('aria-label') + ' · ' + languageToggle.textContent);
  menuToggle.dataset.open = menuToggle.getAttribute('aria-label');
  setMenu(false);
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  }
  // Carry the choice across pages even when browser storage is disabled.
  for (const link of pageLinks) {
    const url = new URL(link.href);
    if (url.pathname === location.pathname || !url.pathname.endsWith('/')) continue;
    url.searchParams.set('lang', lang);
    link.href = url.href;
  }
}

for (const button of languageButtons) {
  button.addEventListener('click', () => {
    const lang = button.dataset.lang;
    languageToggle.focus({preventScroll:true});
    showLanguages(false);
    setMenu(false);
    try { localStorage.setItem(languageKey, lang); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState(null, '', url);
    const sections = [...document.querySelectorAll('main > section')];
    const section = sections.find(el => el.getBoundingClientRect().bottom > 85);
    // Keep the visible card or paragraph in place when a translation wraps differently.
    let anchor = section;
    if (section && section.getBoundingClientRect().top < -50) {
      const blocks = section.querySelectorAll('article, figure, li, h2, [data-key]');
      anchor = [...blocks].find(block => {
        const rect = block.getBoundingClientRect();
        return rect.bottom > 95 && rect.top < 220 && rect.left < innerWidth && rect.right > 0;
      }) || section;
    }
    const top = anchor?.getBoundingClientRect().top;
    applyLanguage(lang);
    if (anchor) {
      const offset = anchor.getBoundingClientRect().top - top;
      window.scrollBy({top:offset,behavior:'instant'});
    }
  });
}
applyLanguage(readLanguage());

const cards = document.querySelectorAll('.reveal');
if (cards.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('is-pending');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '320px 0px' });
  for (const card of cards) {
    if (card.getBoundingClientRect().top < innerHeight + 320) continue;
    card.classList.add('is-pending');
    observer.observe(card);
  }
}

window.addEventListener('load', () => requestAnimationFrame(() => document.documentElement.classList.add('ready')));

// The two pages share a section rail. Keep native link and touch behavior.
function createSectionRail() {
  const stops = document.getElementById('workshops') ? [
    ['top', 'В начало', 'Top', 'Սկիզբ'],
    ['about', 'Музыка для всех', 'Music for everyone', 'Երաժշտություն բոլորի համար'],
    ['nikola', 'Никола Чен', 'Nikola Chen', 'Նիկոլա Չեն'],
    ['program', 'Внутри лаборатории', 'Inside the lab', 'Լաբորատորիայում'],
    ['playtronica', 'Playtronica'],
    ['made-at-lab', 'Наши приложения', 'Our apps', 'Մեր հավելվածները'],
    ['community', 'Наша команда', 'Our community', 'Մեր խումբը'],
    ['workshops', '8 занятий', '8 sessions', '8 դաս'],
    ['course', 'Стоимость курса', 'Course fees', 'Դասընթացի արժեքը'],
    ['performance', 'На сцене', 'On stage', 'Բեմում'],
    ['contact', 'Контакты', 'Contact', 'Կապ']
  ] : [
    ['top', 'В начало', 'Top', 'Սկիզբ'],
    ['products', 'Все продукты', 'All products', 'Բոլոր հավելվածները'],
    ['field', 'FIELD'],
    ['inside-field', 'Внутри FIELD', 'Inside FIELD', 'FIELD-ի ներսում'],
    ['field-toolkit', 'Инструменты FIELD', 'FIELD toolkit', 'FIELD-ի գործիքները'],
    ['chenpler', 'CHENPLER'],
    ['metronome', 'Metronome+'],
    ['vocablik', 'VocAblik'],
    ['echo-bungalow', 'Echo Bungalow'],
    ['gunk-punk', 'Gunk Punk'],
    ['vjam', 'VJam'],
    ['coil-it', 'COIL IT']
  ];
  const rail = document.createElement('nav');
  rail.className = 'section-rail';
  const targets = stops.map(([id]) => document.getElementById(id));
  const links = stops.map(([id]) => {
    const link = document.createElement('a');
    link.href = '#' + id;
    link.draggable = false;
    link.append(document.createElement('span'));
    rail.append(link);
    return link;
  });
  document.querySelector('main').before(rail);
  function labelRail(){
    const lang = document.documentElement.lang;
    rail.setAttribute('aria-label', {ru:'Разделы страницы',en:'Page sections',hy:'Էջի բաժինները'}[lang]);
    const column = {ru:1,en:2,hy:3}[lang];
    stops.forEach((stop, index) => {
      links[index].firstChild.textContent = stop[column] || stop[1];
    });
  }
  labelRail();
  new MutationObserver(labelRail).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});

  // Cache section positions after layout changes. Scrolling never measures the DOM.
  let tops = [], active = -1, pending = false;
  function followScroll() {
    pending = false;
    const readingLine = window.scrollY + 76 + (window.innerHeight - 76) * .22;
    let next = 0;
    while (next + 1 < tops.length && tops[next + 1] <= readingLine) next++;
    if (next === active) return;
    links[active]?.removeAttribute('aria-current');
    links[next].setAttribute('aria-current','location');
    active = next;
  }
  function measure() {
    tops = targets.map(target => target.getBoundingClientRect().top + window.scrollY);
    followScroll();
  }
  const resize = new ResizeObserver(measure);
  document.querySelectorAll('main > section').forEach(section => resize.observe(section));
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', () => {
    if (!pending) requestAnimationFrame(followScroll);
    pending = true;
  }, {passive:true});
  measure();

  // Mouse users can scrub through the labels and release over a destination.
  let preview, drag;
  function point(event) {
    const box = rail.getBoundingClientRect();
    const index = Math.floor((event.clientY - box.top) * links.length / box.height);
    return links[Math.max(0,Math.min(links.length - 1,index))];
  }
  function hint(link) {
    if (preview === link) return;
    preview?.classList.remove('preview');
    preview = link;
    preview?.classList.add('preview');
  }
  rail.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') hint(point(event));
  }, {passive:true});
  rail.addEventListener('pointerleave', () => hint(null));
  rail.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
    drag = point(event);
    drag.setPointerCapture(event.pointerId);
  });
  rail.addEventListener('click', event => {
    if (drag && event.detail) {
      const link = point(event);
      if (link !== drag) {
        event.preventDefault();
        link.click();
      }
    }
    drag = null;
    hint(null);
  });
  rail.addEventListener('pointercancel', () => {drag = null; hint(null);});
}
createSectionRail();
