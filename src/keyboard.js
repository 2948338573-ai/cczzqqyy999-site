const RATING_KEYS = {
  ArrowLeft: "forgot",
  ArrowDown: "vague",
  ArrowRight: "known",
  "1": "forgot",
  "2": "vague",
  "3": "known",
};

export function getStudyShortcut({ key, revealed, isStudyView, isTyping }) {
  if (!isStudyView || isTyping) return null;
  if ((key === "Enter" || key === " ") && !revealed) {
    return { action: "reveal" };
  }
  if (revealed && RATING_KEYS[key]) {
    return { action: "rate", rating: RATING_KEYS[key] };
  }
  return null;
}

export function isTypingTarget(target) {
  const tagName = target?.tagName?.toLowerCase();
  return (
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    target?.isContentEditable === true
  );
}
