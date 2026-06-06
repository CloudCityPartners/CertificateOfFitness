const questions = window.PRACTICE_QUESTIONS;

const state = {
  pool: [],
  currentIndex: 0,
  selected: new Map(),
  submitted: new Set(),
  filterMissed: false,
  mode: "exam"
};

const els = {
  setupPage: document.querySelector("#setupPage"),
  testPage: document.querySelector("#testPage"),
  categorySelect: document.querySelector("#categorySelect"),
  modeSelect: document.querySelector("#modeSelect"),
  questionCountSelect: document.querySelector("#questionCountSelect"),
  startBtn: document.querySelector("#startBtn"),
  backToSetupBtn: document.querySelector("#backToSetupBtn"),
  sessionLabel: document.querySelector("#sessionLabel"),
  resetBtn: document.querySelector("#resetBtn"),
  questionNav: document.querySelector("#questionNav"),
  questionNumber: document.querySelector("#questionNumber"),
  questionCategory: document.querySelector("#questionCategory"),
  questionText: document.querySelector("#questionText"),
  answerChoices: document.querySelector("#answerChoices"),
  feedbackBox: document.querySelector("#feedbackBox"),
  prevBtn: document.querySelector("#prevBtn"),
  nextBtn: document.querySelector("#nextBtn"),
  submitBtn: document.querySelector("#submitBtn"),
  answeredCount: document.querySelector("#answeredCount"),
  scoreCount: document.querySelector("#scoreCount"),
  scorePercent: document.querySelector("#scorePercent"),
  correctStat: document.querySelector("#correctStat"),
  missedStat: document.querySelector("#missedStat"),
  remainingStat: document.querySelector("#remainingStat"),
  progressBar: document.querySelector("#progressBar"),
  reviewMissedBtn: document.querySelector("#reviewMissedBtn"),
  showAllBtn: document.querySelector("#showAllBtn"),
  insightTitle: document.querySelector("#insightTitle"),
  insightDetail: document.querySelector("#insightDetail")
};

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function shuffleQuestion(question) {
  const choices = shuffle(question.choices.map((choice, index) => ({
    choice,
    correct: index === question.answer
  })));

  return {
    ...question,
    choices: choices.map((item) => item.choice),
    answer: choices.findIndex((item) => item.correct)
  };
}

function categories() {
  return ["All P99 Topics", ...new Set(questions.map((item) => item.category))];
}

function buildCategorySelect() {
  els.categorySelect.innerHTML = categories()
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("");
}

function startTest() {
  const category = els.categorySelect.value;
  const countValue = els.questionCountSelect.value;
  const source = category === "All P99 Topics"
    ? questions
    : questions.filter((item) => item.category === category);
  const count = countValue === "all" ? source.length : Number(countValue);

  state.pool = shuffle(source)
    .slice(0, Math.min(count, source.length))
    .map(shuffleQuestion);
  state.currentIndex = 0;
  state.selected = new Map();
  state.submitted = new Set();
  state.filterMissed = false;
  state.mode = els.modeSelect.value;

  els.sessionLabel.textContent = `${category} · ${state.mode === "exam" ? "Exam" : "Study"} · ${state.pool.length} questions`;
  showPage("test");
  render();
}

