const STORAGE_KEY = 'display-os-widget-layouts';
const SCENE_COUNT = 4;

const COMPONENTS = [
  {
    id: 'badge',
    name: 'Badge',
    label: '纯通知',
    icon: '●',
    render: () => `
      <div class="glass">
        <span class="dot"></span>
        任务已完成
      </div>
    `,
  },
  {
    id: 'status',
    name: 'StatusBar',
    label: '进度状态',
    icon: '◌',
    render: () => `
      <div class="glass">
        <span class="spinner"></span>
        正在生成页面结构…
      </div>
    `,
  },
  {
    id: 'info',
    name: 'InfoCard',
    label: '信息展示',
    icon: '▭',
    render: () => `
      <div class="glass">
        <div class="label">POI</div>
        <div class="value">故宫博物院</div>
        <div class="sub">距离 320m · 评分 4.8</div>
      </div>
    `,
  },
  {
    id: 'confirm',
    name: 'ConfirmChip',
    label: '小决策',
    icon: '?',
    render: () => `
      <div class="glass">
        <div class="question">是否继续生成？</div>
        <div class="chips">
          <span class="chip">否</span>
          <span class="chip primary">是</span>
        </div>
      </div>
    `,
  },
  {
    id: 'hint',
    name: 'ActionHint',
    label: '操作提示',
    icon: '↗',
    render: () => `
      <div class="glass">点头确认 · 摇头取消</div>
    `,
  },
  {
    id: 'handoff',
    name: 'HandoffAnchor',
    label: '跨设备',
    icon: '⛓',
    render: () => `
      <div class="glass">
        <div class="icon-box">💻</div>
        <div>
          <div class="title">记录成功</div>
          <div class="desc">回到电脑端添加更多笔记</div>
        </div>
      </div>
    `,
  },
  {
    id: 'direction',
    name: 'DirectionArrow',
    label: '导航引导',
    icon: '→',
    render: () => `
      <div class="glass">
        <span class="arrow">↰</span>
        <div>
          <div class="dist">120m</div>
          <div class="street">前方右转</div>
        </div>
      </div>
    `,
  },
  {
    id: 'circle-icon',
    name: 'CircleIcon',
    label: '圆形图标',
    icon: '◎',
    render: (layout) => `
      <div class="glass glass-circle">
        <span class="circle-emoji">${layout.emoji || '⭐'}</span>
      </div>
    `,
  },
  {
    id: 'path',
    name: 'PathHint',
    label: '路径提示',
    icon: '〜',
    render: () => `
      <div class="glass">
        <div class="path-line"></div>
        <span class="path-text">沿此方向 500m</span>
      </div>
    `,
  },
];

const EMOJI_OPTIONS = [
  '⭐', '🔔', '📍', '🧭', '💬', '✅', '❤️', '🎵',
  '📷', '⚙️', '🏠', '🚗', '✈️', '🎯', '💡', '🔋',
];

const DEFAULT_LAYOUTS = {
  badge: { x: 50, y: 8, scale: 1 },
  status: { x: 50, y: 92, scale: 1 },
  info: { x: 22, y: 78, scale: 1 },
  confirm: { x: 78, y: 78, scale: 1 },
  hint: { x: 22, y: 62, scale: 1 },
  handoff: { x: 50, y: 8, scale: 1 },
  direction: { x: 50, y: 92, scale: 1 },
  path: { x: 50, y: 28, scale: 1 },
  'circle-icon': { x: 50, y: 50, scale: 1, emoji: '⭐' },
};

const tabs = document.querySelectorAll('.tab');
const indicator = document.querySelector('.tab-indicator');
const sceneTrack = document.getElementById('sceneTrack');
const lensViewport = document.getElementById('lensViewport');
const componentList = document.getElementById('componentList');
const clearAllBtn = document.getElementById('clearAll');
const saveLayoutsBtn = document.getElementById('saveLayouts');
const resetLayoutsBtn = document.getElementById('resetLayouts');
const emojiPicker = document.getElementById('emojiPicker');
const emojiPickerGrid = document.getElementById('emojiPickerGrid');

let tabStates = loadSceneData();
let activeWidgets = new Set();
let widgetLayouts = {};
let selectedWidgetId = null;
let currentTab = 0;

let toastEl = document.querySelector('.save-toast');
if (!toastEl) {
  toastEl = document.createElement('div');
  toastEl.className = 'save-toast';
  document.body.appendChild(toastEl);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function createEmptyTabState() {
  return { active: [], layouts: {} };
}

function initEmptyTabStates() {
  const states = {};
  for (let i = 0; i < SCENE_COUNT; i += 1) {
    states[i] = createEmptyTabState();
  }
  return states;
}

function isLegacyLayoutData(data) {
  if (!data || typeof data !== 'object') return false;
  if (data[0]?.active !== undefined) return false;
  return COMPONENTS.some((c) => data[c.id] !== undefined);
}

function normalizeTabStates(data) {
  const states = initEmptyTabStates();
  for (let i = 0; i < SCENE_COUNT; i += 1) {
    const entry = data[i] ?? data[String(i)];
    if (entry?.active) {
      states[i] = {
        active: [...entry.active],
        layouts: { ...entry.layouts },
      };
    }
  }
  return states;
}

function loadSceneData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initEmptyTabStates();

    const data = JSON.parse(raw);
    if (isLegacyLayoutData(data)) {
      const states = initEmptyTabStates();
      states[0] = { active: [], layouts: { ...data } };
      return states;
    }
    return normalizeTabStates(data);
  } catch {
    return initEmptyTabStates();
  }
}

