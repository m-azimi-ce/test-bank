const $ = (id) => document.getElementById(id);
const fa = new Intl.NumberFormat('fa-IR', {useGrouping: false});
const number = (value) => fa.format(value);
const fromDigits = (value) => Number(value.trim().replace(/[۰-۹]/g, (digit) => digit.charCodeAt(0) - 1776).replace(/[٠-٩]/g, (digit) => digit.charCodeAt(0) - 1632));
const presets = [5, 10, 20, 30];
const countInput = $('count');
const topics = $('topic');
let catalog = [];
let session = [];
let current = 0;
let screen = 'setup';

function activeTopic() {
  return catalog.find((topic) => topic.id === topics.value);
}

function selectedUnits() {
  const chosen = new Set([...$('units').querySelectorAll('input:checked')].map((input) => input.value));
  return activeTopic()?.units.filter((unit) => chosen.has(unit.id)) ?? [];
}

function showScreen(name) {
  for (const section of ['setup', 'practice', 'results']) $(section).hidden = section !== name;
  screen = name;
  window.scrollTo(0, 0);
}

function validCount() {
  const input = countInput.value.trim();
  return /^[0-9۰-۹٠-٩]+$/.test(input) ? fromDigits(input) : NaN;
}

function refreshSettings(adjustCount = false) {
  const chosen = selectedUnits();
  const available = chosen.reduce((total, unit) => total + unit.questions.length, 0);
  let requested = validCount();
  if (adjustCount && available && (!Number.isInteger(requested) || requested < 1 || requested > available)) {
    requested = Math.min(available, Math.max(1, Number.isInteger(requested) ? requested : 10));
    countInput.value = number(requested);
  }
  const valid = Number.isInteger(requested) && requested >= 1 && requested <= available;
  const topic = activeTopic();
  const all = Boolean(topic?.units.length && chosen.length === topic.units.length);
  $('toggle-units').textContent = all ? 'حذف انتخاب‌ها' : 'انتخاب همه';
  $('summary-units').textContent = number(chosen.length);
  $('summary-available').textContent = number(available);
  $('summary-count').textContent = valid ? number(requested) : '—';
  $('pool-limit').textContent = available ? 'حداکثر ' + number(available) + ' سؤال' : 'فصلی انتخاب نشده است';
  $('start').disabled = !valid;
  countInput.disabled = !available;
  countInput.setAttribute('aria-invalid', String(Boolean(available && !valid)));
  $('decrement').disabled = !available || requested <= 1;
  $('increment').disabled = !available || requested >= available;
  $('settings-error').textContent = available && !valid ? 'تعداد سؤال باید بین ۱ و ' + number(available) + ' باشد.' : '';
  for (const button of $('presets').querySelectorAll('button')) {
    const value = Number(button.dataset.count);
    button.disabled = value > available;
    button.setAttribute('aria-pressed', String(requested === value));
  }
  return valid ? {chosen, requested} : null;
}

function showUnits() {
  const topic = activeTopic();
  document.title = 'بانک تست | تمرین ' + topic.title;
  $('header-topic').textContent = topic.title;
  $('hero-topic').textContent = 'بانک سؤالات ' + topic.title;
  $('hero-title').textContent = 'تمرین ' + topic.title;
  $('overview-topic').textContent = topic.title;
  $('units').replaceChildren(...topic.units.map((unit, index) => {
    const label = document.createElement('label');
    label.className = 'unit';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.value = unit.id;
    const chapter = document.createElement('span');
    chapter.className = 'unit-number';
    chapter.textContent = 'فصل ' + number(index + 1);
    const title = document.createElement('span');
    title.className = 'unit-title';
    title.textContent = unit.title;
    label.append(checkbox, chapter, title);
    return label;
  }));
  refreshSettings(true);
}

function setCount(value) {
  countInput.value = number(value);
  refreshSettings();
}

function start(event) {
  event.preventDefault();
  const settings = refreshSettings();
  if (!settings) return;
  const topic = activeTopic();
  const pool = settings.chosen.flatMap((unit) => unit.questions.map((question) => ({
    question,
    unit,
    chapter: topic.units.indexOf(unit) + 1,
    selected: null,
    open: false,
  })));
  // A partial Fisher–Yates shuffle samples each question once without bias.
  for (let index = 0; index < settings.requested; index++) {
    const target = index + Math.floor(Math.random() * (pool.length - index));
    [pool[index], pool[target]] = [pool[target], pool[index]];
  }
  session = pool.slice(0, settings.requested);
  goTo(0);
}

