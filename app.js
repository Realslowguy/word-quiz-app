const STORAGE_KEY = "wordQuizApp.v1";
const TODAY_KEY = new Date().toISOString().slice(0, 10);
const BUNDLED_WORDS_VERSION = "2026-07-08-pronunciation";

const starterWords = [
  ["apple", "사과", "과일"],
  ["banana", "바나나", "과일"],
  ["grape", "포도", "과일"],
  ["orange", "오렌지", "과일"],
  ["peach", "복숭아", "과일"],
  ["pineapple", "파인애플", "과일"],
  ["plum", "자두", "과일"],
  ["book", "책", "기초"],
  ["family", "가족", "기초"],
  ["friend", "친구", "기초"],
  ["important", "중요한", "기초"],
  ["morning", "아침", "기초"],
  ["practice", "연습하다", "기초"],
  ["remember", "기억하다", "기초"],
  ["school", "학교", "기초"],
  ["water", "물", "기초"],
  ["due", "만기가 된, ~을 하기로 되어 있는", "사진"],
  ["examine", "조사하다, 검진하다, 시험하다", "사진"],
  ["investigate", "조사하다, 수사하다", "사진"],
  ["material", "재료, 자료, 물질, 물질의, 육체적인", "사진"],
  ["medical", "의학의, 의료의", "사진"],
  ["research", "연구하다, 연구, 조사", "사진"],
  ["contain", "포함하다, 억누르다", "사진"],
  ["involve", "포함하다, 관련시키다", "사진"],
  ["concentrate", "집중하다, 전력을 기울이다", "사진"],
  ["disturb", "방해하다, 어지럽히다", "사진"],
  ["balance", "균형, 잔액, 저울", "사진"],
  ["depend", "의존하다", "사진"]
];

const pronunciationGuide = {
  apple: "/ˈæpəl/ · 애플",
  banana: "/bəˈnænə/ · 버내너",
  grape: "/ɡreɪp/ · 그레이프",
  orange: "/ˈɔːrɪndʒ/ · 오렌지",
  peach: "/piːtʃ/ · 피치",
  pineapple: "/ˈpaɪnˌæpəl/ · 파인애플",
  plum: "/plʌm/ · 플럼",
  book: "/bʊk/ · 북",
  family: "/ˈfæməli/ · 패밀리",
  friend: "/frend/ · 프렌드",
  important: "/ɪmˈpɔːrtənt/ · 임포턴트",
  morning: "/ˈmɔːrnɪŋ/ · 모닝",
  practice: "/ˈpræktɪs/ · 프랙티스",
  remember: "/rɪˈmembər/ · 리멤버",
  school: "/skuːl/ · 스쿨",
  water: "/ˈwɔːtər/ · 워터",
  due: "/duː/ · 듀",
  examine: "/ɪɡˈzæmɪn/ · 이그재민",
  investigate: "/ɪnˈvestɪɡeɪt/ · 인베스티게이트",
  material: "/məˈtɪriəl/ · 머티리얼",
  medical: "/ˈmedɪkəl/ · 메디컬",
  research: "/rɪˈsɜːrtʃ/ · 리서치",
  contain: "/kənˈteɪn/ · 컨테인",
  involve: "/ɪnˈvɑːlv/ · 인볼브",
  concentrate: "/ˈkɑːnsəntreɪt/ · 콘센트레이트",
  disturb: "/dɪˈstɜːrb/ · 디스터브",
  balance: "/ˈbæləns/ · 밸런스",
  depend: "/dɪˈpend/ · 디펜드"
};

let state = loadState();
let currentQuestion = null;
let locked = false;
let dailySession = null;
let parsedCandidates = [];
let selectedDailyCount = Number(state.settings?.dailyQuestionCount || 10);
let autoAdvanceTimer = null;
syncBundledStarterWords();

