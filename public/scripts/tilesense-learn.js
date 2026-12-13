// The HTML has working links, unit lists and answer disclosures without this module.
const mobile = matchMedia('(max-width: 699px)');
const all = (root, selector) => [...root.querySelectorAll(selector)];

function setupQuiz(quiz) {
  const choices = all(quiz, '[data-choice]');
  const feedback = quiz.querySelector('[role=status]');
  const explanation = quiz.querySelector('details');
  const retry = quiz.querySelector('[data-retry]');
  function select(choice) {
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    const result = choice?.dataset.choice;
    feedback.textContent = result ? feedback.dataset[result] : '';
    feedback.classList.toggle('is-error', result === 'wrong');
    explanation.open = result === 'right';
    retry.hidden = !result;
  }
  for (const button of choices) button.onclick = () => select(button);
  retry.onclick = () => {
    select(null);
    choices[0].focus({preventScroll:true});
  };
  quiz.querySelector('[data-answers]').hidden = false;
}

// A step works on the original hand, whole groups, a rack of draws or a number line.
// Keep selections within this one board, even when several lessons are expanded.
function setupSteps(board) {
  const steps = JSON.parse(board.dataset.steps);
  const task = board.querySelector('.ts-task');
  const [label, progress] = task.querySelectorAll('.ts-task-meta span');
  const prompt = task.querySelector('strong');
  const play = board.querySelector('.ts-play');
  const feedback = play.querySelector('[role=status]');
  const next = play.querySelector('[data-advance]');
  const reset = play.querySelector('[data-reset]');
  const hand = board.querySelector('.ts-hand');
  const original = hand.cloneNode(true);
  const caption = hand.nextElementSibling;
  const pools = all(play,'[data-pool]');

  function start(index, focus = true) {
    const step = steps[index];
    const picked = new Set();
    const required = step.answer.length;
    const showCount = () => {
      progress.textContent = (index+1)+' / '+steps.length;
      if (required > 1) progress.textContent += '   ·   ✓ '+picked.size+' / '+required;
    };
    label.textContent = step.label;
    prompt.textContent = step.prompt;
    feedback.firstElementChild.textContent = '';
    feedback.lastElementChild.textContent = '';
    next.hidden = true;
    next.onclick = () => start(index+1);
    const frame = board.querySelector('template[data-stage="'+index+'"]')?.content.firstElementChild ?? original;
    const groups = frame.dataset.hand.split(' ');
    hand.dataset.hand = frame.dataset.hand;
    caption.textContent = frame.getAttribute('aria-label');
    hand.setAttribute('aria-label',caption.textContent);
    hand.replaceChildren(...frame.cloneNode(true).children);
    hand.setAttribute('role',step.options ? 'img' : 'group');
    for (const pool of pools) pool.hidden = Number(pool.dataset.pool)!==index;

    let buttons;
    if (step.options) {
      buttons = all(play,'.ts-pool:not([hidden]) [data-option]');
    } else {
      const grouped = step.type === 'group';
      buttons = all(hand,grouped ? '.ts-group' : '.ts-tile').map((item,i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = grouped ? 'ts-cut ts-block' : 'ts-cut';
        button.dataset.option = grouped ? groups[i] : item.dataset.code;
        if (grouped) button.setAttribute('aria-label',all(item,'img').map(img=>img.alt).join(' · '));
        item.replaceWith(button);
        button.append(item);
        return button;
      });
    }

    function choose(button) {
      const code = button.dataset.option;
      if (picked.size === required || picked.has(code)) return;
      const hit = step.answer.includes(code);
      if (hit) picked.add(code);
      const done = picked.size === required;
      for (const item of buttons) {
        item.classList.toggle('is-miss', !hit && item === button);
        if (item === button && hit) item.setAttribute('aria-pressed','true');
        if (done) item.setAttribute('aria-disabled','true');
      }
      const name = button.getAttribute('aria-label') || button.querySelector('img')?.alt || code;
      feedback.firstElementChild.textContent = (hit ? '✓ ' : '↻ ') + (done ? play.dataset.hit : name);
      feedback.lastElementChild.textContent = done ? step.reason : hit ? play.dataset.keep : step.miss;
      showCount();
      next.hidden = !done || index===steps.length-1;
    }

    for (const button of buttons) {
      button.removeAttribute('aria-disabled');
      button.setAttribute('aria-pressed','false');
      button.classList.remove('is-miss');
      button.onclick = () => choose(button);
    }
    showCount();
    if (focus) {
      prompt.focus({preventScroll:true});
      if (prompt.getBoundingClientRect().top < 0) board.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  reset.onclick = () => {
    start(0);
    const counter = board.querySelector('.ts-counter');
    if (counter) setupCounter(counter);
  };
  task.hidden = play.hidden = false;
  start(0,false);
}

function setupBoard(board) {
  const table = JSON.parse(board.dataset.discards);
  const hand = board.querySelector('.ts-hand');
  const panel = board.querySelector('.ts-decision');
  const reset = panel.querySelector('[data-reset]');
  const [stats, draws, reason] = panel.querySelector('[role=status]').children;
  hand.setAttribute('role','group');
  const tiles = all(hand, '.ts-tile').map(tile => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ts-cut';
    button.setAttribute('aria-pressed','false');
    tile.replaceWith(button);
    button.append(tile);
    const code = tile.dataset.code;
    button.onclick = () => select(button, table[code]);
    return button;
  });
  function select(tile, row) {
    for (const button of tiles) button.setAttribute('aria-pressed', String(button === tile));
    stats.textContent = row?.stats ?? '';
    draws.textContent = row?.draws ?? '';
    reason.textContent = row?.reason ?? '';
    reset.hidden = !row;
    panel.querySelector('.ts-instruction').hidden = !!row;
  }
  reset.onclick = () => {
    const last = hand.querySelector('[aria-pressed=true]');
    select(null, null);
    last?.focus({preventScroll:true});
  };
  panel.hidden = false;
}

function setupCounter(panel) {
  const counters = all(panel, '.ts-stepper');
  function update() {
    const left = counters.map(step => {
      const count = Number(step.querySelector('b').textContent);
      for (const button of all(step, 'button')) {
        const next = count + Number(button.dataset.step);
        button.disabled = next < 0 || next > 4;
      }
      return 4-count;
    });
    panel.querySelector('[role=status] b').textContent = left[0]+' + '+left[1]+' = '+(left[0]+left[1]);
  }
  for (const step of counters) {
    const count = step.querySelector('b');
    count.dataset.initial ??= count.textContent;
    count.textContent = count.dataset.initial;
    for (const button of all(step, 'button')) {
      button.onclick = () => {
        count.textContent = String(Number(count.textContent) + Number(button.dataset.step));
        update();
      };
    }
  }
  update();
  panel.hidden = false;
}

function setupPractice(root) {
  all(root,'.ts-quiz').forEach(setupQuiz);
  all(root,'[data-discards]').forEach(setupBoard);
  all(root,'[data-steps]').forEach(setupSteps);
  all(root,'.ts-counter').forEach(setupCounter);
}

// Only read the site's own static HTML. The permanent lesson page is also the fallback.
async function readPage(href, signal) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin) throw new Error('Unexpected course origin');
  const response = await fetch(url, {signal, redirect:'error'});
  if (!response.ok) throw new Error('Course unavailable');
  const page = new DOMParser().parseFromString(await response.text(),'text/html');
  if (page.documentElement.lang !== document.documentElement.lang || !page.querySelector('[data-course]')) {
    throw new Error('Unexpected course page');
  }
  return page;
}

