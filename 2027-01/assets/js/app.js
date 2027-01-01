/* בניית דף הבית מתוך data/site.js. אין צורך לערוך כאן כדי לעדכן גיליון. */
(function () {
  var S = window.SITE, M = window.MABAT, esc = M.esc;
  var draft = S.issue.status === "draft";
  function $(sel) { return document.querySelector(sel); }

  /* שער הגיליון */
  document.title = "מבט רחב · " + S.issue.month + " · " + S.issue.title;
  $("#issue-meta").textContent = S.issue.month;
  $("#hero-title").textContent = S.issue.title;
  $("#hero-sub").textContent = S.issue.subtitle;
  $("#lead-q").textContent = S.issue.leadQuestion;
  if (S.issue.viewingTip) { $("#view-tip").textContent = S.issue.viewingTip; $("#view-tip").hidden = false; }
  var C = S.issue.cover || {};
  if (C.src && (draft || C.credit)) {
    $("#cover").innerHTML = '<img src="assets/img/' + esc(C.src) + '" alt="' + esc(C.alt) + '"><figcaption>' + esc(C.credit || "קרדיט חסר – לא יוצג לקוראים") + "</figcaption>";
    $("#cover").hidden = false;
  }
  $("#archive-link").href = S.links.archive;
  $("#org-link").href = S.links.orgSite;
  if (draft) document.body.classList.add("is-draft");

  /* משוב */
  var fb = M.feedbackHtml("home");
  $("#h-fb").textContent = S.feedback.title;
  $("#feedback-box").innerHTML = fb;
  $("#feedback").hidden = !fb;

  /* הערת סיום */
  var CL = S.closing;
  if (CL) {
    var fbUrl = M.feedbackUrl("closing");
    var links = [];
    if (CL.prevIssue && CL.prevIssue.url) links.push('<a href="' + esc(CL.prevIssue.url) + '" target="_blank" rel="noopener" data-track="outbound_click">' + esc(CL.prevIssue.text) + ' <span aria-hidden="true">↗</span></a>');
    if (fbUrl) links.push('<a href="' + esc(fbUrl) + '" target="_blank" rel="noopener" data-track="feedback_click" data-p-article="closing">' + esc(CL.feedbackText) + ' <span aria-hidden="true">↗</span></a>');
    $("#h-closing").textContent = CL.title;
    $("#closing-box").innerHTML = CL.paragraphs.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      (links.length ? '<ul class="closing-links">' + links.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>" : "");
    $("#closing").hidden = false;
  }

  /* תפריט נייד */
  var btn = $("#menu-btn"), nav = $("#nav");
  function close() { nav.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", function () { btn.setAttribute("aria-expanded", nav.classList.toggle("is-open") ? "true" : "false"); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("is-open")) { close(); btn.focus(); } });

  var BADGE = {
    missing: ["status-missing", "טרם נמסר"],
    draft: ["status-draft", "טיוטה"],
    pending: ["status-review", "ממתין לאישור"],
    approved: ["status-ok", "מאושר לפרסום"]
  };

  M.states().then(function (st) {
    /* לקוראים: רק כתבות שאושרו בקובץ הכתבה, בלי דמה. שער ריק אינו מוצג */
    var gates = S.gates.map(function (g, i) {
      return { g: g, no: i + 1, cards: g.articles.filter(function (a) { return draft || (st[a.slug] === "approved" && !a.dummy); }) };
    }).filter(function (x) { return x.cards.length; });

    $("#gates").innerHTML = gates.map(function (x) {
      var g = x.g;
      return '<section class="part" id="' + esc(g.id) + '" aria-labelledby="h-' + esc(g.id) + '"><header class="part-head">' +
        '<span class="part-num">שער ' + x.no + "</span>" +
        '<h2 id="h-' + esc(g.id) + '">' + esc(g.title) + "</h2>" +
        (g.lead ? '<p class="part-lead">' + esc(g.lead) + "</p>" : "") + "</header>" +
        '<div class="cards' + (x.cards.length === 1 ? " is-single" : "") + '">' + x.cards.map(function (a, i) {
          var s = st[a.slug], B = BADGE[s], t = a.tool && M.tool(a.tool);
          var badges = !draft ? "" : (a.dummy ? '<span class="status status-work">דמה</span>' : "") + '<span class="status ' + B[0] + '">' + B[1] + "</span>";
          return '<a class="card" href="article.html?a=' + esc(a.slug) + '" data-track="article_click" data-p-article="' + esc(a.slug) + '" data-p-part="' + esc(g.id) + '" data-p-position="' + (i + 1) + '">' +
            '<div class="card-tags">' + badges + '<span class="voice">' + esc(a.voice) + "</span>" + (a.topic ? '<span class="topic">' + esc(a.topic) + "</span>" : "") + "</div>" +
            "<h3>" + esc(a.title) + "</h3>" +
            '<p class="q">' + esc(a.question) + "</p>" +
            (t && (draft || t.dev || (t.ready && t.url)) ? '<p class="card-tool">כלי: ' + esc(t.title) + (t.ready && t.url ? "" : t.dev ? " (בפיתוח)" : " (מקום שמור)") + "</p>" : "") +
            '<span class="more">' + (s === "missing" ? "לדף הכתבה (בהכנה)" : "לקריאה") + ' <span aria-hidden="true">←</span></span></a>';
        }).join("") + "</div></section>";
    }).join("") || '<p class="note">הגיליון בהכנה.</p>';

    /* עדכון אקטואלי: מעל השער הראשון. לקוראים רק כשהכתבה מאושרת; באנר רק עם טקסט חלופי וקרדיט (בבדיקה: סימון חסר) */
    var ups = (S.updates || []).filter(function (u) { return draft || (st[u.slug] === "approved" && !u.dummy); });
    if (ups.length) {
      $("#update").innerHTML = ups.map(function (u) {
        var B = BADGE[st[u.slug]], img = u.image && u.alt && (draft || u.credit);
        return '<article class="update-card">' +
          (img ? '<figure class="update-banner"><img src="assets/img/' + esc(u.image.replace(/[^\w.-]/g, "")) + '" alt="' + esc(u.alt) + '">' +
            (u.credit || draft ? '<figcaption class="photo-credit">' + esc(u.credit || "קרדיט חסר – לא יוצג לקוראים") + "</figcaption>" : "") + "</figure>" : "") +
          '<div class="update-body"><p class="update-tags"><span class="update-label">' + esc(u.label || "עדכון אקטואלי") + "</span>" +
          (u.date ? '<span class="update-date">' + esc(u.date) + "</span>" : "") +
          (draft ? '<span class="status ' + B[0] + '">' + B[1] + "</span>" : "") + "</p>" +
          "<h2>" + esc(u.title) + "</h2>" + (u.summary ? '<p class="update-summary">' + esc(u.summary) + "</p>" : "") +
          '<p><a class="btn" href="article.html?a=' + esc(u.slug) + '" data-track="article_click" data-p-article="' + esc(u.slug) + '" data-p-part="update" data-p-position="1">לכתבה המלאה <span aria-hidden="true">←</span></a></p></div></article>';
      }).join("");
      $("#update").hidden = false;
    }

    /* התפריט נגזר מאותם שערים בדיוק */
    nav.innerHTML = (ups.length ? '<a href="#update">' + esc(ups[0].label || "עדכון אקטואלי") + "</a>" : "") + gates.map(function (x) { return '<a href="#' + esc(x.g.id) + '">' + esc(x.g.nav || x.g.title) + "</a>"; }).join("") +
      (CL ? '<a href="#closing">לסיום</a>' : "") + (fb ? '<a href="#feedback">משוב</a>' : "");

    if (draft) {
      var n = { missing: 0, draft: 0, pending: 0, approved: 0 }, all = 0, dummy = 0;
      S.gates.forEach(function (g) { g.articles.forEach(function (a) { all++; n[st[a.slug]]++; if (a.dummy) dummy++; }); });
      $("#draft-box").innerHTML = "<strong>גרסת בדיקה פרטית – לא לפרסום.</strong> " + S.gates.length + " שערים, " + all + " כרטיסים, מהם " + dummy + " כרטיסי דמה. " +
        "טרם נמסרו: " + n.missing + " · טיוטה: " + n.draft + " · ממתינים לאישור: " + n.pending + " · מאושרים: " + n.approved + ". הכותרות הן הצעת עבודה." +
        ((S.updates || []).length ? " בנוסף: עדכון אקטואלי בראש הגיליון (" + (S.updates || []).map(function (u) { return BADGE[st[u.slug]][1]; }).join(", ") + ")." : "");
      $("#draft-box").hidden = false;
    }

    /* השערים נבנים אחרי הטעינה, ולכן קפיצה לעוגן (חזרה מכתבה לשער) נעשית כאן */
    if (/^#[\w-]+$/.test(location.hash)) { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ behavior: "auto" }); }
    document.body.setAttribute("data-ready", "1");
  });

  window.trackChapter && window.trackChapter("home", "דף הבית");
})();
