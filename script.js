
const STORAGE_KEY = 'class-todo-items-v1';

// --------------------------------
// HTML要素
// --------------------------------

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const subjectInput = document.getElementById('todo-subject');
const timeInput = document.getElementById('todo-time');

const addSection = document.getElementById('add-section');
const formDateTitle = document.getElementById('form-date-title');
const closeFormButton = document.getElementById('close-form');

const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');

const pageTitle = document.getElementById('page-title');
const listHeading = document.getElementById('list-heading');
const taskTotal = document.getElementById('task-total');
const todayDate = document.getElementById('today-date');

const calendarGrid = document.getElementById('calendar-grid');
const calendarMonth = document.getElementById('calendar-month');

const dailyTimeline = document.getElementById('daily-timeline');
const dailyDate = document.getElementById('daily-date');

const todayToggle = document.getElementById('today-toggle');
const subjectMenu = document.getElementById('subject-menu');
const todayArrow = document.getElementById('today-arrow');

const menuItems = document.querySelectorAll(
  '.menu-item[data-filter]'
);

const subjectItems = document.querySelectorAll(
  '.subject-item'
);

// --------------------------------
// データ
// --------------------------------

let todos = loadTodos();

let currentFilter = 'all';
let selectedSubject = '';
let selectedDate = getToday();
let creationSource = 'calendar';

let calendarYear = new Date().getFullYear();
let calendarMonthIndex = new Date().getMonth();

todayDate.textContent = formatDate(getToday());

// 初期表示
updatePageTitle();
render();

// --------------------------------
// ToDoの追加
// --------------------------------

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  todos.push({
    id: createId(),
    text: text,
    subject: subjectInput.value,
    dueDate: selectedDate,
    hour: timeInput.value === ''
      ? null
      : Number(timeInput.value),
    source: creationSource,
    completed: false
  });

  saveTodos();

  form.reset();

  addSection.hidden = true;
  creationSource = 'calendar';

  currentFilter = 'calendar';

  updateMenuActive();
  updatePageTitle();
  render();

});

// --------------------------------
// 予定作成画面
// --------------------------------

// 選択した日付で予定作成画面を開く
function openCreateForm(date, hour = '', source = 'calendar') {
  selectedDate = date;
  creationSource = source;

  currentFilter = 'calendar';
  selectedSubject = '';

  subjectItems.forEach(item => {
    item.classList.remove('active');
  });

  form.reset();

  timeInput.value = hour === ''
    ? ''
    : String(hour);

  formDateTitle.textContent =
    formatDate(selectedDate) + 'の予定を作成';

  addSection.hidden = false;

  updateMenuActive();
  updatePageTitle();
  render();

  // フォームまで移動
  addSection.scrollIntoView({
    behavior: 'smooth',
    block: 'center'
  });

  setTimeout(() => {
    input.focus();
  }, 250);
}

// 作成画面を閉じる
closeFormButton.addEventListener('click', () => {
  addSection.hidden = true;
  form.reset();
  creationSource = 'calendar';
});

// --------------------------------
// 左側の時間枠
// --------------------------------