const el = {
  tabs: document.querySelectorAll(".tab"),
  views: document.querySelectorAll(".view"),
  todayScore: document.querySelector("#todayScore"),
  wordCount: document.querySelector("#wordCount"),
  todayCount: document.querySelector("#todayCount"),
  streakCount: document.querySelector("#streakCount"),
  reviewCount: document.querySelector("#reviewCount"),
  weakWords: document.querySelector("#weakWords"),
  quizModeLabel: document.querySelector("#quizModeLabel"),
  questionWord: document.querySelector("#questionWord"),
  questionSub: document.querySelector("#questionSub"),
  choices: document.querySelector("#choices"),
  feedback: document.querySelector("#answerFeedback"),
  nextBtn: document.querySelector("#nextBtn"),
  dailyBtn: document.querySelector("#dailyBtn"),
  lengthBtns: document.querySelectorAll(".length-btn"),
  speakBtn: document.querySelector("#speakBtn"),
  wordForm: document.querySelector("#wordForm"),
  englishInput: document.querySelector("#englishInput"),
  meaningInput: document.querySelector("#meaningInput"),
  chapterInput: document.querySelector("#chapterInput"),
  searchInput: document.querySelector("#searchInput"),
  sortSelect: document.querySelector("#sortSelect"),
  wordList: document.querySelector("#wordList"),
  exportTxtBtn: document.querySelector("#exportTxtBtn"),
  exportExcelBtn: document.querySelector("#exportExcelBtn"),
  exportStatus: document.querySelector("#exportStatus"),
  importFile: document.querySelector("#importFile"),
  photoInput: document.querySelector("#photoInput"),
  photoPreview: document.querySelector("#photoPreview"),
  ocrStatus: document.querySelector("#ocrStatus"),
  ocrText: document.querySelector("#ocrText"),
  parseTextBtn: document.querySelector("#parseTextBtn"),
  addParsedBtn: document.querySelector("#addParsedBtn"),
  parsedList: document.querySelector("#parsedList"),
  totalAttempts: document.querySelector("#totalAttempts"),
  overallRate: document.querySelector("#overallRate"),
  dailyResult: document.querySelector("#dailyResult"),
  historyList: document.querySelector("#historyList"),
  resetStatsBtn: document.querySelector("#resetStatsBtn")
};

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  const now = Date.now();
  return {
    words: starterWords.map(([english, meaning, chapter], index) => ({
      id: crypto.randomUUID(),
      english,
      meaning,
      chapter,
      pronunciation: getPronunciation(english),
      addedAt: now - index,
      attempts: 0,
      correct: 0,
      wrong: 0,
      lastSeen: null
    })),
    history: [],
    settings: {
      dailyQuestionCount: 10
    }
  };
}

