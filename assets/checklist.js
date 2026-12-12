/*
 * Turns plain recipe lists into a tappable checklist that survives a refresh.
 *
 * Markup it looks for:
 *   <section data-checklist="some-storage-key">
 *     <ul class="checklist ingredients" data-list="ingredients">…</ul>
 *     <ol class="checklist steps" data-list="steps">…</ol>
 *   </section>
 *
 * The lists are ordinary HTML, so the recipe reads fine without JavaScript.
 * Progress is saved in localStorage under "recipe-checklist:<key>" and never
 * leaves the browser. Items are remembered by their text, so editing one line
 * of a recipe only forgets the tick on that line.
 */
(function () {
  "use strict";

  // iOS Safari only shows :active press states when a touch listener exists.
  document.addEventListener("touchstart", function () {}, { passive: true });

  var PREFIX = "recipe-checklist:";

  function readStore(key) {
    try {
      var raw = window.localStorage.getItem(PREFIX + key);
      var data = raw ? JSON.parse(raw) : null;
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      return {};
    }
  }

  function writeStore(key, data) {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(data));
      return true;
    } catch (e) {
      return false; // Private mode or storage full: the checklist still works for this visit.
    }
  }

  function clearStore(key) {
    try { window.localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ }
  }

  function itemId(li) {
    return li.textContent.replace(/\s+/g, " ").trim();
  }


  /*
   * "Keep screen on": a switch that asks the browser not to dim or lock the
   * screen while the recipe is open (Screen Wake Lock API). It only appears where
   * the API exists, so there is never a dead control. Browsers drop the lock when
   * the tab is hidden; it is taken again when the cook comes back. The choice is
   * kept for this tab only (sessionStorage), so a refresh keeps it but a new visit
   * starts with the screen behaving normally.
   */
  var WAKE_KEY = "recipe-page-template:keep-screen-on";
  var wakeReady = false;

  function setupWakeLock() {
    if (wakeReady) return;
    wakeReady = true;
    if (!("wakeLock" in navigator) || !window.isSecureContext) return;

    var lock = null;
    var wanted = false;

    var button = document.createElement("button");
    button.type = "button";
    button.className = "wake-toggle";
    button.setAttribute("role", "switch");
    button.setAttribute("aria-checked", "false");
    button.setAttribute("aria-describedby", "wake-status");
    var label = document.createElement("span");
    label.textContent = "Keep screen on";
    var knob = document.createElement("span");
    knob.className = "wake-switch";
    knob.setAttribute("aria-hidden", "true");
    button.appendChild(label);
    button.appendChild(knob);

    var status = document.createElement("p");
    status.id = "wake-status";
    status.className = "visually-hidden";
    status.setAttribute("aria-live", "polite");

    function remember(on) {
      try {
        if (on) window.sessionStorage.setItem(WAKE_KEY, "1");
        else window.sessionStorage.removeItem(WAKE_KEY);
      } catch (e) { /* ignore */ }
    }

    function paint() {
      button.setAttribute("aria-checked", lock ? "true" : "false");
    }

    function acquire() {
      return navigator.wakeLock.request("screen").then(function (sentinel) {
        if (!wanted) { // Switched off again while the request was pending.
          sentinel.release().catch(function () {});
          return false;
        }
        lock = sentinel;
        sentinel.addEventListener("release", function () {
          if (lock === sentinel) lock = null;
          paint();
        });
        paint();
        return true;
      }, function () {
        lock = null;
        paint();
        return false;
      });
    }

    button.addEventListener("click", function () {
      // Follow what the switch shows: if the system dropped the lock, a tap turns it back on.
      if (button.getAttribute("aria-checked") === "true") {
        wanted = false;
        remember(false);
        var current = lock;
        lock = null;
        paint();
        if (current) current.release().catch(function () {});
        status.textContent = "The screen can turn off again.";
        return;
      }
      wanted = true;
      remember(true);
      button.setAttribute("aria-checked", "true"); // Respond at once; corrected below if refused.
      acquire().then(function (ok) {
        if (!wanted) return;
        if (ok) {
          status.textContent = "The screen will stay on while this page is open.";
        } else {
          wanted = false;
          remember(false);
          status.textContent = "This browser would not keep the screen on. Low power mode can block it.";
        }
      });
    });

    document.addEventListener("visibilitychange", function () {
      if (wanted && !lock && document.visibilityState === "visible") acquire();
    });

    document.body.appendChild(button);
    document.body.appendChild(status);
    document.documentElement.classList.add("has-wake-toggle");

    var restore = false;
    try { restore = window.sessionStorage.getItem(WAKE_KEY) === "1"; } catch (e) { /* ignore */ }
    if (restore) {
      wanted = true;
      acquire().then(function (ok) {
        if (!ok) { wanted = false; remember(false); }
      });
    }
  }

  function enhance(root) {
    if (!root || root.getAttribute("data-enhanced") === "true") return;
    var key = root.getAttribute("data-checklist") || window.location.pathname;
    var lists = root.querySelectorAll("[data-list]");
    var saved = readStore(key);
    var boxes = [];
    var counters = [];
    var uid = 0;

    Array.prototype.forEach.call(lists, function (list) {
      var listName = list.getAttribute("data-list");
      var done = Array.isArray(saved[listName]) ? saved[listName] : [];
      var isSteps = list.tagName === "OL";
      var items = list.querySelectorAll(":scope > li");

      Array.prototype.forEach.call(items, function (li, index) {
        var id = itemId(li);
        var inputId = "check-" + listName + "-" + (++uid);

        var label = document.createElement("label");
        label.className = "check-row";
        label.htmlFor = inputId;

        var input = document.createElement("input");
        input.type = "checkbox";
        input.id = inputId;
        input.checked = done.indexOf(id) !== -1;
        input.setAttribute("data-list-name", listName);
        input.setAttribute("data-item-id", id);

        var text = document.createElement("span");
        text.className = "check-text";
        while (li.firstChild) text.appendChild(li.firstChild);

        label.appendChild(input);
        if (isSteps) {
          var num = document.createElement("span");
          num.className = "check-num";
          num.setAttribute("aria-hidden", "true");
          num.textContent = String(index + 1);
          label.appendChild(num);
        }
        label.appendChild(text);
        li.appendChild(label);
        boxes.push(input);
      });

      list.classList.add("is-enhanced");

      // A small "2/10" beside the section heading, so each list shows its own progress.
      var section = list.closest("section");
      var heading = section && section.querySelector(".section-title");
      if (heading) {
        var count = document.createElement("span");
        count.className = "section-count";
        count.setAttribute("aria-hidden", "true"); // The live summary below speaks for screen readers.
        heading.appendChild(document.createTextNode(" ")); // Keeps "Ingredients 3/10" readable even if the CSS fails to load.
        heading.appendChild(count);
        counters.push({ list: list, el: count });
      }
    });

    if (!boxes.length) return;

    var tools = document.createElement("div");
    tools.className = "checklist-tools";
    var progress = document.createElement("p");
    progress.className = "checklist-progress";
    progress.setAttribute("aria-live", "polite");
    var reset = document.createElement("button");
    reset.type = "button";
    reset.className = "button secondary";
    reset.textContent = "Reset checklist";
    tools.appendChild(progress);
    tools.appendChild(reset);
    var slot = root.querySelector("[data-checklist-tools]");
    if (slot) slot.appendChild(tools); else root.appendChild(tools);

    function save() {
      var data = {};
      boxes.forEach(function (box) {
        var name = box.getAttribute("data-list-name");
        if (!data[name]) data[name] = [];
        if (box.checked) data[name].push(box.getAttribute("data-item-id"));
      });
      writeStore(key, data);
    }

    function render() {
      var count = boxes.filter(function (b) { return b.checked; }).length;
      progress.textContent = count === boxes.length
        ? "All " + count + " done. Enjoy!"
        : count + " of " + boxes.length + " checked";
      reset.disabled = count === 0;
      counters.forEach(function (c) {
        var all = c.list.querySelectorAll("input[type=checkbox]");
        var on = c.list.querySelectorAll("input[type=checkbox]:checked");
        c.el.textContent = on.length + "/" + all.length;
      });
    }

    root.addEventListener("change", function (event) {
      if (event.target && event.target.type === "checkbox") {
        save();
        render();
      }
    });

    reset.addEventListener("click", function () {
      boxes.forEach(function (b) { b.checked = false; });
      clearStore(key);
      render();
    });

    root.setAttribute("data-enhanced", "true");
    render();
    setupWakeLock();
  }

  window.RecipeChecklist = { enhance: enhance, clear: clearStore };

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-checklist][data-auto]"), enhance);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