function showPage(page) {
  const isTest = page === "test";
  els.setupPage.hidden = isTest;
  els.testPage.hidden = !isTest;
  document.body.classList.toggle("testing", isTest);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function currentQuestion() {
  return state.pool[state.currentIndex];
}

function visibleIndexes() {
  if (!state.filterMissed) {
    return state.pool.map((_, index) => index);
  }
  return state.pool
    .map((question, index) => ({ question, index }))
    .filter(({ question, index }) => state.submitted.has(index) && state.selected.get(index) !== question.answer)
    .map(({ index }) => index);
}

function chooseAnswer(choiceIndex) {
  if (!currentQuestion()) return;
  if (state.submitted.has(state.currentIndex) && state.mode === "exam") return;

  state.selected.set(state.currentIndex, choiceIndex);
  if (state.mode === "study") {
    const wasSubmitted = state.submitted.has(state.currentIndex);
    state.submitted.add(state.currentIndex);
    if (!wasSubmitted && choiceIndex === currentQuestion().answer) {
      setTimeout(() => launchConfettiFromChoice(choiceIndex), 80);
    }
  }
  render();
}

function submitAnswer() {
  if (!currentQuestion() || !state.selected.has(state.currentIndex)) return;
  const selected = state.selected.get(state.currentIndex);
  const isCorrect = selected === currentQuestion().answer;
  state.submitted.add(state.currentIndex);
  render();
  if (isCorrect) {
    setTimeout(() => launchConfettiFromChoice(selected), 80);
  }
}

function move(delta) {
  if (!state.pool.length) return;
  const indexes = visibleIndexes();
  const visiblePosition = indexes.indexOf(state.currentIndex);
  const nextPosition = Math.max(0, Math.min(indexes.length - 1, visiblePosition + delta));
  state.currentIndex = indexes[nextPosition] ?? state.currentIndex;
  render();
}

function stats() {
  const correct = state.pool.filter((question, index) => (
    state.submitted.has(index) && state.selected.get(index) === question.answer
  )).length;
  const answered = state.submitted.size;
  const missed = Math.max(0, answered - correct);
  const remaining = Math.max(0, state.pool.length - answered);
  const percent = answered ? Math.round((correct / answered) * 100) : 0;
  return { answered, correct, missed, remaining, percent };
}

function renderNav() {
  els.questionNav.innerHTML = "";
  state.pool.forEach((question, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(index + 1);
    button.className = index === state.currentIndex ? "active" : "";
    if (state.submitted.has(index)) {
      button.classList.add(state.selected.get(index) === question.answer ? "correct" : "incorrect");
    }
    button.addEventListener("click", () => {
      state.currentIndex = index;
      state.filterMissed = false;
      render();
    });
    els.questionNav.append(button);
  });
}

function renderQuestion() {
  const question = currentQuestion();
  els.answerChoices.innerHTML = "";

  if (!question) {
    els.questionNumber.textContent = "No questions";
    els.questionCategory.textContent = "Add practice material";
    els.questionText.textContent = "No questions are available for this selection.";
    els.feedbackBox.hidden = true;
    return;
  }

  const isSubmitted = state.submitted.has(state.currentIndex);
  const selected = state.selected.get(state.currentIndex);
  els.questionNumber.textContent = `Question ${state.currentIndex + 1} of ${state.pool.length}`;
  els.questionCategory.textContent = question.category;
  els.questionText.textContent = question.question;

  question.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.dataset.choiceIndex = String(index);
    button.innerHTML = `<span class="letter">${String.fromCharCode(65 + index)}</span><span>${choice}</span>`;
    if (selected === index) button.classList.add("selected");
    if (isSubmitted && index === question.answer) button.classList.add("correct");
    if (isSubmitted && selected === index && index !== question.answer) button.classList.add("incorrect");
    button.disabled = isSubmitted && state.mode === "exam";
    button.addEventListener("click", () => chooseAnswer(index));
    els.answerChoices.append(button);
  });

  els.feedbackBox.hidden = !isSubmitted;
  els.feedbackBox.textContent = isSubmitted ? question.explanation : "";
}

function renderStats() {
  const result = stats();
  const progress = state.pool.length ? Math.round((result.answered / state.pool.length) * 100) : 0;
  els.answeredCount.textContent = `${result.answered} answered`;
  els.scoreCount.textContent = `${result.correct} correct`;
  els.correctStat.textContent = String(result.correct);
  els.missedStat.textContent = String(result.missed);
  els.remainingStat.textContent = String(result.remaining);
  els.scorePercent.textContent = `${result.percent}%`;
  els.progressBar.style.width = `${progress}%`;
  els.reviewMissedBtn.disabled = result.missed === 0;
  els.showAllBtn.disabled = !state.filterMissed;

  if (result.answered === 0) {
    els.insightTitle.textContent = "Practice in progress";
    els.insightDetail.textContent = "Answer questions to generate an exam insight";
  } else if (result.percent >= 70) {
    els.insightTitle.textContent = "On passing pace";
    els.insightDetail.textContent = `${result.percent}% across ${result.answered} answered question${result.answered === 1 ? "" : "s"}`;
  } else {
    els.insightTitle.textContent = "Review recommended";
    els.insightDetail.textContent = `${70 - result.percent} points below the P-99 passing target`;
  }
}