function saveState() {
  state.settings = state.settings || {};
  state.settings.dailyQuestionCount = selectedDailyCount;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function syncBundledStarterWords() {
  state.settings = state.settings || {};
  if (state.settings.bundledWordsVersion === BUNDLED_WORDS_VERSION) return;

  const now = Date.now();
  let changed = false;
  starterWords.forEach(([english, meaning, chapter], index) => {
    const existing = state.words.find((word) => word.english.toLowerCase() === english.toLowerCase());
    const pronunciation = getPronunciation(english);
    if (existing) {
      if (existing.meaning !== meaning || existing.chapter !== chapter || existing.pronunciation !== pronunciation) {
        existing.meaning = meaning;
        existing.chapter = chapter;
        existing.pronunciation = pronunciation;
        changed = true;
      }
      return;
    }

    state.words.push({
      id: crypto.randomUUID(),
      english,
      meaning,
      chapter,
      pronunciation,
      addedAt: now - index,
      attempts: 0,
      correct: 0,
      wrong: 0,
      lastSeen: null
    });
    changed = true;
  });

  state.settings.bundledWordsVersion = BUNDLED_WORDS_VERSION;
  if (changed) saveState();
}

function getPronunciation(english) {
  return pronunciationGuide[normalize(english).toLowerCase()] || "";
}

function questionPronunciation(word) {
  return word.pronunciation || getPronunciation(word.english) || "▶ 버튼으로 발음을 들어보세요";
}

function normalize(value) {
  return String(value || "").trim();
}

function todayStats() {
  const today = state.history.filter((item) => item.date === TODAY_KEY);
  const attempts = today.reduce((sum, item) => sum + item.total, 0);
  const correct = today.reduce((sum, item) => sum + item.correct, 0);
  return { attempts, correct, rate: attempts ? Math.round((correct / attempts) * 100) : 0 };
}

function allStats() {
  const attempts = state.words.reduce((sum, word) => sum + word.attempts, 0);
  const correct = state.words.reduce((sum, word) => sum + word.correct, 0);
  return { attempts, correct, rate: attempts ? Math.round((correct / attempts) * 100) : 0 };
}

function streakDays() {
  const dates = [...new Set(state.history.filter((item) => item.total > 0).map((item) => item.date))].sort().reverse();
  let streak = 0;
  const cursor = new Date(`${TODAY_KEY}T00:00:00`);
  for (const date of dates) {
    const expected = cursor.toISOString().slice(0, 10);
    if (date === expected) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (date < expected) {
      break;
    }
  }
  return streak;
}

function dueWords() {
  return state.words.filter((word) => word.wrong > 0 || word.attempts === 0);
}

function renderSummary() {
  state.settings = state.settings || {};
  const today = todayStats();
  const overall = allStats();
  const weak = [...state.words]
    .filter((word) => word.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || a.correct - b.correct)
    .slice(0, 5);

  el.todayScore.textContent = `${today.rate}%`;
  el.wordCount.textContent = state.words.length;
  el.todayCount.textContent = today.attempts;
  el.streakCount.textContent = `${streakDays()}일`;
  el.reviewCount.textContent = dueWords().length;
  el.totalAttempts.textContent = overall.attempts;
  el.overallRate.textContent = `${overall.rate}%`;
  el.dailyResult.textContent = today.attempts ? `${today.correct}/${today.attempts}` : "아직";

  el.weakWords.innerHTML = "";
  if (!weak.length) {
    el.weakWords.innerHTML = `<li>아직 틀린 단어가 없습니다.</li>`;
  } else {
    weak.forEach((word) => {
      const li = document.createElement("li");
      li.textContent = `${word.english} · ${word.meaning} · 오답 ${word.wrong}`;
      el.weakWords.append(li);
    });
  }

  renderHistory();
  renderQuizLength();
}

function renderQuizLength() {
  el.lengthBtns.forEach((button) => {
    const count = Number(button.dataset.count);
    button.classList.toggle("active", count === selectedDailyCount);
    button.disabled = Boolean(dailySession);
  });
}

function renderHistory() {
  const recent = [...state.history].reverse().slice(0, 14);
  el.historyList.innerHTML = "";
  if (!recent.length) {
    el.historyList.innerHTML = `<div class="empty">아직 시험 기록이 없습니다.</div>`;
    return;
  }

  recent.forEach((item) => {
    const div = document.createElement("div");
    div.className = "history-item";
    const rate = item.total ? Math.round((item.correct / item.total) * 100) : 0;
    div.innerHTML = `<strong>${item.date}</strong><span>${item.correct}/${item.total} · ${rate}%</span>`;
    el.historyList.append(div);
  });
}

function renderWords() {
  const query = normalize(el.searchInput.value).toLowerCase();
  const sorted = [...state.words].filter((word) => {
    const text = `${word.english} ${word.meaning} ${word.chapter}`.toLowerCase();
    return !query || text.includes(query);
  });

  if (el.sortSelect.value === "weak") {
    sorted.sort((a, b) => b.wrong - a.wrong || b.attempts - a.attempts);
  } else if (el.sortSelect.value === "alpha") {
    sorted.sort((a, b) => a.english.localeCompare(b.english));
  } else {
    sorted.sort((a, b) => b.addedAt - a.addedAt);
  }

  el.wordList.innerHTML = "";
  if (!sorted.length) {
    el.wordList.innerHTML = `<div class="empty">표시할 단어가 없습니다.</div>`;
    return;
  }

  sorted.forEach((word) => {
    const item = document.querySelector("#wordItemTemplate").content.firstElementChild.cloneNode(true);
    item.querySelector(".word-text").textContent = word.english;
    item.querySelector(".meaning-text").textContent = word.meaning;
    item.querySelector(".word-meta").textContent = `${word.chapter || "기본"} · 정답 ${word.correct} · 오답 ${word.wrong}`;
    item.querySelector(".delete-btn").addEventListener("click", () => {
      state.words = state.words.filter((target) => target.id !== word.id);
      saveState();
      renderAll();
      makeQuestion();
    });
    el.wordList.append(item);
  });
}

function addWord(english, meaning, chapter = "기본") {
  english = normalize(english);
  meaning = normalize(meaning);
  chapter = normalize(chapter) || "기본";
  if (!english || !meaning) return false;
  const pronunciation = getPronunciation(english);

  const existing = state.words.find((word) => word.english.toLowerCase() === english.toLowerCase());
  if (existing) {
    existing.meaning = meaning;
    existing.chapter = chapter;
    if (pronunciation) existing.pronunciation = pronunciation;
    existing.addedAt = Date.now();
  } else {
    state.words.push({
      id: crypto.randomUUID(),
      english,
      meaning,
      chapter,
      pronunciation,
      addedAt: Date.now(),
      attempts: 0,
      correct: 0,
      wrong: 0,
      lastSeen: null
    });
  }
  saveState();
  return true;
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function weightedWordPool() {
  return [...state.words].sort((a, b) => {
    const aScore = (a.wrong + 1) / (a.correct + 1) + (a.attempts === 0 ? 2 : 0);
    const bScore = (b.wrong + 1) / (b.correct + 1) + (b.attempts === 0 ? 2 : 0);
    return bScore - aScore;
  });
}

function makeQuestion(word = null) {
  if (state.words.length < 4) {
    el.questionWord.textContent = "단어 4개 필요";
    el.questionSub.textContent = "객관식 문제를 만들려면 단어를 최소 4개 등록하세요.";
    el.choices.innerHTML = "";
    el.feedback.textContent = "";
    return;
  }

  locked = false;
  el.feedback.textContent = "";
  el.feedback.className = "feedback";
  const source = word || shuffle(weightedWordPool().slice(0, Math.max(4, Math.ceil(state.words.length * 0.45))))[0];
  const wrongChoices = shuffle(state.words.filter((item) => item.id !== source.id)).slice(0, 3);
  const choices = shuffle([source, ...wrongChoices]);
  currentQuestion = { source, choices };

  el.quizModeLabel.textContent = dailySession ? `오늘 시험 ${dailySession.index + 1}/${dailySession.queue.length}` : "복습 퀴즈";
  el.questionWord.textContent = source.english;
  el.questionSub.textContent = questionPronunciation(source);
  el.choices.innerHTML = "";

  choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.className = "choice";
    button.type = "button";
    button.innerHTML = `<span class="num">${index + 1}</span>${escapeHtml(choice.meaning)}`;
    button.addEventListener("click", () => answer(choice, button));
    el.choices.append(button);
  });
}