// Catalogue, product page and standalone lessons all use the same nested menu.
const book = () => document.querySelector('.ts-book');
const activeLink = root => root.querySelector('.ts-lesson-link[aria-current]');
const lessonLinks = root => all(root,'.ts-lesson-link');
const articles = new Map();
let request;
let activePath = location.pathname;

function revealSelection(root) {
  const link = activeLink(root);
  const panel = link.closest('.ts-drawer') || link.closest('.ts-toc');
  const bounds = panel.getBoundingClientRect();
  const rect = link.getBoundingClientRect();
  if (rect.bottom > bounds.bottom || rect.top < bounds.top) {
    panel.scrollTop += rect.top - bounds.top - panel.clientHeight / 2;
  }
}

function closeMenu(root) {
  const drawer = root.querySelector('.ts-drawer');
  if (drawer.open) drawer.close();
}

// Keep a single unit open unless the reader explicitly expands the whole outline.
function expandUnits(units, expand) {
  for (const unit of units) {
    if (expand) unit.removeAttribute('name');
    else unit.setAttribute('name','ts-units');
    unit.open = expand;
  }
}

function setupDirectory(root) {
  const shelf = root.querySelector('.ts-shelf');
  const drawer = root.querySelector('.ts-drawer');
  const menu = root.querySelector('.ts-directory');
  const open = shelf.querySelector('summary');
  const close = menu.querySelector('[data-close-menu]');
  const units = all(menu,'.ts-unit');
  const toggle = menu.querySelector('[data-expand]');
  function label() {
    toggle.textContent = units.every(unit=>unit.open) ? toggle.dataset.close : toggle.dataset.open;
  }
  toggle.onclick = () => {
    expandUnits(units, !units.every(unit=>unit.open));
    label();
  };
  toggle.hidden = false;
  for (const unit of units) unit.ontoggle = label;
  label();
  shelf.open = !mobile.matches;
  shelf.dataset.ready = '';
  if (typeof drawer.showModal === 'function') {
    open.setAttribute('aria-haspopup','dialog');
    open.onclick = event => {
      if (!mobile.matches) return;
      event.preventDefault();
      drawer.append(menu);
      close.hidden = false;
      activeLink(menu).closest('.ts-unit').open = true;
      drawer.showModal();
      revealSelection(menu);
    };
    close.onclick = () => drawer.close();
    drawer.onclick = event => {
      if (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right) drawer.close();
    };
    drawer.onclose = () => {
      close.hidden = true;
      shelf.append(menu);
      if (!mobile.matches) revealSelection(root);
    };
  }
  if (!mobile.matches) revealSelection(root);
}