function pdfImages(parts, record, {answer = false, hint = false} = {}) {
  const links = parts.map((part, index) => {
    const link = document.createElement('a');
    link.href = './' + part.asset;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', (answer ? 'بزرگ‌نمایی پاسخ تشریحی' : 'بزرگ‌نمایی سؤال') + '، بخش ' + number(index + 1));
    const image = document.createElement('img');
    image.src = link.href;
    image.alt = (answer ? 'پاسخ تشریحی سؤال ' : 'سؤال و گزینه‌های تست ') + number(record.question.number) + '، فصل ' + number(record.chapter) + (parts.length > 1 ? '، بخش ' + number(index + 1) : '');
    image.width = part.width;
    image.height = part.height;
    link.append(image);
    return link;
  });
  if (hint) {
    const hint = document.createElement('p');
    hint.className = 'pdf-mobile-note';
    hint.textContent = 'برای بزرگ‌نمایی، روی تصویر سؤال بزن.';
    links.push(hint);
  }
  return links;
}

function goTo(index) {
  if (!session[index]) return;
  current = index;
  showScreen('practice');
  renderQuestion();
  $('question-title').focus({preventScroll: true});
}

function renderQuestion() {
  const record = session[current];
  $('question-source').textContent = 'فصل ' + number(record.chapter) + ' · ' + record.unit.title;
  $('question-title').textContent = 'سؤال ' + number(current + 1) + ' از ' + number(session.length);
  $('open-source').href = './' + record.unit.pdf + '#page=' + record.question.question[0].page;
  $('question-content').replaceChildren(...pdfImages(record.question.question, record, {hint: true}));
  renderContext(record);
  $('answer-content').replaceChildren();
  $('choices').replaceChildren(...[1, 2, 3, 4].map((choice) => {
    const label = document.createElement('label');
    label.className = 'choice';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'response';
    input.value = choice;
    input.checked = choice === record.selected;
    const text = document.createElement('span');
    text.textContent = 'گزینهٔ ' + number(choice);
    label.append(input, text);
    return label;
  }));
  $('previous').disabled = current === 0;
  $('next').firstChild.nodeValue = current === session.length - 1 ? 'مشاهدهٔ نتیجه ' : 'بعدی ';
  renderAnswer();
  renderProgress();
}

function renderContext(record) {
  const details = $('question-context');
  const references = record.question.contextQuestions ?? [];
  const questions = references.map((number) => record.unit.questions.find((question) => question.number === number)).filter(Boolean);
  details.hidden = questions.length === 0;
  details.open = false;
  $('context-summary').textContent = questions.length > 1 ? 'صورت سؤال‌های مرجع' : 'صورت سؤال مرجع';
  $('context-content').replaceChildren(...questions.map((question) => {
    const content = document.createElement('div');
    content.className = 'pdf-content';
    content.append(...pdfImages(question.question, {...record, question}));
    return content;
  }));
}

function renderAnswer() {
  const {selected, question, open} = session[current];
  const correct = question.correct;
  $('reveal').setAttribute('aria-expanded', String(open));
  $('reveal').textContent = open ? 'پنهان کردن پاسخ تشریحی' : 'نمایش پاسخ تشریحی';
  $('answer').hidden = !open;
  for (const choice of $('choices').children) {
    const option = Number(choice.firstChild.value);
    choice.dataset.correct = String(open && correct.includes(option));
    choice.dataset.incorrect = String(open && correct.length > 0 && selected === option && !correct.includes(option));
  }
  if (!open) return;
  const optionHeading = correct.length > 1 ? 'گزینه‌های درست ' : 'گزینهٔ درست ';
  $('answer-label').textContent = correct.length ? optionHeading + correct.map(number).join(' و ') : 'پاسخ منبع · بدون گزینهٔ درست';
  $('answer-result').textContent = selected === null || !correct.length ? '' : correct.includes(selected) ? 'پاسخ درست' : 'پاسخ نادرست';
  if (!$('answer-content').childElementCount) {
    $('answer-content').replaceChildren(...pdfImages(question.answer, session[current], {answer: true}));
  }
}

