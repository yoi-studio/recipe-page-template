/*
 * The "paste your own recipe" flow.
 *
 * Homepage: reads the two textareas, splits them into lines and saves them in
 * localStorage, then opens checklist/. Nothing is sent to a server.
 * checklist/: rebuilds the lists from localStorage and hands them to
 * RecipeChecklist (assets/checklist.js) for ticking, saving and reset.
 *
 * The published recipes never read this key, so pasting a recipe cannot change them.
 */
(function () {
  "use strict";

  // iOS Safari only shows :active press states when a touch listener exists.
  document.addEventListener("touchstart", function () {}, { passive: true });

  var KEY = "recipe-page-template:pasted-recipe";
  // Where assets/checklist.js keeps the ticks for data-checklist="personal".
  var TICKS_KEY = "recipe-checklist:personal";

  function load() {
    try {
      var data = JSON.parse(window.localStorage.getItem(KEY) || "null");
      if (data && Array.isArray(data.ingredients) && Array.isArray(data.steps)) return data;
    } catch (e) { /* ignore */ }
    return null;
  }

  function save(data) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  // One entry per line. Drops blank lines and leading bullets; for steps also drops "1." / "2)" / "Step 3:".
  // A leading amount such as "2", "1 ½ cups", "450 g (1 lb)" or "2–3 tbsp", shown in bold so it scans first.
  var QUANTITY = /^(?:\d+(?:[.,\/]\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])(?:\s*(?:[-–]\s*)?(?:\d+(?:[.,\/]\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞]))*\s*(?:(?:kg|g|mg|ml|l|oz|lb|lbs|tbsp|tsp|cups?|pints?|quarts?|pinch(?:es)?|cloves?|sprigs?|cans?|tins?)\b\.?)?(?:\s*\([^)]*\))?/i;

  function toLines(text, isSteps) {
    return String(text || "")
      .split(/\r?\n/)
      .map(function (line) {
        line = line.replace(/^\s*(?:[-*•·▢□☐]\s+)/, "");
        if (isSteps) line = line.replace(/^\s*(?:step\s*)?\d+\s*[.):]\s+/i, "");
        return line.replace(/\s+/g, " ").trim();
      })
      .filter(Boolean);
  }

  function setupHome(form) {
    var ingredients = form.querySelector("#paste-ingredients");
    var steps = form.querySelector("#paste-steps");
    var error = form.querySelector("#paste-error");
    form.querySelector('button[type="submit"]').disabled = false;
    var existing = load();
    if (existing && !ingredients.value && !steps.value) {
      ingredients.value = existing.ingredients.join("\n");
      steps.value = existing.steps.join("\n");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = { ingredients: toLines(ingredients.value, false), steps: toLines(steps.value, true) };
      if (!data.ingredients.length && !data.steps.length) {
        error.textContent = "Paste at least one ingredient or step first.";
        ingredients.focus();
        return;
      }
      var previous = load();
      var changed = !previous ||
        previous.ingredients.join("\n") !== data.ingredients.join("\n") ||
        previous.steps.join("\n") !== data.steps.join("\n");
      if (!save(data)) {
        error.textContent = "This browser would not let the page save your recipe (private browsing may block it).";
        return;
      }
      // A new recipe starts with nothing ticked.
      if (changed) {
        try { window.localStorage.removeItem(TICKS_KEY); } catch (e) { /* ignore */ }
      }
      error.textContent = "";
      window.location.href = form.getAttribute("data-target");
    });
  }

  function setupChecklist(root) {
    var data = load();
    var empty = document.getElementById("personal-empty");
    if (!data || (!data.ingredients.length && !data.steps.length)) {
      empty.hidden = false;
      var summary = document.getElementById("personal-summary");
      if (summary) summary.hidden = true; // Nothing was pasted, so don't describe a recipe.
      return;
    }

    function fill(selector, lines, markQuantity) {
      var list = root.querySelector(selector);
      lines.forEach(function (line) {
        var li = document.createElement("li");
        // Text nodes only, never innerHTML: pasted text is not markup.
        var qty = markQuantity ? line.match(QUANTITY) : null;
        if (qty && qty[0].trim().length < line.length) {
          var b = document.createElement("b");
          b.textContent = qty[0].trim();
          li.appendChild(b);
          li.appendChild(document.createTextNode(line.slice(qty[0].trim().length)));
        } else {
          li.textContent = line;
        }
        list.appendChild(li);
      });
      if (!lines.length) list.closest("section").hidden = true;
    }

    fill('[data-list="ingredients"]', data.ingredients, true);
    fill('[data-list="steps"]', data.steps);
    document.getElementById("personal-body").hidden = false;
    window.RecipeChecklist.enhance(root);
  }

  function init() {
    var form = document.getElementById("paste-form");
    if (form) setupHome(form);
    var personal = document.getElementById("personal");
    if (personal) setupChecklist(personal);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