function answer(choice, button) {
  if (locked || !currentQuestion) return;
  locked = true;

  const correct = choice.id === currentQuestion.source.id;
  currentQuestion.source.attempts += 1;
  currentQuestion.source.lastSeen = Date.now();

  if (correct) {
    currentQuestion.source.correct += 1;
    button.classList.add("correct");
    el.feedback.textContent = "정답입니다.";
    el.feedback.className = "feedback good";
  } else {
    currentQuestion.source.wrong += 1;
    button.classList.add("wrong");
    [...el.choices.children].forEach((child, index) => {
      if (currentQuestion.choices[index].id === currentQuestion.source.id) {
        child.classList.add("correct");
      }
    });
    el.feedback.textContent = `정답은 ${currentQuestion.source.meaning} 입니다.`;
    el.feedback.className = "feedback bad";
  }

  if (dailySession) {
    dailySession.total += 1;
    if (correct) dailySession.correct += 1;
  }

  saveState();
  renderAll();

  if (dailySession) {
    scheduleAutoAdvance();
  }
}

function nextQuestion() {
  clearAutoAdvance();
  if (dailySession) {
    dailySession.index += 1;
    if (dailySession.index >= dailySession.queue.length) {
      finishDailySession();
      return;
    }
    makeQuestion(dailySession.queue[dailySession.index]);
    return;
  }
  makeQuestion();
}

