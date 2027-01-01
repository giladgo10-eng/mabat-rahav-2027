/* פונקציות משותפות לדף הבית ולדף הכתבה. קורא את data/site.js. */
window.MABAT = (function () {
  var S = window.SITE;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* כותרת קדמית (בין שתי שורות ---) וגוף */
  function parse(text) {
    var meta = {}, body = String(text || "").replace(/^\uFEFF/, "").replace(/\r/g, "");
    var m = body.match(/^---\n([\s\S]*?)\n---\n?/);
    if (m) {
      m[1].split("\n").forEach(function (l) { var i = l.indexOf(":"); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
      body = body.slice(m[0].length);
    }
    return { meta: meta, body: body };
  }

  function load(slug) {
    return fetch("content/articles/" + slug + ".md", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(parse);
  }

  /* missing = טרם נמסר | draft | pending | approved. המקור היחיד: approval בקובץ הכתבה */
  function stateOf(meta) {
    if (!meta) return "missing";
    return /^(approved|pending)$/.test(meta.approval || "") ? meta.approval : "draft";
  }

  /* קורא את מצב האישור של כל הכרטיסים. מחזיר Promise למפה slug -> מצב */
  function states() {
    var out = {}, jobs = [];
    function one(a) {
      out[a.slug] = "missing";
      if (!a.exists) return;
      jobs.push(load(a.slug).then(function (A) { out[a.slug] = stateOf(A.meta); }).catch(function () {}));
    }
    (S.updates || []).forEach(one);
    S.gates.forEach(function (g) { g.articles.forEach(one); });
    return Promise.all(jobs).then(function () { return out; });
  }

  /* עדכון אקטואלי (S.updates) אינו שייך לשער: מוחזר עם update: true ו"שער" מדומה שמפנה לראש דף הבית */
  function find(slug) {
    var res = null;
    S.gates.forEach(function (g, i) {
      g.articles.forEach(function (a) { if (a.slug === slug) res = { gate: g, gateNo: i + 1, article: a }; });
    });
    (S.updates || []).forEach(function (a) { if (a.slug === slug) res = { gate: { id: "update", title: a.label || "עדכון אקטואלי" }, gateNo: 0, article: a, update: true }; });
    return res;
  }

  function tool(id) {
    return (S.tools || []).filter(function (t) { return t.id === id; })[0] || null;
  }

  /* רכיב הכלי. לקוראים: רק כלי מוכן עם כתובת. בגרסת הבדיקה: מקום שמור */
  function toolHtml(t, slug) {
    if (!t) return "";
    var draft = S.issue.status === "draft", on = t.ready === true && !!t.url, dev = !on && t.dev === true;
    if (!on && !dev && !draft) return "";
    var local = !/^[a-z]+:|^\/\//i.test(t.url || "");
    var action = dev ? '<p class="tool-wait">הכלי בפיתוח.</p>'
      : !on ? '<p class="tool-wait">מקום שמור · הכלי טרם אושר. לא יוצג לקוראים.</p>'
      : t.type === "embed" && local
        ? '<iframe class="tool-frame" src="' + esc(t.url) + '" title="' + esc(t.title) + '" loading="lazy"></iframe>'
        : '<p><a class="btn" href="' + esc(t.url) + '"' + (local ? "" : ' target="_blank" rel="noopener"') + ' data-track="tool_open" data-p-tool="' + esc(t.id) + '" data-p-article="' + esc(slug || "home") + '">לכלי <span aria-hidden="true">←</span></a></p>';
    return '<aside class="tool-slot' + (on ? "" : " is-waiting") + '" aria-label="' + esc("כלי: " + t.title) + '"><span class="voice">כלי אינטראקטיבי</span>' +
      "<h3>" + esc(t.title) + "</h3><p>" + esc(t.desc) + "</p>" + action + "</aside>";
  }

  /* קישור לטופס המשוב, עם מילוי מראש של הגיליון והכתבה */
  function feedbackUrl(slug) {
    var F = S.feedback || {};
    if (!F.formUrl) return "";
    var q = [];
    if (F.issueEntry) q.push(F.issueEntry + "=" + encodeURIComponent(S.issue.id));
    if (F.articleEntry && slug) q.push(F.articleEntry + "=" + encodeURIComponent(slug));
    return F.formUrl + (q.length ? (F.formUrl.indexOf("?") < 0 ? "?" : "&") + "usp=pp_url&" + q.join("&") : "");
  }

  function feedbackHtml(slug) {
    var url = feedbackUrl(slug);
    if (!url) {
      return S.issue.status !== "draft" ? "" :
        '<div class="fb-form"><p class="tool-wait">מקום שמור לטופס המשוב השנתי. הטופס טרם נוצר, ולקוראים הסעיף מוסתר עד לחיבור.</p></div>';
    }
    return '<div class="fb-form"><p class="fb-actions"><a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener" data-track="feedback_click" data-p-article="' + esc(slug) + '">לטופס המשוב <span aria-hidden="true">↗</span><span class="sr-only"> (נפתח בחלון חדש)</span></a></p>' +
      '<p class="fb-privacy">הטופס נפתח ב־Google Forms. <a href="privacy.html">פרטיות</a></p></div>';
  }

  return { esc: esc, parse: parse, load: load, stateOf: stateOf, states: states, find: find, tool: tool, toolHtml: toolHtml, feedbackUrl: feedbackUrl, feedbackHtml: feedbackHtml };
})();