function renderDailySchedule() {
  dailyTimeline.replaceChildren();

  dailyDate.textContent = formatDate(selectedDate);

  // 時間指定なしの予定
  const noTimeTodos = todos.filter(todo =>
    !todo.completed &&
    todo.source === 'daily' &&
    todo.dueDate === selectedDate &&
    (todo.hour === null || todo.hour === undefined)
  );

  if (noTimeTodos.length > 0) {
    const row = document.createElement('div');
    row.className = 'time-slot';

    const label = document.createElement('div');
    label.className = 'time-label';
    label.textContent = '--:--';

    const content = document.createElement('div');
    content.className = 'time-content';

    noTimeTodos.forEach(todo => {
      content.append(createTimeEvent(todo));
    });

    row.append(label, content);
    dailyTimeline.append(row);
  }

  // 6:00から24:00まで
  for (let hour = 6; hour <= 24; hour++) {
    const row = document.createElement('div');
    row.className = 'time-slot';

    const label = document.createElement('div');
    label.className = 'time-label';

    label.textContent =
      `${hour}:00`;

    const content = document.createElement('div');
    content.className = 'time-content';

    // この時間の予定を取得
    const hourTodos = todos.filter(todo =>
      !todo.completed &&
      todo.source === 'daily' &&
      todo.dueDate === selectedDate &&
      Number(todo.hour) === hour
    );

    hourTodos.forEach(todo => {
      content.append(createTimeEvent(todo));
    });

    // 予定が入っている時間にも追加ボタンを表示する
    const addButton = document.createElement('button');

    addButton.type = 'button';
    addButton.className = 'time-add-button';
    addButton.textContent = '+ 予定を追加';

    addButton.addEventListener('click', () => {
      openCreateForm(selectedDate, hour, 'daily');
    });

    content.append(addButton);

    row.append(label, content);
    dailyTimeline.append(row);
  }
}

// 時間割に表示する予定
function createTimeEvent(todo) {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'time-event';

  if (todo.completed) {
    button.classList.add('completed');
  }

  button.textContent = todo.text;

  button.title = todo.text;

  button.addEventListener('click', () => {
    currentFilter = 'calendar';

    updatePageTitle();
    updateMenuActive();
    render();

    document.querySelector('.todo-section').scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  });

  return button;
}

// --------------------------------
// 左側メニュー
// --------------------------------

// 今日のTODOを開閉
todayToggle.addEventListener('click', () => {
  const isOpen = !subjectMenu.hidden;

  subjectMenu.hidden = isOpen;

  todayArrow.classList.toggle('open', !isOpen);
  todayToggle.classList.toggle('active', !isOpen);
});

// 通常メニュー
menuItems.forEach(button => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    selectedSubject = '';

    subjectItems.forEach(item => {
      item.classList.remove('active');
    });

    subjectMenu.hidden = true;
    todayArrow.classList.remove('open');
    todayToggle.classList.remove('active');

    addSection.hidden = true;

    updateMenuActive();
    updatePageTitle();
    render();
  });
});

// 今日のTODOの教科選択
subjectItems.forEach(button => {
  button.addEventListener('click', () => {
    currentFilter = 'today-subject';
    selectedSubject = button.dataset.subject;

    subjectItems.forEach(item => {
      item.classList.toggle('active', item === button);
    });

    addSection.hidden = true;

    updateMenuActive();
    updatePageTitle();
    render();
  });
});

// --------------------------------
// メニューの選択状態
// --------------------------------

function updateMenuActive() {
  menuItems.forEach(button => {
    button.classList.toggle(
      'active',
      button.dataset.filter === currentFilter
    );
  });

  todayToggle.classList.toggle(
    'active',
    currentFilter === 'today-subject'
  );
}

// --------------------------------
// 画面タイトル
// --------------------------------

function updatePageTitle() {
  if (currentFilter === 'all') {
    pageTitle.textContent = 'すべての予定';
    listHeading.textContent = '予定一覧';

  } else if (currentFilter === 'upcoming') {
    pageTitle.textContent = '今後の予定';
    listHeading.textContent = 'これからの予定';

  } else if (currentFilter === 'overdue') {
    pageTitle.textContent = '期限切れ';
    listHeading.textContent = '期限切れの予定';

  } else if (currentFilter === 'today-subject') {
    pageTitle.textContent = '今日のTODO';
    listHeading.textContent =
      selectedSubject + 'の今日の予定';

  } else if (currentFilter === 'calendar') {
    pageTitle.textContent = formatDate(selectedDate);
    listHeading.textContent = 'この日の予定';
  }
}

// --------------------------------
// カレンダーの月移動
// --------------------------------

document.getElementById('prev-month').addEventListener(
  'click',
  () => {
    calendarMonthIndex--;

    if (calendarMonthIndex < 0) {
      calendarMonthIndex = 11;
      calendarYear--;
    }

    renderCalendar();
  }
);