function scheduleAutoAdvance() {
  clearAutoAdvance();
  autoAdvanceTimer = setTimeout(() => {
    autoAdvanceTimer = null;
    nextQuestion();
  }, 800);
}

function clearAutoAdvance() {
  if (!autoAdvanceTimer) return;
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = null;
}

function startDailySession() {
  if (state.words.length < 4) {
    alert("단어를 4개 이상 등록하면 오늘 시험을 시작할 수 있습니다.");
    return;
  }
  const requestedCount = Math.min(selectedDailyCount, state.words.length);
  const due = dueWords();
  const firstPool = due.length >= requestedCount ? shuffle(due) : shuffle(due);
  const extraPool = shuffle(state.words.filter((word) => !firstPool.some((item) => item.id === word.id)));
  const pool = [...firstPool, ...extraPool].slice(0, requestedCount);
  dailySession = { queue: pool, index: 0, correct: 0, total: 0 };
  el.dailyBtn.textContent = "시험 진행 중";
  el.dailyBtn.disabled = true;
  renderQuizLength();
  makeQuestion(dailySession.queue[0]);
}

function finishDailySession() {
  clearAutoAdvance();
  const result = {
    date: TODAY_KEY,
    total: dailySession.total,
    correct: dailySession.correct,
    createdAt: Date.now()
  };
  state.history.push(result);
  dailySession = null;
  el.dailyBtn.textContent = "오늘 시험 시작";
  el.dailyBtn.disabled = false;
  saveState();
  renderAll();
  el.quizModeLabel.textContent = "오늘 시험 완료";
  el.questionWord.textContent = `${result.correct}/${result.total}`;
  el.questionSub.textContent = `정답률 ${Math.round((result.correct / result.total) * 100)}%`;
  el.choices.innerHTML = "";
  el.feedback.textContent = "수고했어요. 틀린 단어는 다음 복습에 더 자주 나옵니다.";
  el.feedback.className = "feedback good";
  renderQuizLength();
}