function renderProgress() {
  const answered = session.filter((record) => record.selected !== null).length;
  $('progress-text').textContent = number(answered) + ' از ' + number(session.length) + ' سؤال پاسخ داده شده';
  $('progress-bar').max = session.length;
  $('progress-bar').value = answered;
  $('question-jump').replaceChildren(...session.map((record, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.index = index;
    button.dataset.answered = String(record.selected !== null);
    button.textContent = number(index + 1);
    button.setAttribute('aria-label', 'سؤال ' + number(index + 1) + (record.selected === null ? '' : '، پاسخ داده‌شده'));
    if (index === current) button.setAttribute('aria-current', 'step');
    return button;
  }));
}

function showResults() {
  const stats = {'درست': 0, 'نادرست': 0, 'بی‌پاسخ': 0, 'بدون گزینهٔ درست': 0};
  const rows = session.map(({selected, question, chapter}, index) => {
    const result = !question.correct.length ? 'بدون گزینهٔ درست' : selected === null ? 'بی‌پاسخ' : question.correct.includes(selected) ? 'درست' : 'نادرست';
    stats[result]++;
    const row = document.createElement('button');
    row.type = 'button';
    row.dataset.index = index;
    const label = document.createElement('span');
    label.textContent = 'سؤال ' + number(index + 1) + ' · فصل ' + number(chapter);
    const state = document.createElement('strong');
    state.textContent = result;
    row.append(label, state);
    return row;
  });
  $('result-stats').replaceChildren(...Object.entries(stats).map(([label, total]) => {
    const item = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = label;
    const value = document.createElement('dd');
    value.textContent = number(total);
    item.append(term, value);
    return item;
  }));
  $('results-description').textContent = 'برای مرور هر سؤال، آن را از فهرست انتخاب کن.';
  $('result-questions').replaceChildren(...rows);
  showScreen('results');
  $('results-title').focus({preventScroll: true});
}

function drawHero() {
  const canvas = $('hero-art');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const resolution = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * resolution;
  canvas.height = height * resolution;
  const ctx = canvas.getContext('2d');
  ctx.scale(resolution * width / 570, resolution * height / 225);
  const grid = ctx.createLinearGradient(0, 0, 565, 0);
  grid.addColorStop(0, '#648dda36');
  grid.addColorStop(.67, '#6a9df833');
  grid.addColorStop(1, '#648dda00');
  ctx.strokeStyle = grid;
  ctx.lineWidth = .7;
  ctx.beginPath();
  for (let x = 0; x < 565; x += 20) { ctx.moveTo(x, 0); ctx.lineTo(x, 225); }
  for (let y = 5; y < 225; y += 20) { ctx.moveTo(0, y); ctx.lineTo(565, y); }
  ctx.stroke();
  const routes = [
    [[0,72],[129,72],[161,40],[249,40],[277,67],[411,67]],
    [[0,139],[117,139],[145,112],[255,112],[283,84],[454,84]],
    [[0,173],[102,173],[129,146],[238,146],[271,119],[370,119],[401,148],[460,148]],
    [[30,28],[110,28],[139,55],[219,55]],
    [[53,204],[165,204],[191,179],[305,179],[330,155],[399,155]],
    [[296,0],[296,18],[326,48],[489,48]],
    [[365,224],[365,195],[395,167],[508,167]],
    [[25,109],[67,109],[100,92],[128,92]],
  ];
  routes.forEach((points, index) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x,y);
    ctx.strokeStyle = index % 2 === 0 ? '#70a0ff68' : '#729ffc44';
    ctx.lineWidth=1.15;
    ctx.stroke();
    for (const [x,y] of [points[0],points.at(-1)]) {
      if(x < 10 || y < 6 || y > 218) continue;
      ctx.beginPath();
      ctx.arc(x,y,3,0,Math.PI*2);
      ctx.fillStyle='#214885';
      ctx.fill();
      ctx.strokeStyle='#84b5fbbb';
      ctx.stroke();
    }
  });
  const card = ctx.createLinearGradient(0, 52, 0, 168);
  card.addColorStop(0, '#254c91');
  card.addColorStop(1, '#18376d');
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#6593e3ab';
  ctx.beginPath();
  ctx.roundRect(184, 52, 122, 116, 13);
  ctx.fillStyle = card;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(194, 62, 102, 96, 8);
  ctx.strokeStyle = '#90b2f048';
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#d2e3ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const y of [86, 110, 134]) {
    ctx.moveTo(212, y);
    ctx.lineTo(217, y + 5);
    ctx.lineTo(226, y - 5);
    ctx.moveTo(237, y);
    ctx.lineTo(278, y);
  }
  ctx.stroke();
}

