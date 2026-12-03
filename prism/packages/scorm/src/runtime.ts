/**
 * Vanilla-JS SCO runtime embedded in every SCORM package. Renders the
 * structured assets with textContent (never innerHTML — content may be
 * AI-generated) and reports to the LMS through the SCORM 1.2 API.
 */
export const RUNTIME_JS = String.raw`
(function () {
  "use strict";
  var COURSE = JSON.parse(document.getElementById("prism-course").textContent);

  function findAPI(win) {
    var tries = 0;
    while (win && !win.API && win.parent && win.parent !== win && tries < 10) { win = win.parent; tries++; }
    if (win && win.API) return win.API;
    if (window.opener && window.opener.API) return window.opener.API;
    return null;
  }
  var API = findAPI(window);
  var noLms = !API;
  function call(fn) { var args = [].slice.call(arguments, 1); if (!API) return ""; try { return API[fn].apply(API, args); } catch (e) { return ""; } }

  call("LMSInitialize", "");
  if (call("LMSGetValue", "cmi.core.lesson_status") === "not attempted") call("LMSSetValue", "cmi.core.lesson_status", "incomplete");

  var root = document.getElementById("app");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var answered = {}; var interaction = 0;
  function renderItem(item, container) {
    var box = el("fieldset", "q"); box.appendChild(el("legend", null, item.stem));
    var fb = el("p", "fb"); fb.setAttribute("role", "status");
    item.options.forEach(function (o, i) {
      var b = el("button", "opt", o.text); b.type = "button";
      b.onclick = function () {
        fb.textContent = (o.correct ? "Correct. " : "Not quite. ") + o.feedback;
        fb.className = "fb " + (o.correct ? "ok" : "no");
        if (!(item.id in answered)) {
          answered[item.id] = o.correct;
          var n = interaction++;
          call("LMSSetValue", "cmi.interactions." + n + ".id", item.id);
          call("LMSSetValue", "cmi.interactions." + n + ".type", "choice");
          call("LMSSetValue", "cmi.interactions." + n + ".student_response", String.fromCharCode(97 + i));
          call("LMSSetValue", "cmi.interactions." + n + ".result", o.correct ? "correct" : "wrong");
        }
      };
      box.appendChild(b);
    });
    box.appendChild(fb); container.appendChild(box);
  }

  function renderBlock(b, c) {
    if (b.type === "text") { if (b.heading) c.appendChild(el("h3", null, b.heading)); c.appendChild(el("p", null, b.body)); }
    else if (b.type === "worked_example") { c.appendChild(el("h3", null, "Worked example: " + b.title)); var ol = el("ol"); b.steps.forEach(function (s) { ol.appendChild(el("li", null, s)); }); c.appendChild(ol); }
    else if (b.type === "faded_example") { c.appendChild(el("h3", null, "Your turn: " + b.title)); var ol2 = el("ol"); b.steps.forEach(function (s) { var li = el("li"); if (s.blank) { var d = el("details"); d.appendChild(el("summary", null, "Fill in this step, then check")); d.appendChild(el("span", null, s.text)); li.appendChild(d); } else li.textContent = s.text; ol2.appendChild(li); }); c.appendChild(ol2); }
    else if (b.type === "retrieval") { var r = el("div", "recall"); r.appendChild(el("p", "rp", "Recall: " + b.prompt)); var d2 = el("details"); d2.appendChild(el("summary", null, "Show model answer")); d2.appendChild(el("p", null, b.model_answer)); r.appendChild(d2); c.appendChild(r); }
    else if (b.type === "question") renderItem(b.item, c);
    else if (b.type === "summary") { c.appendChild(el("h3", null, "Summary")); var ul = el("ul"); b.points.forEach(function (p) { ul.appendChild(el("li", null, p)); }); c.appendChild(ul); }
  }

  var step = 0;
  function render() {
    root.textContent = "";
    if (noLms) root.appendChild(el("p", "warn", "No LMS detected — progress will not be recorded."));
    var a = COURSE.assets[step];
    var sec = el("section"); sec.appendChild(el("h2", null, a.title));
    var ul = el("ul", "obj"); a.objectives.forEach(function (o) { ul.appendChild(el("li", null, o.text)); }); sec.appendChild(ul);
    if (a.kind === "micro_lesson") a.blocks.forEach(function (b) { renderBlock(b, sec); });
    else a.items.forEach(function (it) { renderItem(it, sec); });
    var nav = el("nav");
    if (step > 0) { var p = el("button", null, "Back"); p.onclick = function () { step--; render(); }; nav.appendChild(p); }
    var last = step === COURSE.assets.length - 1;
    var n = el("button", "primary", last ? "Finish" : "Next");
    n.onclick = function () { if (last) finish(); else { step++; render(); window.scrollTo(0, 0); } };
    nav.appendChild(n); sec.appendChild(nav); root.appendChild(sec);
    sec.querySelector("h2").setAttribute("tabindex", "-1"); sec.querySelector("h2").focus();
  }

  function finish() {
    var ids = Object.keys(answered); var correct = ids.filter(function (k) { return answered[k]; }).length;
    var total = COURSE.itemCount; var pct = total ? Math.round((correct / total) * 100) : 100;
    call("LMSSetValue", "cmi.core.score.min", "0"); call("LMSSetValue", "cmi.core.score.max", "100");
    call("LMSSetValue", "cmi.core.score.raw", String(pct));
    call("LMSSetValue", "cmi.core.lesson_status", pct >= COURSE.passMark * 100 ? "passed" : "failed");
    call("LMSCommit", ""); call("LMSFinish", "");
    root.textContent = ""; root.appendChild(el("h2", null, "Finished")); root.appendChild(el("p", null, "Score: " + pct + "% (" + correct + " of " + total + " questions answered correctly on first try)."));
  }
  window.addEventListener("beforeunload", function () { call("LMSCommit", ""); });
  render();
})();
`;

export const RUNTIME_CSS = `
:root{--ink:#16181d;--muted:#5b616e;--line:#d9dce3;--accent:#3b4cca;--ok:#11753b;--no:#a3261b;--bg:#fff}
*{box-sizing:border-box}body{margin:0;font:17px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--ink);background:var(--bg)}
main{max-width:720px;margin:0 auto;padding:24px 16px 64px}h2{font-size:1.6rem;margin:0 0 8px}h3{margin:24px 0 4px}
.obj{color:var(--muted);font-size:.95rem}.q{border:1px solid var(--line);border-radius:10px;padding:16px;margin:20px 0}
.q legend{font-weight:600;padding:0 4px}.opt{display:block;width:100%;text-align:left;margin:8px 0;padding:12px;border:1px solid var(--line);border-radius:8px;background:#fafbfc;font:inherit;cursor:pointer}
.opt:hover,.opt:focus-visible{border-color:var(--accent);outline:2px solid var(--accent);outline-offset:1px}
.fb.ok{color:var(--ok)}.fb.no{color:var(--no)}.recall{background:#f3f4fb;border-radius:10px;padding:12px 16px;margin:16px 0}.rp{font-weight:600;margin:0}
nav{display:flex;gap:12px;justify-content:flex-end;margin-top:32px}nav button{font:inherit;padding:10px 20px;border-radius:8px;border:1px solid var(--line);background:#fff;cursor:pointer}
nav .primary{background:var(--accent);color:#fff;border-color:var(--accent)}.warn{background:#fff6d6;padding:8px 12px;border-radius:8px;font-size:.9rem}
`;