function persistTabState(tabIndex) {
  tabStates[tabIndex] = {
    active: [...activeWidgets],
    layouts: { ...widgetLayouts },
  };
}

function applyTabState(tabIndex) {
  const state = tabStates[tabIndex] || createEmptyTabState();
  activeWidgets = new Set(state.active);
  widgetLayouts = { ...state.layouts };
}

function persistAllToStorage() {
  persistTabState(currentTab);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tabStates));
}

function getLayout(id) {
  const saved = widgetLayouts[id];
  const fallback = DEFAULT_LAYOUTS[id] || { x: 50, y: 50, scale: 1 };
  const layout = {
    x: saved?.x ?? fallback.x,
    y: saved?.y ?? fallback.y,
    scale: saved?.scale ?? fallback.scale,
  };
  if (fallback.emoji !== undefined || saved?.emoji !== undefined) {
    layout.emoji = saved?.emoji ?? fallback.emoji ?? '⭐';
  }
  return layout;
}

function setLayout(id, layout) {
  const prev = widgetLayouts[id] || DEFAULT_LAYOUTS[id] || {};
  widgetLayouts[id] = {
    x: clamp(layout.x ?? prev.x ?? 50, 0, 100),
    y: clamp(layout.y ?? prev.y ?? 50, 0, 100),
    scale: clamp(layout.scale ?? prev.scale ?? 1, 0.45, 2.8),
    ...(layout.emoji !== undefined
      ? { emoji: layout.emoji }
      : prev.emoji !== undefined
        ? { emoji: prev.emoji }
        : DEFAULT_LAYOUTS[id]?.emoji !== undefined
          ? { emoji: DEFAULT_LAYOUTS[id].emoji }
          : {}),
  };
}

function renderWidgetContent(c) {
  return c.render(getLayout(c.id));
}

function applyLayout(el, layout) {
  el.style.left = `${layout.x}%`;
  el.style.top = `${layout.y}%`;
  el.style.transform = `translate(-50%, -50%) scale(${layout.scale})`;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 1800);
}

function updateIndicator(index) {
  const tab = tabs[index];
  indicator.style.width = `${tab.offsetWidth}px`;
  indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
}

function switchTab(index) {
  if (index === currentTab) return;

  persistTabState(currentTab);
  currentTab = index;
  applyTabState(currentTab);

  tabs.forEach((tab, i) => {
    tab.classList.toggle('active', i === index);
    tab.setAttribute('aria-selected', i === index);
  });

  sceneTrack.style.transform = `translateX(-${index * 100}%)`;
  const sceneStage = document.getElementById('sceneStage');
  if (sceneStage) sceneStage.dataset.activeScene = String(index);
  updateIndicator(index);
  deselectWidget();
  renderComponentList();
  renderLensWidgets();
  persistAllToStorage();
}

function renderComponentList() {
  componentList.innerHTML = COMPONENTS.map((c) => `
    <li class="component-item${activeWidgets.has(c.id) ? ' active' : ''}"
        data-id="${c.id}">
      <span class="component-icon">${c.icon}</span>
      <div class="component-info">
        <div class="component-name">${c.name}</div>
        <span class="component-tag">${c.label}</span>
      </div>
    </li>
  `).join('');
}

function selectWidget(id) {
  selectedWidgetId = id;
  lensViewport.classList.add('is-editing');
  lensViewport.querySelectorAll('.glass-widget').forEach((el) => {
    el.classList.toggle('is-selected', el.dataset.id === id);
  });
  updateEmojiPicker();
}

function deselectWidget() {
  selectedWidgetId = null;
  lensViewport.classList.remove('is-editing');
  lensViewport.querySelectorAll('.glass-widget').forEach((el) => {
    el.classList.remove('is-selected');
  });
  updateEmojiPicker();
}

function updateEmojiPicker() {
  const show = selectedWidgetId === 'circle-icon' && activeWidgets.has('circle-icon');
  emojiPicker.hidden = !show;
  if (!show) return;

  const current = getLayout('circle-icon').emoji;
  emojiPickerGrid.innerHTML = EMOJI_OPTIONS.map((emoji) => `
    <button type="button"
            class="emoji-option${emoji === current ? ' is-active' : ''}"
            data-emoji="${emoji}"
            aria-label="emoji ${emoji}">${emoji}</button>
  `).join('');
}

