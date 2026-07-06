import { cet6Words } from "./words.js";
import { getStudyShortcut, isTypingTarget } from "./keyboard.js";
import {
  buildDailyQueue,
  createDefaultProgress,
  getStats,
  getToday,
  rateWord,
} from "./study.js";

const STORAGE_KEY = "cet6-word-app-progress";
const LIMIT_KEY = "cet6-word-app-daily-limit";

const state = {
  progress: loadProgress(),
  queue: [],
  currentIndex: 0,
  revealed: false,
  today: getToday(),
};

const els = {
  queueCount: document.querySelector("#queueCount"),
  dueCount: document.querySelector("#dueCount"),
  dailyLimit: document.querySelector("#dailyLimit"),
  todayText: document.querySelector("#todayText"),
  masteryRing: document.querySelector("#masteryRing"),
  masteryPercent: document.querySelector("#masteryPercent"),
  learnedCount: document.querySelector("#learnedCount"),
  accuracyText: document.querySelector("#accuracyText"),
  totalCount: document.querySelector("#totalCount"),
  cardIndex: document.querySelector("#cardIndex"),
  levelBadge: document.querySelector("#levelBadge"),
  phonetic: document.querySelector("#phonetic"),
  wordText: document.querySelector("#wordText"),
  answerPanel: document.querySelector("#answerPanel"),
  meaningText: document.querySelector("#meaningText"),
  exampleText: document.querySelector("#exampleText"),
  noteText: document.querySelector("#noteText"),
  flipButton: document.querySelector("#flipButton"),
  ratingBar: document.querySelector("#ratingBar"),
  wordCard: document.querySelector("#wordCard"),
  emptyState: document.querySelector("#emptyState"),
  moreWordsButton: document.querySelector("#moreWordsButton"),
  resetTodayButton: document.querySelector("#resetTodayButton"),
  resetButton: document.querySelector("#resetButton"),
  exportButton: document.querySelector("#exportButton"),
  speakButton: document.querySelector("#speakButton"),
  quizButton: document.querySelector("#quizButton"),
  quizPrompt: document.querySelector("#quizPrompt"),
  quizOptions: document.querySelector("#quizOptions"),
  studyView: document.querySelector("#studyView"),
  wordsView: document.querySelector("#wordsView"),
  wordList: document.querySelector("#wordList"),
  searchInput: document.querySelector("#searchInput"),
};

init();

function init() {
  els.dailyLimit.value = localStorage.getItem(LIMIT_KEY) || "30";
  els.todayText.textContent = state.today;
  bindEvents();
  rebuildQueue();
  renderStats();
  renderCurrentCard();
  renderWordList();
}

function bindEvents() {
  els.flipButton.addEventListener("click", revealCard);
  els.ratingBar.addEventListener("click", handleRating);
  els.dailyLimit.addEventListener("change", () => {
    localStorage.setItem(LIMIT_KEY, String(getDailyLimit()));
    rebuildQueue();
    renderStats();
    renderCurrentCard();
  });
  els.moreWordsButton.addEventListener("click", () => {
    els.dailyLimit.value = String(getDailyLimit() + 10);
    localStorage.setItem(LIMIT_KEY, String(getDailyLimit()));
    rebuildQueue();
    renderStats();
    renderCurrentCard();
  });
  els.resetTodayButton.addEventListener("click", () => {
    state.currentIndex = 0;
    rebuildQueue();
    renderCurrentCard();
  });
  els.resetButton.addEventListener("click", () => {
    const ok = window.confirm("确定清空所有学习进度吗？词库不会删除。");
    if (!ok) return;
    state.progress = createDefaultProgress();
    saveProgress();
    rebuildQueue();
    renderStats();
    renderCurrentCard();
    renderWordList();
  });
  els.exportButton.addEventListener("click", exportProgress);
  els.speakButton.addEventListener("click", speakCurrentWord);
  els.quizButton.addEventListener("click", renderQuiz);
  els.searchInput.addEventListener("input", renderWordList);
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });
  document.addEventListener("keydown", (event) => {
    const shortcut = getStudyShortcut({
      key: event.key,
      revealed: state.revealed,
      isStudyView: activeViewIsStudy(),
      isTyping: isTypingTarget(event.target),
    });
    if (!shortcut) return;
    event.preventDefault();
    if (shortcut.action === "reveal") {
      revealCard();
    }
    if (shortcut.action === "rate") {
      applyRating(shortcut.rating);
    }
  });
}

function rebuildQueue() {
  const oldCurrent = currentWord()?.id;
  state.queue = buildDailyQueue(cet6Words, state.progress, state.today, getDailyLimit());
  state.currentIndex = Math.max(
    0,
    oldCurrent ? state.queue.findIndex((word) => word.id === oldCurrent) : state.currentIndex,
  );
  if (state.currentIndex < 0 || state.currentIndex >= state.queue.length) {
    state.currentIndex = 0;
  }
}