function renderButtons() {
  const indexes = visibleIndexes();
  const position = indexes.indexOf(state.currentIndex);
  els.prevBtn.disabled = position <= 0;
  els.nextBtn.disabled = position === indexes.length - 1 || position === -1;
  els.submitBtn.disabled = !state.selected.has(state.currentIndex) || state.submitted.has(state.currentIndex);
  els.submitBtn.textContent = state.mode === "study" ? "Answered" : "Submit Answer";
}

function render() {
  renderNav();
  renderQuestion();
  renderStats();
  renderButtons();
}

function launchConfettiFromChoice(choiceIndex) {
  const choice = els.answerChoices.querySelector(`[data-choice-index="${choiceIndex}"]`);
  if (!choice) return;

  const rect = choice.getBoundingClientRect();
  const originX = rect.left + rect.width * 0.5;
  const originY = rect.top + rect.height * 0.5;
  const colors = ["#ffb06b", "#78a9ff", "#9d7bff", "#60d394", "#f7f8fb", "#ffd166"];

  if (typeof window.confetti === "function") {
    const origin = {
      x: originX / window.innerWidth,
      y: originY / window.innerHeight
    };

    window.confetti({
      particleCount: 96,
      spread: 72,
      startVelocity: 42,
      scalar: 0.95,
      ticks: 180,
      origin,
      colors
    });

    window.confetti({
      particleCount: 48,
      angle: 75,
      spread: 52,
      startVelocity: 32,
      scalar: 0.78,
      ticks: 150,
      origin,
      colors
    });

    window.confetti({
      particleCount: 48,
      angle: 105,
      spread: 52,
      startVelocity: 32,
      scalar: 0.78,
      ticks: 150,
      origin,
      colors
    });
  }

  const burst = document.createElement("span");
  burst.className = "confetti-burst";
  burst.style.left = `${originX}px`;
  burst.style.top = `${originY}px`;
  document.body.append(burst);
  burst.addEventListener("animationend", () => burst.remove(), { once: true });

  for (let i = 0; i < 76; i += 1) {
    const particle = document.createElement("span");
    const angle = (-150 + Math.random() * 300) * (Math.PI / 180);
    const distance = 110 + Math.random() * 230;
    const driftX = Math.cos(angle) * distance;
    const driftY = Math.sin(angle) * distance - 70;
    const size = 7 + Math.random() * 8;

    particle.className = "confetti-particle";
    particle.style.left = `${originX}px`;
    particle.style.top = `${originY}px`;
    particle.style.width = `${size}px`;
    particle.style.height = `${size * (0.6 + Math.random())}px`;
    particle.style.background = colors[i % colors.length];
    particle.style.color = colors[i % colors.length];
    particle.style.setProperty("--x", `${driftX}px`);
    particle.style.setProperty("--y", `${driftY}px`);
    particle.style.setProperty("--r", `${Math.random() * 540 - 270}deg`);
    particle.style.animationDelay = `${Math.random() * 80}ms`;
    document.body.append(particle);
    particle.addEventListener("animationend", () => particle.remove(), { once: true });
  }
}

els.startBtn.addEventListener("click", startTest);
els.backToSetupBtn.addEventListener("click", () => showPage("setup"));
els.resetBtn.addEventListener("click", startTest);
els.submitBtn.addEventListener("click", submitAnswer);
els.prevBtn.addEventListener("click", () => move(-1));
els.nextBtn.addEventListener("click", () => move(1));
els.reviewMissedBtn.addEventListener("click", () => {
  const missed = state.pool
    .map((question, index) => ({ question, index }))
    .filter(({ question, index }) => state.submitted.has(index) && state.selected.get(index) !== question.answer)
    .map(({ index }) => index);
  state.filterMissed = true;
  state.currentIndex = missed[0] ?? state.currentIndex;
  render();
});
els.showAllBtn.addEventListener("click", () => {
  state.filterMissed = false;
  render();
});

buildCategorySelect();
showPage("setup");
