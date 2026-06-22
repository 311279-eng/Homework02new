const STORAGE_KEY = 'vocabCardsData';

const defaultCards = [
  {
    word: 'discover',
    translation: '發現',
    pos: 'verb',
    example: 'She discovered a new route through the forest.',
    root: 'dis- (apart) + cover (reveal)',
  },
  {
    word: 'persistent',
    translation: '持續的；堅持的',
    pos: 'adjective',
    example: 'His persistent efforts finally paid off.',
    root: 'per- (through) + sist (stand)',
  },
  {
    word: 'native',
    translation: '本地的；天生的',
    pos: 'adjective',
    example: 'She speaks three native languages.',
    root: 'nat- (born)',
  },
];

const navStudy = document.getElementById('nav-study');
const navManage = document.getElementById('nav-manage');
const studyPage = document.getElementById('study-page');
const managePage = document.getElementById('manage-page');
const wordCard = document.getElementById('word-card');
const cardFront = document.getElementById('card-front');
const cardBack = document.getElementById('card-back');
const progressText = document.getElementById('progress-text');
const prevButton = document.getElementById('prev-word');
const nextButton = document.getElementById('next-word');
const wordForm = document.getElementById('word-form');
const autoFillButton = document.getElementById('auto-fill');
const clearAllButton = document.getElementById('clear-all');
const wordList = document.getElementById('word-list');
const wordInput = document.getElementById('word-input');
const translationInput = document.getElementById('translation-input');
const posInput = document.getElementById('pos-input');
const exampleInput = document.getElementById('example-input');
const rootInput = document.getElementById('root-input');

let cards = loadCards();
let currentIndex = 0;
let flipped = false;

function loadCards() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultCards));
    return [...defaultCards];
  }

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length ? parsed : [...defaultCards];
  } catch (error) {
    console.warn('讀取儲存資料失敗，使用預設單字。', error);
    return [...defaultCards];
  }
}

function saveCards() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

function updateCard() {
  if (!cards.length) {
    cardFront.innerHTML = '<div class="card-word">尚無單字</div>';
    cardBack.innerHTML = `
      <div class="back-content">
        <div>
          <div class="field-title">翻譯</div>
          <div class="field-value">請先新增單字</div>
        </div>
      </div>
    `;
    progressText.textContent = '0 / 0';
    return;
  }

  const card = cards[currentIndex];
  cardFront.innerHTML = `<div class="card-word">${card.word}</div>`;
  cardBack.innerHTML = `
    <div class="back-content">
      <div>
        <div class="field-title">翻譯</div>
        <div class="field-value">${card.translation || '尚無翻譯'}</div>
      </div>
      <div>
        <div class="field-title">詞性</div>
        <div class="field-value">${card.pos || '尚未填寫'}</div>
      </div>
      <div>
        <div class="field-title">例句</div>
        <div class="field-value">${card.example || '尚未填寫例句'}</div>
      </div>
      <div>
        <div class="field-title">字根分析</div>
        <div class="field-value">${card.root || '尚未填寫字根分析'}</div>
      </div>
    </div>
  `;
  progressText.textContent = `${currentIndex + 1} / ${cards.length}`;
}

function showPage(page) {
  if (page === 'study') {
    studyPage.classList.add('active-page');
    managePage.classList.remove('active-page');
    navStudy.classList.add('active');
    navManage.classList.remove('active');
  } else {
    studyPage.classList.remove('active-page');
    managePage.classList.add('active-page');
    navStudy.classList.remove('active');
    navManage.classList.add('active');
  }
}

function renderWordList() {
  wordList.innerHTML = '';
  if (!cards.length) {
    wordList.innerHTML = '<div class="empty-state">目前尚未新增任何單字，請新增新的單字。</div>';
    return;
  }

  cards.forEach((card, index) => {
    const item = document.createElement('li');
    item.className = 'word-item';
    item.innerHTML = `
      <div class="word-row">
        <strong>${card.word}</strong>
        <button type="button" data-index="${index}" class="delete-word">移除</button>
      </div>
      <div class="word-row"><span>${card.translation || '無翻譯'}</span><span>${card.pos || '無詞性'}</span></div>
      <div class="word-row"><span>例句：${card.example || '無'}</span></div>
      <div class="word-row"><span>字根分析：${card.root || '無'}</span></div>
    `;
    wordList.appendChild(item);
  });
}

function goToIndex(index) {
  if (!cards.length) return;
  currentIndex = (index + cards.length) % cards.length;
  flipped = false;
  wordCard.classList.remove('is-flipped');
  updateCard();
}

function addWord(wordData) {
  cards.push(wordData);
  saveCards();
  renderWordList();
  goToIndex(cards.length - 1);
}

