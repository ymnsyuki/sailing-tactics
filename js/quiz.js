/* クイズエンジン
 * 各章の問題ファイル (data/q_chN.js) が window.QUIZ_DATA に問題を push する。
 * 問題スキーマ:
 * {
 *   q: "問題文",
 *   choices: ["選択肢1", ...],          // 3〜5個
 *   answer: 0,                          // choices の正解インデックス
 *   explanation: "解説文",
 *   link: "chapters/ch2.html#start-line", // 関連する教科書のセクション
 *   linkLabel: "第2章 スタート戦術 §2 ラインの有利エンド",
 *   chapter: "第2章 スタート戦術"
 * }
 */
(function () {
  "use strict";

  var allQuestions = window.QUIZ_DATA || [];
  var state = {
    pool: [],          // 現在の出題プール（フィルタ適用後、シャッフル済み）
    poolIndex: 0,
    current: null,     // { question, order } order = シャッフル後の選択肢インデックス列
    answered: 0,
    correct: 0,
    filter: "all"
  };

  var els = {};

  function $(id) { return document.getElementById(id); }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function filteredQuestions() {
    if (state.filter === "all") return allQuestions;
    return allQuestions.filter(function (q) { return q.chapter === state.filter; });
  }

  function rebuildPool() {
    state.pool = shuffle(filteredQuestions());
    state.poolIndex = 0;
  }

  function nextQuestion() {
    if (state.pool.length === 0 || state.poolIndex >= state.pool.length) {
      rebuildPool();
    }
    if (state.pool.length === 0) {
      els.card.innerHTML = '<p class="quiz-empty">この章の問題はまだありません。</p>';
      return;
    }
    var q = state.pool[state.poolIndex++];
    state.current = {
      question: q,
      order: shuffle(q.choices.map(function (_, i) { return i; }))
    };
    renderQuestion();
  }

  var LABELS = ["A", "B", "C", "D", "E"];

  function renderQuestion() {
    var q = state.current.question;
    var order = state.current.order;

    var html = '';
    html += '<span class="quiz-chapter-tag">' + escapeHtml(q.chapter) + '</span>';
    html += '<p class="quiz-question">' + escapeHtml(q.q) + '</p>';
    html += '<ul class="quiz-choices">';
    order.forEach(function (origIdx, dispIdx) {
      html += '<li><button type="button" class="choice-btn" data-orig="' + origIdx + '">' +
        '<span class="choice-label">' + LABELS[dispIdx] + '</span>' +
        '<span>' + escapeHtml(q.choices[origIdx]) + '</span>' +
        '</button></li>';
    });
    html += '</ul>';
    html += '<div id="result-area"></div>';
    els.card.innerHTML = html;

    els.card.querySelectorAll(".choice-btn").forEach(function (btn) {
      btn.addEventListener("click", onAnswer);
    });
  }

  function onAnswer(ev) {
    var btn = ev.currentTarget;
    var picked = parseInt(btn.getAttribute("data-orig"), 10);
    var q = state.current.question;
    var isCorrect = picked === q.answer;

    state.answered++;
    if (isCorrect) state.correct++;
    updateScore();

    // 選択肢の見た目を確定
    els.card.querySelectorAll(".choice-btn").forEach(function (b) {
      b.disabled = true;
      var orig = parseInt(b.getAttribute("data-orig"), 10);
      if (orig === q.answer) {
        b.classList.add("correct");
      } else if (orig === picked) {
        b.classList.add("wrong");
      } else {
        b.classList.add("dimmed");
      }
    });

    // 結果パネル（答え・解説・教科書リンク）
    var panel = '';
    panel += '<div class="result-panel ' + (isCorrect ? "is-correct" : "is-wrong") + '">';
    panel += '<p class="result-verdict">' + (isCorrect ? "⭕ 正解！" : "❌ 不正解") + '</p>';
    panel += '<p class="result-answer">正解：' + escapeHtml(q.choices[q.answer]) + '</p>';
    panel += '<p class="result-explanation">' + escapeHtml(q.explanation) + '</p>';
    panel += '<div class="result-actions">';
    panel += '<button type="button" class="btn btn-primary" id="next-btn">次の問題へ ▶</button>';
    panel += '<a class="btn btn-secondary" href="' + escapeHtml(q.link) + '">📖 教科書で確認：' + escapeHtml(q.linkLabel) + '</a>';
    panel += '</div></div>';

    $("result-area").innerHTML = panel;
    $("next-btn").addEventListener("click", nextQuestion);
    $("next-btn").focus();
  }

  function updateScore() {
    els.score.innerHTML = '正解 <strong>' + state.correct + '</strong> / 出題 <strong>' + state.answered + '</strong>';
  }

  function buildChapterFilter() {
    var chapters = [];
    allQuestions.forEach(function (q) {
      if (chapters.indexOf(q.chapter) === -1) chapters.push(q.chapter);
    });
    chapters.forEach(function (ch) {
      var opt = document.createElement("option");
      opt.value = ch;
      opt.textContent = ch;
      els.filter.appendChild(opt);
    });
    els.filter.addEventListener("change", function () {
      state.filter = els.filter.value;
      rebuildPool();
      nextQuestion();
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  document.addEventListener("DOMContentLoaded", function () {
    els.card = $("quiz-card");
    els.score = $("quiz-score");
    els.filter = $("chapter-filter");
    if (!els.card) return;
    buildChapterFilter();
    updateScore();
    rebuildPool();
    nextQuestion();
  });
})();