function markLesson(root, selected) {
  for (const link of lessonLinks(root)) link.removeAttribute('aria-current');
  selected.setAttribute('aria-current','page');
  const unit = selected.closest('.ts-unit');
  unit.open = true;
  root.dataset.lesson = selected.dataset.topic;
  root.querySelector('[data-unit-name]').textContent = unit.querySelector('strong').textContent;
  root.querySelector('[data-position]').textContent = selected.querySelector('span').textContent+' / '+lessonLinks(root).length;
  if (!mobile.matches) revealSelection(root);
}

function focusLesson(root, fromStart = false) {
  const title = root.querySelector('.ts-lesson-title');
  title.focus({preventScroll:true});
  if (fromStart || root.getBoundingClientRect().top < 0) {
    root.scrollIntoView({block:'start',behavior:'instant'});
  }
}

// Keep the product and course URLs intact when selecting lessons. A language change
// still targets the exact lesson, and returning to a lesson restores its exercise.
async function readInline(root, selected, signal) {
  const href = selected.href;
  let article = articles.get(href);
  if (!article) {
    const page = await readPage(href,signal);
    if (signal.aborted) return;
    const fresh = page.querySelector('.ts-reader');
    if (fresh.dataset.lesson !== selected.dataset.topic) throw new Error('Wrong lesson');
    article = fresh.querySelector('article');
    const heading = document.createElement('h2');
    heading.className = 'ts-lesson-title';
    heading.tabIndex = -1;
    heading.textContent = article.querySelector('h1').textContent;
    article.querySelector('h1').replaceWith(heading);
    setupPractice(article);
    articles.set(href,article);
  }
  const old = root.querySelector('article');
  if (article!==old) old.replaceWith(article);
  markLesson(root,selected);
  const path = selected.pathname.split('/apps/tilesense/')[1];
  for (const link of all(document,'.language-links a')) {
    link.href = link.href.split('/apps/tilesense/')[0] + '/apps/tilesense/' + path;
  }
}

function setupBook(root) {
  setupDirectory(root);
  if (root.dataset.mode!=='lesson') {
    articles.clear();
    articles.set(activeLink(root).href,root.querySelector('article'));
  }
}