function removeWord(index) {
  cards.splice(index, 1);
  if (currentIndex >= cards.length) {
    currentIndex = Math.max(0, cards.length - 1);
  }
  saveCards();
  renderWordList();
  updateCard();
}

function getFieldData() {
  return {
    word: wordInput.value.trim(),
    translation: translationInput.value.trim(),
    pos: posInput.value.trim(),
    example: exampleInput.value.trim(),
    root: rootInput.value.trim(),
  };
}

function resetForm() {
  wordForm.reset();
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast-message';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('visible');
  }, 30);
  setTimeout(() => {
    toast.classList.remove('visible');
    setTimeout(() => toast.remove(), 200);
  }, 2600);
}

async function autoFillData() {
  const word = wordInput.value.trim();
  if (!word) {
    showToast('請先輸入英文單字。');
    return;
  }

  autoFillButton.disabled = true;
  autoFillButton.textContent = '自動填入中...';

  try {
    const result = await fetchWordDataFromApi(word);
    translationInput.value = result.translation;
    posInput.value = result.pos;
    exampleInput.value = result.example;
    rootInput.value = result.root;
    showToast('自動填入完成。');
  } catch (error) {
    showToast(error.message || '抓取資料失敗，請稍後再試。');
  } finally {
    autoFillButton.disabled = false;
    autoFillButton.textContent = '自動填入';
  }
}

async function fetchWordDataFromApi(word) {
  const dictionaryUrl = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  const response = await fetch(dictionaryUrl);
  if (!response.ok) {
    throw new Error('無法取得詞彙資料，請確認單字拼寫。');
  }

  const data = await response.json();
  if (!Array.isArray(data) || !data[0]) {
    throw new Error('查無相關單字資料。');
  }

  const entry = data[0];
  const firstMeaning = entry.meanings?.[0] || {};
  const firstDefinition = firstMeaning.definitions?.[0] || {};

  const pos = firstMeaning.partOfSpeech || '';
  const example = firstDefinition.example || '';
  const root = findWordRoot(entry.word) || '';

  const translation = await fetchChineseTranslation(word, firstDefinition.definition || '');

  return {
    translation,
    pos,
    example,
    root,
  };
}

async function fetchChineseTranslation(word, fallback) {
  try {
    const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|zh-TW`;
    const response = await fetch(apiUrl);
    if (!response.ok) return fallback;

    const result = await response.json();
    const translated = result?.responseData?.translatedText?.trim();
    if (!translated || translated.toLowerCase() === word.toLowerCase()) {
      return fallback;
    }

    return translated;
  } catch {
    return fallback;
  }
}

function findWordRoot(word) {
  const roots = {
    auto: 'auto- (self)',
    bio: 'bio- (life)',
    chrono: 'chrono- (time)',
    geo: 'geo- (earth)',
    micro: 'micro- (small)',
    tele: 'tele- (far)',
    trans: 'trans- (across)',
  };

  for (const key in roots) {
    if (word.toLowerCase().startsWith(key)) {
      return roots[key];
    }
  }
  return '';
}

wordCard.addEventListener('click', () => {
  flipped = !flipped;
  wordCard.classList.toggle('is-flipped', flipped);
});

prevButton.addEventListener('click', () => goToIndex(currentIndex - 1));
nextButton.addEventListener('click', () => goToIndex(currentIndex + 1));

navStudy.addEventListener('click', () => showPage('study'));
navManage.addEventListener('click', () => showPage('manage'));

wordForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = getFieldData();
  if (!data.word) {
    showToast('請輸入英文單字。');
    return;
  }

  addWord(data);
  resetForm();
  showToast('已新增單字。');
});

autoFillButton.addEventListener('click', autoFillData);

clearAllButton.addEventListener('click', () => {
  if (!confirm('確定要清除全部單字嗎？此操作無法還原。')) return;
  cards = [];
  saveCards();
  renderWordList();
  updateCard();
  showToast('已清除全部單字。');
});

wordList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-index]');
  if (!button) return;
  const index = Number(button.dataset.index);
  removeWord(index);
  showToast('已移除該單字。');
});

function addGlobalStyles() {
  const style = document.createElement('style');
  style.textContent = `
    .toast-message {
      position: fixed;
      left: 50%;
      bottom: 1.5rem;
      transform: translateX(-50%);
      background: rgba(20, 22, 42, 0.96);
      color: #fff;
      border: 1px solid rgba(124,92,255,0.35);
      padding: 0.85rem 1.2rem;
      border-radius: 999px;
      opacity: 0;
      transition: opacity 200ms ease, transform 200ms ease;
      z-index: 999;
    }
    .toast-message.visible {
      opacity: 1;
      transform: translateX(-50%) translateY(-6px);
    }
  `;
  document.head.appendChild(style);
}

addGlobalStyles();
renderWordList();
updateCard();