function renderSources() {
  $('source-list').replaceChildren(...catalog.map((topic) => {
    const group = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = topic.title;
    const list = document.createElement('ul');
    list.className = 'source-list';
    list.replaceChildren(...topic.units.map((unit, index) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = './' + unit.pdf;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'فصل ' + number(index + 1) + ' · ' + unit.title;
      item.append(link);
      return item;
    }));
    group.append(heading, list);
    return group;
  }));
}

$('settings').addEventListener('submit', start);
topics.addEventListener('change', showUnits);
$('units').addEventListener('change', () => refreshSettings(true));
$('toggle-units').addEventListener('click', () => {
  const inputs = [...$('units').querySelectorAll('input')];
  const chooseAll = inputs.some((input) => !input.checked);
  inputs.forEach((input) => { input.checked = chooseAll; });
  refreshSettings(true);
});
countInput.addEventListener('input', () => refreshSettings());
countInput.addEventListener('blur', () => {
  const value = validCount();
  if (Number.isInteger(value)) countInput.value = number(value);
});
$('decrement').addEventListener('click', () => setCount(Math.max(1, (validCount() || 2) - 1)));
$('increment').addEventListener('click', () => {
  const available = selectedUnits().reduce((sum, unit) => sum + unit.questions.length, 0);
  setCount(Math.min(available, (validCount() || 0) + 1));
});
for (const value of presets) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'preset';
  button.dataset.count = value;
  button.textContent = number(value);
  button.disabled = true;
  button.addEventListener('click', () => setCount(value));
  $('presets').append(button);
}
$('choices').addEventListener('change', ({target}) => {
  if (target.name !== 'response') return;
  session[current].selected = Number(target.value);
  renderAnswer();
  renderProgress();
});
$('reveal').addEventListener('click', () => {
  session[current].open = !session[current].open;
  renderAnswer();
});
$('previous').addEventListener('click', () => goTo(current - 1));
$('next').addEventListener('click', () => current === session.length - 1 ? showResults() : goTo(current + 1));
for (const id of ['question-jump', 'result-questions']) {
  $(id).addEventListener('click', ({target}) => {
    const button = target.closest('button[data-index]');
    if (button) goTo(Number(button.dataset.index));
  });
}
$('show-results').addEventListener('click', showResults);
$('resume').addEventListener('click', () => goTo(current));
$('practice-nav').addEventListener('click', () => {
  if (screen !== 'setup') showScreen('setup');
});
$('back').addEventListener('click', () => showScreen('setup'));
$('new-session').addEventListener('click', () => showScreen('setup'));
$('sources-nav').addEventListener('click', () => $('sources-dialog').showModal());
$('sources-dialog').addEventListener('click', ({target}) => {
  if (target === $('sources-dialog')) $('sources-dialog').close();
});
new ResizeObserver(drawHero).observe($('hero-art'));

try {
  const response = await fetch('./bank.json');
  if (!response.ok) throw new Error('Unable to load question data');
  catalog = await response.json();
  if (!catalog.length || !catalog.some((topic) => topic.units.length)) throw new Error('Question bank is empty');
  topics.replaceChildren(...catalog.map((topic) => new Option(topic.title, topic.id)));
  topics.disabled = catalog.length === 1;
  $('toggle-units').disabled = false;
  showUnits();
  renderSources();
} catch (error) {
  $('settings-error').textContent = 'بارگیری بانک سؤال ممکن نشد. صفحه را دوباره بارگیری کن.';
  console.error(error);
}
