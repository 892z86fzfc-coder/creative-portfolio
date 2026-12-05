const dialog = document.querySelector('#case');
const caseContent = document.querySelector('#case-content');
const worksList = document.querySelector('#works');
let language = 'en';
let activeWork = null;
let activeView = '';
let returnFocus;
let scene = 0;
let stage = 0;

function diagram(labels, current = -1) {
  return `<ol class="diagram">${labels.map((label, index) => `
    <li class="${index === current ? 'current' : ''}"><i aria-hidden="true"></i><span>${label}</span></li>`).join('')}
  </ol>`;
}

function renderWorks() {
  worksList.innerHTML = works.map((work) => {
    const copy = work[language];
    const image = work.cover
      ? `<img src="assets/${work.cover}" width="1600" height="900" loading="lazy" alt="${work.frames.find(([filename]) => filename === work.cover)[language === 'zh' ? 2 : 1]}">`
      : `<div class="system-art" aria-hidden="true">${diagram(words[language].fixture)}</div>`;
    return `<article class="work" id="${work.id}">
      <div class="work-image">${image}</div>
      <div class="work-copy"><p class="eyebrow">${copy.type}</p>
      <h3>${copy.title}</h3>${copy.subtitle ? `<p class="subtitle">${copy.subtitle}</p>` : ''}
      <p class="summary">${copy.summary}</p>
      <button class="work-button" type="button" data-open="${work.id}">${copy.action}<i aria-hidden="true"></i></button></div>
    </article>`;
  }).join('');
}

function setLanguage(next, remember = true) {
  language = next;
  const copy = words[language];
  document.documentElement.lang = language === 'zh' ? 'zh-Hans' : 'en';
  document.title = copy.title;
  for (const element of document.querySelectorAll('[data-copy]')) element.textContent = copy[element.dataset.copy];
  for (const element of document.querySelectorAll('[data-label]')) element.setAttribute('aria-label', copy[element.dataset.label]);
  for (const element of document.querySelectorAll('[data-alt]')) element.alt = copy[element.dataset.alt];
  for (const button of document.querySelectorAll('[data-lang]')) button.setAttribute('aria-pressed', button.dataset.lang === language);
  if (remember) {
    try { localStorage.setItem('ivan-language', language); } catch { /* Language still works in this view. */ }
  }
  renderWorks();
}

function renderCase() {
  const work = activeWork;
  dialog.dataset.work = work.id;
  const copy = work[language];
  const ui = words[language];
  const views = ['overview'];
  if (work.frames) views.push('images');
  if (work.video) views.push('film');
  if (!work.frames) views.push('lab');
  const tabs = views.map((key) => {
    const label = key === 'film' ? copy.filmLabel || ui.film : ui[key];
    return `<button type="button" data-view="${key}" aria-pressed="${activeView === key}">${label}</button>`;
  }).join('');
  caseContent.innerHTML = `
    <header class="case-head">
      <div><p class="eyebrow">${copy.type}</p><h2 id="case-title">${copy.title}</h2>${copy.subtitle ? `<p class="case-subtitle">${copy.subtitle}</p>` : ''}</div>
      <button class="close" data-close type="button" autofocus>${ui.close}</button>
    </header>
    <div class="case-nav" role="group" aria-label="${copy.title}">${tabs}</div>
    <div class="case-body" id="case-body"></div>`;
  renderView();
}

function renderView() {
  const work = activeWork;
  const copy = work[language];
  const ui = words[language];
  const body = document.querySelector('#case-body');
  for (const button of caseContent.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', button.dataset.view === activeView);
  switch (activeView) {
    case 'overview': {
      const sections = ['workDetails', 'tags', 'tech', 'process', 'evidence', 'next'].filter((key) => copy[key]);
      body.innerHTML = `<p class="case-story">${copy.story}</p><dl>${sections.map((key) => `<div><dt>${ui[key]}</dt><dd>${copy[key]}</dd></div>`).join('')}</dl>`;
      break;
    }
    case 'images': {
      const index = language === 'zh' ? 2 : 1;
      const frame = work.frames[scene];
      body.innerHTML = `<figure class="scene"><img src="assets/${frame[0]}" alt="${frame[index]}" width="1600" height="900"><figcaption aria-live="polite">${frame[index]}</figcaption></figure>
      <div class="scene-picker" role="group" aria-label="${ui.choose}">${work.frames.map((item, id) => `<button type="button" data-scene="${id}" aria-pressed="${scene === id}"><img src="assets/${item[0]}" alt="" width="160" height="90"><span>${item[index]}</span></button>`).join('')}</div>`;
      break;
    }
    case 'film':
      body.innerHTML = `<video aria-label="${copy.filmLabel || ui.mediaLabel}" class="film" controls playsinline preload="metadata" poster="assets/${work.cover}" src="assets/${work.video}"></video>`;
      break;
    case 'lab': {
      const actions = ['approve', 'dispatch', 'reviewResult', 'reset'];
      body.innerHTML = `<div class="lab"><p class="eyebrow">${ui.task}</p><h3>${ui.flowTitle}</h3><p>${ui.simulation}</p>${diagram(ui.steps, stage)}<p class="lab-state" role="status">${ui.states[stage]}</p><button type="button" class="action primary" data-advance>${ui[actions[stage]]}</button></div>`;
      break;
    }
  }
}

worksList.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-open]');
  if (!trigger) return;
  activeWork = works.find((work) => work.id === trigger.dataset.open);
  activeView = activeWork.initialView || (activeWork.id === 'ink' ? 'film' : activeWork.frames ? 'images' : 'lab');
  scene = 0;
  stage = 0;
  returnFocus = trigger;
  renderCase();
  dialog.showModal();
  dialog.scrollTop = 0;
});

caseContent.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.matches('[data-close]')) {
    dialog.close();
  } else if (button.dataset.view && activeView !== button.dataset.view) {
    activeView = button.dataset.view;
    renderView();
  } else if (button.dataset.scene !== undefined) {
    scene = Number(button.dataset.scene);
    renderView();
    caseContent.querySelector(`[data-scene="${scene}"]`).focus({ preventScroll: true });
  } else if (button.matches('[data-advance]')) {
    stage = (stage + 1) % 4;
    renderView();
    caseContent.querySelector('[data-advance]').focus({ preventScroll: true });
  }
});

dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  caseContent.replaceChildren();
  activeWork = null;
  returnFocus?.focus({ preventScroll: true });
});

for (const button of document.querySelectorAll('[data-lang]')) button.addEventListener('click', () => setLanguage(button.dataset.lang));
const requestedLanguage = new URLSearchParams(location.search).get('lang');
let savedLanguage;
try { savedLanguage = localStorage.getItem('ivan-language'); } catch { /* Use the default. */ }
setLanguage([ 'en', 'zh' ].includes(requestedLanguage) ? requestedLanguage : savedLanguage === 'zh' ? 'zh' : 'en', false);