document.getElementById('next-month').addEventListener(
  'click',
  () => {
    calendarMonthIndex++;

    if (calendarMonthIndex > 11) {
      calendarMonthIndex = 0;
      calendarYear++;
    }

    renderCalendar();
  }
);

// --------------------------------
// カレンダーを描画
// --------------------------------

function renderCalendar() {
  calendarGrid.replaceChildren();

  calendarMonth.textContent =
    `${calendarYear}年 ${calendarMonthIndex + 1}月`;

  const weekdays = [
    '日', '月', '火', '水', '木', '金', '土'
  ];

  // 曜日
  weekdays.forEach(day => {
    const cell = document.createElement('div');

    cell.className = 'calendar-day weekday';
    cell.textContent = day;

    calendarGrid.append(cell);
  });

  const firstDay = new Date(
    calendarYear,
    calendarMonthIndex,
    1
  ).getDay();

  const daysInMonth = new Date(
    calendarYear,
    calendarMonthIndex + 1,
    0
  ).getDate();

  const today = getToday();

  // 月初の空白
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement('div');

    blank.className = 'calendar-day';

    calendarGrid.append(blank);
  }

  // 日付
  for (let day = 1; day <= daysInMonth; day++) {

    const dateString = [
      calendarYear,
      String(calendarMonthIndex + 1).padStart(2, '0'),
      String(day).padStart(2, '0')
    ].join('-');

    const cell = document.createElement('button');

    cell.type = 'button';
    cell.className = 'calendar-day';
    cell.textContent = day;

    if (dateString === today) {
      cell.classList.add('today');
    }

    if (dateString === selectedDate) {
      cell.classList.add('selected');
    }

    // 予定がある日
    const hasTodo = todos.some(todo =>
      !todo.completed &&
      todo.dueDate === dateString
    );

    if (hasTodo) {
      const dot = document.createElement('span');

      dot.className = 'event-dot';

      cell.append(dot);
    }

    cell.setAttribute(
      'aria-label',
      formatDate(dateString) + 'の予定を作成'
    );

    // 日付をタップしたら作成画面を表示
    cell.addEventListener('click', () => {
      openCreateForm(dateString);
    });

    calendarGrid.append(cell);
  }
}

// --------------------------------
// データの読み込み
// --------------------------------

function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(stored)) return [];

    return stored.map(todo => ({
      id: todo.id || createId(),
      text: String(todo.text || ''),
      subject: todo.subject || '未分類',
      dueDate: todo.dueDate || todo.date || '',
      hour: todo.hour === null ||
        todo.hour === undefined ||
        todo.hour === ''
        ? null
        : Number(todo.hour),

      // 既存データおよびカレンダー登録分は予定表に混ぜない
      source: todo.source === 'daily' ? 'daily' : 'calendar',

      completed: Boolean(todo.completed)
    }));

  } catch {
    return [];
  }
}

// --------------------------------
// データの保存
// --------------------------------

function saveTodos() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(todos)
  );

  render();
}

function saveAndRender() {
  saveTodos();
}

// --------------------------------
// 日付関連
// --------------------------------

