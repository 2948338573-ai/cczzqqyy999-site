const REVIEW_INTERVALS = {
  forgot: 0,
  vague: 1,
  known: [1, 2, 4, 7, 15, 30],
};

export function createDefaultProgress() {
  return {
    version: 1,
    startedAt: null,
    streak: 0,
    lastStudyDate: null,
    cards: {},
    history: [],
  };
}

export function buildDailyQueue(words, progress, today, newLimit = 30) {
  const cards = progress.cards || {};
  const due = words.filter((word) => {
    const card = cards[word.id];
    return card && card.nextReview <= today;
  });
  const fresh = words
    .filter((word) => !cards[word.id])
    .slice(0, newLimit);

  return [...due, ...fresh];
}

export function rateWord(progress, wordId, rating, today) {
  const next = structuredClone(progress);
  const current = next.cards[wordId] || {
    level: 0,
    seen: 0,
    correct: 0,
    wrong: 0,
    lastSeen: null,
    nextReview: today,
  };

  const level = getNextLevel(current.level, rating);
  const intervalDays = getIntervalDays(level, rating);
  const card = {
    ...current,
    level,
    seen: current.seen + 1,
    correct: current.correct + (rating === "known" ? 1 : 0),
    wrong: current.wrong + (rating === "forgot" ? 1 : 0),
    lastSeen: today,
    nextReview: addDays(today, intervalDays),
  };

  next.cards[wordId] = card;
  next.startedAt ||= today;
  next.lastStudyDate = today;
  next.history = [
    ...(next.history || []),
    { wordId, rating, date: today, level },
  ].slice(-500);

  return next;
}

export function getStats(words, progress, today) {
  const cards = progress.cards || {};
  const values = Object.values(cards);
  const attempts = values.reduce((sum, card) => sum + card.seen, 0);
  const correct = values.reduce((sum, card) => sum + card.correct, 0);

  return {
    total: words.length,
    learned: values.length,
    mastered: values.filter((card) => card.level >= 5).length,
    due: values.filter((card) => card.nextReview <= today).length,
    accuracy: attempts ? Math.round((correct / attempts) * 100) : 0,
  };
}

export function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function getNextLevel(level, rating) {
  if (rating === "forgot") return 0;
  if (rating === "vague") return Math.max(1, level);
  return Math.min(level + 1, REVIEW_INTERVALS.known.length - 1);
}

function getIntervalDays(level, rating) {
  if (rating === "forgot") return REVIEW_INTERVALS.forgot;
  if (rating === "vague") return REVIEW_INTERVALS.vague;
  return REVIEW_INTERVALS.known[Math.max(0, level - 1)] ?? 30;
}

function addDays(dateString, days) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