function setCircleIconEmoji(emoji) {
  const layout = getLayout('circle-icon');
  setLayout('circle-icon', { ...layout, emoji });
  const el = lensViewport.querySelector('[data-id="circle-icon"]');
  if (el) {
    const glass = el.querySelector('.glass-circle');
    if (glass) {
      glass.innerHTML = `<span class="circle-emoji">${emoji}</span>`;
    }
  }
  updateEmojiPicker();
}

function getViewportPoint(clientX, clientY) {
  const rect = lensViewport.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 100,
    y: ((clientY - rect.top) / rect.height) * 100,
  };
}

function setupWidgetInteraction(el, id) {
  const handle = el.querySelector('.widget-resize-handle');

  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.widget-resize-handle')) return;
    e.preventDefault();
    selectWidget(id);
    el.classList.add('is-dragging');
    el.setPointerCapture(e.pointerId);

    const onMove = (ev) => {
      const point = getViewportPoint(ev.clientX, ev.clientY);
      const layout = getLayout(id);
      setLayout(id, { ...layout, x: point.x, y: point.y });
      applyLayout(el, getLayout(id));
    };

    const onUp = () => {
      el.classList.remove('is-dragging');
      el.releasePointerCapture(e.pointerId);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
  });

  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    selectWidget(id);
    el.classList.add('is-resizing');
    handle.setPointerCapture(e.pointerId);

    const startY = e.clientY;
    const startScale = getLayout(id).scale;

    const onMove = (ev) => {
      const delta = (ev.clientY - startY) * 0.008;
      const layout = getLayout(id);
      setLayout(id, { ...layout, scale: startScale + delta });
      applyLayout(el, getLayout(id));
    };

    const onUp = () => {
      el.classList.remove('is-resizing');
      handle.releasePointerCapture(e.pointerId);
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
    };

    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  });
}

function renderLensWidgets() {
  lensViewport.innerHTML = '';

  COMPONENTS.forEach((c) => {
    if (!activeWidgets.has(c.id)) return;

    const el = document.createElement('div');
    el.className = `glass-widget widget-${c.id}`;
    el.dataset.id = c.id;
    el.innerHTML = `${renderWidgetContent(c)}<div class="widget-resize-handle" aria-label="缩放"></div>`;

    applyLayout(el, getLayout(c.id));
    setupWidgetInteraction(el, c.id);

    if (selectedWidgetId === c.id) {
      el.classList.add('is-selected');
      lensViewport.classList.add('is-editing');
    }

    lensViewport.appendChild(el);
  });

  if (!lensViewport.querySelector('.glass-widget')) {
    deselectWidget();
  }
}

function toggleWidget(id) {
  if (activeWidgets.has(id)) {
    activeWidgets.delete(id);
    if (selectedWidgetId === id) deselectWidget();
  } else {
    activeWidgets.add(id);
    if (!widgetLayouts[id]) {
      setLayout(id, DEFAULT_LAYOUTS[id] || { x: 50, y: 50, scale: 1 });
    }
    renderComponentList();
    renderLensWidgets();
    selectWidget(id);
    persistTabState(currentTab);
    return;
  }
  renderComponentList();
  renderLensWidgets();
  persistTabState(currentTab);
}

function saveLayouts() {
  persistAllToStorage();
  showToast('所有场景布局已保存');
}

function resetLayouts() {
  tabStates[currentTab] = createEmptyTabState();
  applyTabState(currentTab);
  deselectWidget();
  renderComponentList();
  renderLensWidgets();
  persistAllToStorage();
  showToast('当前场景已恢复默认');
}

function clearAll() {
  activeWidgets.clear();
  deselectWidget();
  renderComponentList();
  renderLensWidgets();
  persistTabState(currentTab);
  persistAllToStorage();
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    switchTab(Number(tab.dataset.index));
  });
});

componentList.addEventListener('click', (e) => {
  const item = e.target.closest('.component-item');
  if (!item) return;
  toggleWidget(item.dataset.id);
});

clearAllBtn.addEventListener('click', clearAll);
saveLayoutsBtn.addEventListener('click', saveLayouts);
resetLayoutsBtn.addEventListener('click', resetLayouts);

emojiPickerGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('.emoji-option');
  if (!btn) return;
  setCircleIconEmoji(btn.dataset.emoji);
  persistTabState(currentTab);
});

document.addEventListener('pointerdown', (e) => {
  if (
    !e.target.closest('.glass-widget')
    && !e.target.closest('.component-item')
    && !e.target.closest('.emoji-picker')
  ) {
    deselectWidget();
  }
});

window.addEventListener('resize', () => updateIndicator(currentTab));

applyTabState(currentTab);
renderComponentList();
renderLensWidgets();
updateIndicator(0);
const sceneStageEl = document.getElementById('sceneStage');
if (sceneStageEl) sceneStageEl.dataset.activeScene = String(currentTab);