function speakCurrentWord() {
  if (!currentQuestion || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(currentQuestion.source.english);
  utterance.lang = "en-US";
  utterance.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function parseLines(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const candidates = [];
  for (const line of lines) {
    const cleaned = line.replace(/^\d+[\).\s-]+/, "").replace(/\s{2,}/g, " ");

    const spaceSeparated = cleaned.match(/^([A-Za-z][A-Za-z' -]*[A-Za-z])\s+(.+)$/);
    if (spaceSeparated) {
      candidates.push({
        english: spaceSeparated[1].trim(),
        meaning: cleanMeaning(spaceSeparated[2]),
        chapter: "사진"
      });
      continue;
    }

    const parts = cleaned.split(/\t|\|| - | – | : |：|,/).map((part) => part.trim()).filter(Boolean);
    if (parts.length >= 2 && /[A-Za-z]/.test(parts[0])) {
      candidates.push({
        english: parts[0].replace(/[^A-Za-z' -]/g, "").trim(),
        meaning: cleanMeaning(parts.slice(1).join(", ")),
        chapter: "사진"
      });
    }
  }
  return candidates.filter((item) => item.english && item.meaning);
}

function cleanMeaning(value) {
  return normalize(value).replace(/^[-–—:：,|]\s*/, "");
}

function renderParsed() {
  el.parsedList.innerHTML = "";
  if (!parsedCandidates.length) {
    el.parsedList.innerHTML = `<div class="empty">아직 단어 후보가 없습니다.</div>`;
    return;
  }

  parsedCandidates.forEach((candidate, index) => {
    const item = document.createElement("div");
    item.className = "parsed-item";
    item.innerHTML = `
      <input aria-label="영어 단어" value="${escapeAttr(candidate.english)}">
      <input aria-label="뜻" value="${escapeAttr(candidate.meaning)}">
      <button class="secondary-btn compact" type="button">추가</button>
    `;
    const [englishInput, meaningInput] = item.querySelectorAll("input");
    item.querySelector("button").addEventListener("click", () => {
      if (addWord(englishInput.value, meaningInput.value, "사진")) {
        parsedCandidates.splice(index, 1);
        renderParsed();
        renderAll();
      }
    });
    el.parsedList.append(item);
  });
}

async function recognizeImage(file) {
  const url = URL.createObjectURL(file);
  el.photoPreview.src = url;
  el.photoPreview.style.display = "block";
  el.ocrStatus.textContent = "OCR 준비 중입니다.";

  try {
    await ensureTesseract();
    el.ocrStatus.textContent = "사진에서 글자를 읽는 중입니다.";
    const result = await Tesseract.recognize(file, "eng+kor", {
      logger(message) {
        if (message.status === "recognizing text") {
          el.ocrStatus.textContent = `글자 인식 중 ${Math.round(message.progress * 100)}%`;
        }
      }
    });
    el.ocrText.value = result.data.text.trim();
    el.ocrStatus.textContent = "인식 완료. 아래 텍스트를 확인한 뒤 후보를 만드세요.";
  } catch (error) {
    console.error(error);
    el.ocrStatus.textContent = "자동 인식이 되지 않았습니다. 사진 속 단어를 아래 칸에 붙여넣거나 직접 입력하세요.";
  }
}

function ensureTesseract() {
  if (window.Tesseract) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

function parseImportedText(text, fileName = "") {
  const lowerName = fileName.toLowerCase();
  if (fileName.toLowerCase().endsWith(".json")) {
    const parsed = JSON.parse(text);
    const words = Array.isArray(parsed) ? parsed : parsed.words;
    return words.map((word) => ({
      english: word.english || word.word || word.Word,
      meaning: word.meaning || word.korean || word["Meaning (Korean)"],
      chapter: word.chapter || word.Chapter || "가져오기"
    }));
  }

  if (lowerName.endsWith(".xls") || lowerName.endsWith(".html") || /<table[\s>]/i.test(text)) {
    if (isExcelFramesetFile(text)) {
      return [];
    }
    const tableRows = parseHtmlTableRows(text);
    const tableWords = rowsToImportedWords(tableRows, "엑셀");
    return tableWords;
  }

  const delimiter = text.includes("\t") ? "\t" : ",";
  const rows = parseDelimited(text, delimiter);
  const importedWords = rowsToImportedWords(rows, "가져오기");
  if (importedWords.length) return importedWords;

  return parseLines(text);
}

async function readImportFileText(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  if (!looksBrokenEncoding(utf8)) {
    return { text: utf8, encoding: "UTF-8" };
  }

  const candidates = ["euc-kr", "ks_c_5601-1987"].map((encoding) => {
    try {
      const text = new TextDecoder(encoding).decode(bytes);
      return { text, encoding, score: encodingScore(text) };
    } catch {
      return null;
    }
  }).filter(Boolean);

  candidates.push({ text: utf8, encoding: "UTF-8", score: encodingScore(utf8) });
  candidates.sort((a, b) => a.score - b.score);
  return { text: candidates[0].text, encoding: candidates[0].encoding.toUpperCase() };
}

function looksBrokenEncoding(text) {
  return encodingScore(text) >= 10;
}

function encodingScore(text) {
  const replacements = (text.match(/\uFFFD/g) || []).length;
  const koreanChars = (text.match(/[가-힣]/g) || []).length;
  return replacements * 10 - Math.min(koreanChars, 20);
}

function isExcelFramesetFile(text) {
  return /Excel Workbook Frameset/i.test(text) || /WorksheetSource\s+HRef=/i.test(text) || /<frameset[\s>]/i.test(text);
}

function rowsToImportedWords(rows, defaultChapter) {
  const header = rows[0]?.map((cell) => cell.trim().toLowerCase()) || [];
  const englishIndex = header.findIndex((cell) => ["word", "english", "vocabulary", "영어", "단어"].includes(cell));
  const meaningIndex = header.findIndex((cell) => cell.includes("meaning") || cell.includes("korean") || cell === "뜻" || cell === "한국어");
  const chapterIndex = header.findIndex((cell) => ["chapter", "group", "deck", "묶음"].includes(cell));

  if (englishIndex >= 0 && meaningIndex >= 0) {
    return rows.slice(1).map((row) => ({
      english: row[englishIndex],
      meaning: row[meaningIndex],
      chapter: chapterIndex >= 0 ? row[chapterIndex] : defaultChapter
    })).filter((word) => normalize(word.english) && normalize(word.meaning));
  }

  return [];
}

function parseHtmlTableRows(text) {
  const doc = new DOMParser().parseFromString(text, "text/html");
  return [...doc.querySelectorAll("tr")]
    .map((row) => [...row.querySelectorAll("th,td")].map((cell) => cell.textContent.trim()))
    .filter((row) => row.some(Boolean));
}

function parseDelimited(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function sortedWordsForPrint() {
  return [...state.words].sort((a, b) => {
    const chapterCompare = String(a.chapter || "기본").localeCompare(String(b.chapter || "기본"), "ko");
    return chapterCompare || a.english.localeCompare(b.english);
  });
}

function exportWordsAsText() {
  const words = sortedWordsForPrint();
  const lines = [
    "단어장",
    `출력일: ${TODAY_KEY}`,
    `총 ${words.length}개`,
    ""
  ];
  let currentChapter = "";

  words.forEach((word, index) => {
    const chapter = word.chapter || "기본";
    if (chapter !== currentChapter) {
      currentChapter = chapter;
      lines.push(`[${chapter}]`);
    }
    lines.push(`${index + 1}. ${word.english} - ${word.meaning}`);
  });

  downloadBlob(`word-quiz-${TODAY_KEY}.txt`, `\ufeff${lines.join("\r\n")}`, "text/plain;charset=utf-8");
  showExportStatus("텍스트 파일을 다운로드했습니다. Windows 다운로드 폴더를 확인하세요.");
}

function exportWordsAsExcel() {
  const header = ["번호", "영어", "뜻", "묶음", "풀이", "정답", "오답"];
  const rows = sortedWordsForPrint().map((word, index) => [
    index + 1,
    word.english,
    word.meaning,
    word.chapter,
    word.attempts,
    word.correct,
    word.wrong
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
  downloadBlob(`word-quiz-${TODAY_KEY}-excel.csv`, `\ufeff${csv}`, "text/csv;charset=utf-8");
  showExportStatus("엑셀용 CSV를 다운로드했습니다. 이 CSV를 수정한 뒤 그대로 가져오기 하세요.");
}

function downloadBlob(fileName, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showExportStatus(message) {
  el.exportStatus.textContent = message;
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("\n", " ");
}

function renderAll() {
  renderSummary();
  renderWords();
}

function cleanSpreadsheetImportJunk() {
  const junkWords = new Set(["frameset rows", "var", "function", "with", "for", "else if", "return"]);
  const before = state.words.length;
  state.words = state.words.filter((word) => !isSpreadsheetImportJunk(word, junkWords));
  const removed = before - state.words.length;
  if (removed) {
    saveState();
    showExportStatus(`엑셀 내부 코드로 잘못 들어간 항목 ${removed}개를 정리했습니다.`);
  }
}

function isSpreadsheetImportJunk(word, junkWords) {
  const english = normalize(word.english).toLowerCase();
  const meaning = normalize(word.meaning);
  const chapter = normalize(word.chapter);
  if (!["사진", "엑셀", "가져오기"].includes(chapter)) return false;
  if (!junkWords.has(english)) return false;
  return /frames\[|fn[A-Z]|frameborder|framespacing|document\.|window\.|returnValue|i\+\+|^false;?$|^true;?$|<frame|<\/|^\(.+\)\s*\{?/i.test(meaning);
}

function bindEvents() {
  el.tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      el.tabs.forEach((item) => item.classList.toggle("active", item === tab));
      el.views.forEach((view) => view.classList.toggle("active", view.id === tab.dataset.view));
    });
  });

  el.wordForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addWord(el.englishInput.value, el.meaningInput.value, el.chapterInput.value);
    el.wordForm.reset();
    renderAll();
    makeQuestion();
  });

  el.searchInput.addEventListener("input", renderWords);
  el.sortSelect.addEventListener("change", renderWords);
  el.nextBtn.addEventListener("click", nextQuestion);
  el.dailyBtn.addEventListener("click", startDailySession);
  el.lengthBtns.forEach((button) => {
    button.addEventListener("click", () => {
      if (dailySession) return;
      selectedDailyCount = Number(button.dataset.count);
      saveState();
      renderQuizLength();
    });
  });
  el.speakBtn.addEventListener("click", speakCurrentWord);
  el.exportTxtBtn.addEventListener("click", exportWordsAsText);
  el.exportExcelBtn.addEventListener("click", exportWordsAsExcel);

  el.importFile.addEventListener("change", async () => {
    const file = el.importFile.files[0];
    if (!file) return;
    const { text, encoding } = await readImportFileText(file);
    const imported = parseImportedText(text, file.name);
    let count = 0;
    imported.forEach((word) => {
      if (addWord(word.english, word.meaning, word.chapter)) count += 1;
    });
    if (!imported.length && isExcelFramesetFile(text)) {
      alert("이 .xls 파일은 엑셀이 만든 웹페이지 묶음 형식이라 단어 표가 메인 파일 안에 없습니다. 앱의 '엑셀용 CSV'로 다시 다운로드한 파일을 수정해서 가져오기 해주세요.");
    } else {
      alert(`${count}개 단어를 가져왔습니다.`);
      showExportStatus(`${encoding} 형식으로 파일을 읽어왔습니다.`);
    }
    el.importFile.value = "";
    renderAll();
    makeQuestion();
  });

  el.photoInput.addEventListener("change", () => {
    const file = el.photoInput.files[0];
    if (file) recognizeImage(file);
  });

  el.parseTextBtn.addEventListener("click", () => {
    parsedCandidates = parseLines(el.ocrText.value);
    renderParsed();
  });

  el.addParsedBtn.addEventListener("click", () => {
    let count = 0;
    parsedCandidates.forEach((word) => {
      if (addWord(word.english, word.meaning, word.chapter)) count += 1;
    });
    parsedCandidates = [];
    renderParsed();
    renderAll();
    makeQuestion();
    alert(`${count}개 단어를 추가했습니다.`);
  });

  el.resetStatsBtn.addEventListener("click", () => {
    if (!confirm("풀이 기록과 정오답 횟수를 초기화할까요? 단어 목록은 유지됩니다.")) return;
    state.history = [];
    state.words.forEach((word) => {
      word.attempts = 0;
      word.correct = 0;
      word.wrong = 0;
      word.lastSeen = null;
    });
    saveState();
    renderAll();
    makeQuestion();
  });

  document.addEventListener("keydown", (event) => {
    const index = Number(event.key) - 1;
    if (index >= 0 && index < 4 && el.views[0].classList.contains("active")) {
      const choice = el.choices.children[index];
      if (choice) choice.click();
    }
    if (event.key === "Enter" && locked && el.views[0].classList.contains("active")) {
      nextQuestion();
    }
  });
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

bindEvents();
renderParsed();
cleanSpreadsheetImportJunk();
renderAll();
makeQuestion();