// A different rule set or a standalone article has its own canonical URL and title.
async function switchPage(link, signal) {
  const page = await readPage(link.href,signal);
  if (signal.aborted) return;
  const root = book();
  const fresh = page.querySelector('.ts-book');
  if (root.dataset.mode==='home') {
    fresh.dataset.mode='home';
    root.replaceWith(fresh);
    document.querySelector('.ts-games').replaceWith(page.querySelector('.ts-games'));
    for (const lang of all(document,'.language-links a')) {
      lang.href = lang.href.split('/apps/tilesense/')[0] + '/apps/tilesense/';
    }
  } else {
    const sameGame = !link.dataset.game;
    const old = document.querySelector('[data-course]');
    const next = page.querySelector('[data-course]');
    if (sameGame && root.querySelector('.ts-unit:not([name])')) {
      const units = all(fresh,'.ts-unit');
      expandUnits(units,true);
      for (const unit of units) unit.open = root.querySelector('#'+unit.id).open || !!activeLink(unit);
    }
    const offset = root.querySelector('.ts-toc').scrollTop;
    old.replaceWith(next);
    if (sameGame) fresh.querySelector('.ts-shelf').open = !mobile.matches;
    if (sameGame) fresh.querySelector('.ts-toc').scrollTop = offset;
    document.title = page.title;
    const meta = 'link[rel=canonical],link[rel=alternate],meta[name=description],meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"]';
    all(document.head,meta).forEach(el=>el.remove());
    document.head.append(...all(page.head,meta));
    const languages = all(page,'.language-links');
    all(document,'.language-links').forEach((nav,i)=>nav.replaceWith(languages[i]));
    history.pushState(null,'',link.href);
    activePath = location.pathname;
  }
  setupPractice(fresh);
  setupBook(fresh);
}

async function choose(link) {
  const game = link.dataset.game;
  if (game && link.hasAttribute('aria-current')) return;
  request?.abort();
  request = new AbortController();
  const {signal} = request;
  const root = book();
  closeMenu(root);
  if (mobile.matches) root.querySelector('.ts-shelf').open = false;
  const start = link.hasAttribute('data-start');
  const selected = start
    ? root.querySelector(link.classList.contains('ts-primary') ? '#basics .ts-lesson-link' : '[data-topic$=".partials"]')
    : lessonLinks(root).find(item=>item.href===link.href);
  root.setAttribute('aria-busy','true');
  try {
    if (selected && root.dataset.mode!=='lesson') await readInline(root,selected,signal);
    else if (selected!==activeLink(root)) await switchPage(link,signal);
    if (signal.aborted) return;
    if (game) document.querySelector('.ts-games [aria-current]').focus({preventScroll:true});
    else focusLesson(book(),start);
  } catch {
    if (!signal.aborted) location.assign(link.href);
  } finally {
    if (!signal.aborted) root.removeAttribute('aria-busy');
  }
}

function followUnitHash() {
  const root = book();
  const target = all(root,'.ts-unit').find(unit=>'#'+unit.id===location.hash);
  if (!target || root.dataset.mode==='lesson') return;
  target.open = true;
  choose(target.querySelector('.ts-lesson-link'));
}

setupPractice(document);
setupBook(book());
followUnitHash();
window.addEventListener('hashchange',followUnitHash);
mobile.addEventListener('change', () => {
  const root = book();
  closeMenu(root);
  root.querySelector('.ts-shelf').open = !mobile.matches;
  if (!mobile.matches) revealSelection(root);
});
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a');
  if (!link) return;
  if (link.hasAttribute('data-end')) {
    event.preventDefault();
    const root = book();
    if (mobile.matches) root.querySelector('.ts-shelf>summary').click();
    else {
      const selected = activeLink(root);
      selected.closest('.ts-unit').open = true;
      selected.focus();
    }
  } else if (link.matches('[data-game], [data-start], .ts-lesson-link, .ts-reader .ts-links a, .ts-reader .ts-pager a')) {
    event.preventDefault();
    choose(link);
  }
});
window.addEventListener('popstate', () => {
  if (location.pathname !== activePath) location.reload();
});