function getToday() {
  const now = new Date();

  const year = now.getFullYear();

  const month = String(
    now.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    now.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDate(date) {
  if (!date) return '期限なし';

  const parts = date.split('-');

  return `${parts[0]}年${Number(parts[1])}月${Number(parts[2])}日`;
}

function createId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return Date.now().toString() +
    Math.random().toString(16).slice(2);
}

// --------------------------------
// ToDoの分類
// --------------------------------

function getCategory(todo) {
  if (todo.completed) return 'completed';

  if (!todo.dueDate) return 'no-date';

  const today = getToday();

  if (todo.dueDate < today) return 'overdue';

  if (todo.dueDate === today) return 'today';

  return 'upcoming';
}

// --------------------------------
// 表示するToDoを取得
// --------------------------------

function getFilteredTodos() {

  let filtered = todos.filter(todo => !todo.completed);

  if (currentFilter === 'today-subject') {

    filtered = filtered.filter(todo =>
      getCategory(todo) === 'today' &&
      todo.subject === selectedSubject
    );

  } else if (currentFilter === 'upcoming') {

    filtered = filtered.filter(todo =>
      getCategory(todo) === 'upcoming'
    );

  } else if (currentFilter === 'overdue') {

    filtered = filtered.filter(todo =>
      getCategory(todo) === 'overdue'
    );

  } else if (currentFilter === 'calendar') {

    filtered = filtered.filter(todo =>
      todo.dueDate === selectedDate
    );
  }

  // 日付・時間順に並べる
  filtered.sort((a, b) => {

    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;

    const dateCompare = a.dueDate.localeCompare(b.dueDate);

    if (dateCompare !== 0) return dateCompare;

    const hourA = a.hour ?? 25;
    const hourB = b.hour ?? 25;

    return hourA - hourB;
  });

  return filtered;
}

// --------------------------------
// メニューの件数
// --------------------------------

function updateCounts() {
  const activeTodos = todos.filter(
    todo => !todo.completed
  );

  const counts = {
    all: activeTodos.length,

    upcoming: activeTodos.filter(todo =>
      getCategory(todo) === 'upcoming'
    ).length,

    overdue: activeTodos.filter(todo =>
      getCategory(todo) === 'overdue'
    ).length
  };

  document.getElementById('count-all').textContent =
    counts.all;

  document.getElementById('count-upcoming').textContent =
    counts.upcoming;

  document.getElementById('count-overdue').textContent =
    counts.overdue;
}

// --------------------------------
// 予定一覧の表示
// --------------------------------

function render() {
  list.replaceChildren();

  const filtered = getFilteredTodos();

  taskTotal.textContent = `${filtered.length} 件`;

  emptyMessage.hidden = filtered.length > 0;

  if (filtered.length === 0) {
    emptyMessage.textContent = '予定はありません。';
  }

  for (const todo of filtered) {

    const item = document.createElement('li');

    item.className = 'todo-item';

    // 完了チェック
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.checked = false;

    check.setAttribute(
      'aria-label',
      todo.text + 'を完了にする'
    );

    check.addEventListener('change', () => {
      todo.completed = true;
      saveAndRender();
    });

    // 内容
    const info = document.createElement('div');

    info.className = 'todo-info';

    const text = document.createElement('span');

    text.className = 'todo-text';
    text.textContent = todo.text;

    // 教科・期限・時間
    const meta = document.createElement('div');

    meta.className = 'todo-meta';

    const subject = document.createElement('span');

    subject.className = 'todo-subject';
    subject.textContent = todo.subject || '未分類';

    const date = document.createElement('span');

    date.className = 'todo-date';

    const category = getCategory(todo);

    if (category === 'today') {

      date.classList.add('today');
      date.textContent = '● 今日が期限';

    } else if (category === 'overdue') {

      date.classList.add('overdue');

      date.textContent =
        '● 期限切れ：' + formatDate(todo.dueDate);

    } else if (category === 'upcoming') {

      date.textContent =
        '期限：' + formatDate(todo.dueDate);

    } else {

      date.classList.add('no-date');
      date.textContent = '期限なし';
    }

    meta.append(subject, date);

    // 時間表示
    if (todo.hour !== null && todo.hour !== undefined) {

      const time = document.createElement('span');

      time.className = 'todo-time';

      time.textContent = `${todo.hour}:00`;

      meta.append(time);
    }

    info.append(text, meta);

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.setAttribute(
      'aria-label',
      todo.text + 'を削除'
    );

    deleteButton.addEventListener('click', () => {

      todos = todos.filter(
        item => item.id !== todo.id
      );

      saveAndRender();
    });

    item.append(check, info, deleteButton);

    list.append(item);
  }

  updateCounts();

  renderCalendar();

  renderDailySchedule();
}
