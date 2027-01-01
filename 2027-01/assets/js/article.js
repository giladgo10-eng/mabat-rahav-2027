/* דף כתבה: article.html?a=<slug> טוען את content/articles/<slug>.md.
   השדות בכותרת הקדמית מתוארים ב־content/articles/_template.md. מקורות: data/sources.js (window.SOURCES[slug]). */
(function () {
  var S = window.SITE, M = window.MABAT, esc = M.esc;
  var slug = (new URLSearchParams(location.search).get("a") || "").replace(/[^a-z0-9-]/gi, "");
  var box = document.getElementById("article");
  var draft = S.issue.status === "draft";
  var ctx = M.find(slug);

  document.getElementById("issue-meta").textContent = S.issue.month;
  if (draft) document.body.classList.add("is-draft");
  function done() { document.body.setAttribute("data-ready", "1"); }
  function notReady(msg) { box.innerHTML = "<p>" + msg + ' <a href="index.html">לדף הבית</a></p>'; done(); }
  if (!slug) { notReady("לא נבחרה כתבה."); return; }
  if (!ctx) { notReady("הכתבה לא נמצאה."); return; }

  /* חזרה לשער ולדף הבית */
  var crumbs = '<nav class="crumbs" aria-label="מיקום בגיליון"><a href="index.html">דף הבית</a> <span aria-hidden="true">›</span> ' +
    '<a href="index.html#' + esc(ctx.gate.id) + '">' + (ctx.update ? "" : "שער " + ctx.gateNo + ": ") + esc(ctx.gate.title) + "</a></nav>";

  function head(M0) {
    return '<header class="article-head">' + crumbs +
      (M0.voice ? '<span class="voice">' + esc(M0.voice) + "</span>" : "") +
      "<h1>" + esc(M0.title) + "</h1>" +
      (M0.kicker ? '<p class="kicker">' + esc(M0.kicker) + "</p>" : "") +
      (M0.by ? '<p class="by">' + esc(M0.by) + "</p>" : "") + "</header>";
  }

  function link(url, text) {
    return '<a href="' + esc(url) + '" target="_blank" rel="noopener" data-track="source_open" data-p-article="' + esc(slug) + '">' + esc(text) + "</a>";
  }

  function sourcesBlock(list) {
    list = (list || []).filter(function (s) { return draft || !s.internal; });
    if (!list.length) return "";
    return '<aside class="sources" aria-labelledby="h-src"><h2 id="h-src">מקורות ולהעמקה</h2><ul>' + list.map(function (s) {
      var tag = s.internal ? '<span class="src-tag src-internal">פנימי – לא לפרסום</span>'
        : '<span class="src-tag src-' + (s.status === "פורסם" ? "pub" : s.status === "טעון אימות" ? "check" : "bg") + '">' + esc(s.status) + "</span>";
      return '<li class="' + (s.internal ? "is-internal" : "") + '"><div class="src-head">' + (s.url ? link(s.url, s.name + " ↗") : "<strong>" + esc(s.name) + "</strong>") + "</div>" +
        '<div class="src-meta"><span class="src-type">' + esc(s.type) + "</span>" + tag + "</div>" +
        (s.note ? '<p class="src-note">' + esc(s.note) + "</p>" : "") + "</li>";
    }).join("") + "</ul></aside>";
  }

  /* תמונה ראשית: בלי קרדיט וטקסט חלופי אינה מוצגת לקוראים */
  function image(M0) {
    if (!M0.image) return "";
    var ok = M0.credit && M0.alt;
    if (!ok && !draft) return "";
    return '<figure class="photo"><img src="assets/img/' + esc(M0.image.replace(/[^\w.-]/g, "")) + '" alt="' + esc(M0.alt) + '"><figcaption><span class="photo-credit">' +
      esc(ok ? M0.credit : "חסר קרדיט או טקסט חלופי – לא יוצג לקוראים") + "</span></figcaption></figure>";
  }

  function practical(M0) {
    var rows = (M0.practical || "").split("|").map(function (x) { return x.trim(); }).filter(Boolean);
    return rows.length ? '<aside class="practical" aria-labelledby="h-prac"><h2 id="h-prac">משמעות מעשית למנהל ולמנהלת החינוך</h2><ul>' +
      rows.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul></aside>" : "";
  }

  /* לוח עריכה פנימי – גרסת בדיקה בלבד */
  var AP = { draft: "טיוטה", pending: "ממתין לאישור", approved: "מאושר לפרסום" };
  function editorial(M0) {
    var qs = (M0.questions || "").split("|").map(function (x) { return x.trim(); }).filter(Boolean);
    function row(k, v) { return "<dt>" + k + "</dt><dd>" + (v || "—") + "</dd>"; }
    return '<details class="editorial"><summary>פרטי עריכה (פנימי) · ' + AP[M.stateOf(M0)] + "</summary><dl>" +
      row("קובץ", "<code>content/articles/" + esc(slug) + ".md</code>") + row("גרסה", esc(M0.version)) + row("עודכן", esc(M0.updated)) +
      row("אחראי תוכן", esc(M0.owner)) + row("מחקר", esc(ctx.article.research)) + row("שינוי אחרון", esc(M0.change)) +
      row("שאלות פתוחות", qs.length ? "<ul>" + qs.map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ul>" : "") + "</dl></details>";
  }

  /* תוכן עניינים (toc: yes) */
  function buildToc(body) {
    var hs = [].slice.call(body.querySelectorAll("h2")).filter(function (h) { return !h.closest("aside, figure"); });
    if (hs.length < 3) return;
    hs.forEach(function (h, i) { if (!h.id) h.id = "s" + (i + 1); });
    var nav = document.createElement("nav");
    nav.className = "toc"; nav.setAttribute("aria-label", "בכתבה זו");
    nav.innerHTML = '<p class="toc-title">בכתבה זו</p><ol>' + hs.map(function (h) { return '<li><a href="#' + h.id + '">' + esc(h.textContent) + "</a></li>"; }).join("") + "</ol>";
    body.parentNode.insertBefore(nav, body);
  }

  function tail() {
    var fb = M.feedbackHtml(slug), nav = document.getElementById("article-nav");
    if (fb) {
      var s = document.createElement("section");
      s.className = "article-feedback"; s.setAttribute("aria-labelledby", "h-afb");
      s.innerHTML = '<h2 id="h-afb">' + esc(S.feedback.title) + "</h2>" + fb;
      nav.parentNode.insertBefore(s, nav.nextSibling);
    }
    /* הקודם / הבא: בגרסת הבדיקה כל הכרטיסים, לקוראים רק כתבות מאושרות */
    M.states().then(function (st) {
      var list = [];
      S.gates.forEach(function (g) { g.articles.forEach(function (a) { if (draft || (st[a.slug] === "approved" && !a.dummy)) list.push(a); }); });
      var i = -1; list.forEach(function (a, k) { if (a.slug === slug) i = k; });
      var prev = i > 0 ? list[i - 1] : null, next = i >= 0 ? list[i + 1] : (ctx.update ? list[0] : null);   /* מהעדכון האקטואלי: אל הכתבה הראשונה */
      function item(a, cls, dir) { return '<a class="' + cls + '" href="article.html?a=' + esc(a.slug) + '"><span class="nav-dir">' + dir + '</span><span class="nav-title">' + esc(a.title) + "</span></a>"; }
      nav.innerHTML = (prev ? item(prev, "nav-prev", "→ הקודם") : "<span></span>") +
        (next ? item(next, "nav-next", "הבא ←") : '<a class="nav-next" href="index.html"><span class="nav-dir">סיום ←</span><span class="nav-title">לכל כתבות הגיליון</span></a>');
      nav.hidden = false;
      done();
    });
  }

  var T = M.tool(ctx.article.tool);

  /* כתבה שטרם נמסרה (גרסת בדיקה בלבד) */
  function pending() {
    if (!draft) { notReady("הכתבה בהכנה."); return; }
    var a = ctx.article;
    document.title = "מבט רחב · " + a.title;
    box.innerHTML = head({ voice: a.voice, title: a.title, kicker: a.question }) +
      '<p class="draft-note st-missing" role="note"><strong>כרטיס דמה – הכתבה טרם נמסרה.</strong> הדף הזה מוצג בגרסת הבדיקה בלבד.' + (a.research ? " מחקר קשור: " + esc(a.research) + "." : "") + "</p>" +
      M.toolHtml(T, slug);
    tail();
  }

  if (!ctx.article.exists) { pending(); }
  else M.load(slug).then(function (A) {
    var F = A.meta, st = M.stateOf(F);
    if (!draft && (st !== "approved" || ctx.article.dummy)) { notReady("הכתבה בהכנה."); return; }
    document.title = "מבט רחב · " + (F.title || ctx.article.title);
    box.innerHTML = head(F) +
      (draft ? '<p class="draft-note" role="note"><strong>' + (ctx.article.dummy ? "תוכן דמה · " : "") + AP[st] + ".</strong> " + esc(F.statusNote) + "</p>" + editorial(F) : "") +
      (F.summary ? '<p class="summary">' + esc(F.summary) + "</p>" : "") + image(F) +
      '<div class="article-body">' + window.md(A.body) + "</div>" +
      practical(F) + M.toolHtml(T, slug) + sourcesBlock(window.SOURCES && window.SOURCES[slug]);
    if (F.toc === "yes") buildToc(box.querySelector(".article-body"));
    window.trackChapter && window.trackChapter(slug, F.title || "");
    window.trackReadDepth && window.trackReadDepth(slug);
    tail();
  }).catch(pending);

  /* פס התקדמות קריאה */
  var bar = document.getElementById("progress-bar");
  function upd() {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0) + "%";
  }
  window.addEventListener("scroll", upd, { passive: true });
  window.addEventListener("resize", upd);
})();