function revealCard() {
  if (!currentWord()) return;
  state.revealed = true;
  els.answerPanel.hidden = false;
  els.ratingBar.hidden = false;
  els.flipButton.textContent = "选择熟悉度";
  els.flipButton.disabled = true;
}

function handleRating(event) {
  const button = event.target.closest("[data-rating]");
  if (!button) return;
  applyRating(button.dataset.rating);
}

function applyRating(rating) {
  const word = currentWord();
  if (!word) return;
  state.progress = rateWord(state.progress, word.id, rating, state.today);
  saveProgress();
  state.currentIndex += 1;
  state.revealed = false;
  renderStats();
  renderCurrentCard();
  renderWordList();
}

function renderCurrentCard() {
  const word = currentWord();
  const hasCard = Boolean(word);
  els.wordCard.hidden = !hasCard;
  els.emptyState.hidden = hasCard;
  els.ratingBar.hidden = true;
  els.answerPanel.hidden = true;
  els.flipButton.disabled = false;
  state.revealed = false;

  els.queueCount.textContent = String(Math.max(0, state.queue.length - state.currentIndex));
  if (!word) return;

  const card = state.progress.cards[word.id];
  els.cardIndex.textContent = `${state.currentIndex + 1} / ${state.queue.length}`;
  els.levelBadge.textContent = card ? `熟悉度 ${card.level}` : "新词";
  els.phonetic.textContent = word.phonetic;
  els.wordText.textContent = word.word;
  els.meaningText.textContent = word.meaning;
  els.exampleText.textContent = word.example;
  els.noteText.textContent = word.note;
  els.flipButton.textContent = "查看释义";
}

function renderStats() {
  const stats = getStats(cet6Words, state.progress, state.today);
  const mastery = stats.total ? Math.round((stats.mastered / stats.total) * 100) : 0;
  els.dueCount.textContent = String(stats.due);
  els.learnedCount.textContent = String(stats.learned);
  els.accuracyText.textContent = `${stats.accuracy}%`;
  els.totalCount.textContent = String(stats.total);
  els.masteryPercent.textContent = `${mastery}%`;
  els.masteryRing.style.strokeDashoffset = String(327 - (327 * mastery) / 100);
}

function renderWordList() {
  const query = els.searchInput.value.trim().toLowerCase();
  const filtered = cet6Words.filter((word) => {
    const haystack = `${word.word} ${word.meaning} ${word.example}`.toLowerCase();
    return haystack.includes(query);
  });

  els.wordList.innerHTML = filtered
    .map((word) => {
      const card = state.progress.cards[word.id];
      const status = card
        ? `熟悉度 ${card.level} · 下次 ${card.nextReview}`
        : "未学习";
      return `
        <article class="word-item">
          <strong>${word.word}</strong>
          <p>${word.meaning}</p>
          <span>${status}</span>
        </article>
      `;
    })
    .join("");
}

function renderQuiz() {
  const learned = cet6Words.filter((word) => state.progress.cards[word.id]);
  if (learned.length < 1) {
    els.quizPrompt.textContent = "先背几个词，再来做复习小测。";
    els.quizOptions.innerHTML = "";
    return;
  }

  const answer = learned[Math.floor(Math.random() * learned.length)];
  const choices = shuffle([
    answer,
    ...shuffle(cet6Words.filter((word) => word.id !== answer.id)).slice(0, 2),
  ]);

  els.quizPrompt.textContent = answer.word;
  els.quizOptions.innerHTML = choices
    .map(
      (word) => `
        <button data-answer="${word.id === answer.id ? "true" : "false"}">
          ${word.meaning}
        </button>
      `,
    )
    .join("");

  els.quizOptions.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      const correct = button.dataset.answer === "true";
      button.classList.add(correct ? "correct" : "wrong");
      if (!correct) {
        const right = els.quizOptions.querySelector('[data-answer="true"]');
        right?.classList.add("correct");
      }
    });
  });
}

function switchView(viewName) {
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });
  els.studyView.classList.toggle("active", viewName === "study");
  els.wordsView.classList.toggle("active", viewName === "words");
}

function activeViewIsStudy() {
  return els.studyView.classList.contains("active");
}

function speakCurrentWord() {
  const word = currentWord();
  if (!word || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(word.word);
  utterance.lang = "en-US";
  utterance.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function exportProgress() {
  const text = JSON.stringify(state.progress, null, 2);
  navigator.clipboard?.writeText(text);
  els.exportButton.textContent = "已复制";
  window.setTimeout(() => {
    els.exportButton.textContent = "导出进度";
  }, 1400);
}

function currentWord() {
  return state.queue[state.currentIndex];
}

function getDailyLimit() {
  return clamp(Number(els.dailyLimit.value) || 30, 5, 80);
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved?.version === 1 ? saved : createDefaultProgress();
  } catch {
    return createDefaultProgress();
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
