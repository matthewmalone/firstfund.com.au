/* First Fund — site behaviour */
(function () {
  "use strict";

  var aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function track(name, params) {
    if (typeof window.gtag === "function") { window.gtag("event", name, params || {}); }
  }

  /* Optional fee estimate typed by the visitor, as a % of the invoice (capped at 30%). */
  function parseFee(v, cap) {
    var n = parseFloat(String(v).replace(/[^0-9.]/g, ""));
    return isFinite(n) && n > 0 ? Math.min(n, cap || 30) : 0;
  }
  /* Example fee as a % of the invoice: a rate for the first 30 days, plus a daily rate for each day after. */
  function exampleFeeRate(baseInput, dayInput, days) {
    var base = baseInput ? parseFee(baseInput.value, 30) : 0;
    var perDay = dayInput ? parseFee(dayInput.value, 2) : 0;
    return Math.round((base + Math.max(0, days - 30) * perDay) * 100) / 100;
  }
  function pctText(rate) { return rate.toLocaleString("en-AU", { maximumFractionDigits: 2 }) + "%"; }

  /* ---------- Navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
      toggle.lastChild.textContent = open ? "Menu" : "Close";
    });
  }

  var trigger = document.querySelector(".nav__trigger");
  var menu = document.getElementById("services-menu");
  if (trigger && menu) {
    var setMenu = function (open) {
      trigger.setAttribute("aria-expanded", String(open));
      menu.classList.toggle("is-open", open);
    };
    trigger.addEventListener("click", function (e) {
      e.stopPropagation();
      setMenu(trigger.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("click", function (e) {
      if (!menu.contains(e.target) && e.target !== trigger) { setMenu(false); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && trigger.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        trigger.focus();
      }
    });
  }

  /* ---------- Cash gap widget ---------- */
  var gap = document.querySelector("[data-gap]");
  if (gap) {
    var amountInput = gap.querySelector("[data-gap-amount]");
    var termInputs = gap.querySelectorAll("input[name='gap-terms']");
    var advInputs = gap.querySelectorAll("input[name='gap-adv']");
    var feeInput = gap.querySelector("[data-gap-fee]");
    var feeDayInput = gap.querySelector("[data-gap-fee-day]");

    var parseAmount = function (v) {
      var n = parseFloat(String(v).replace(/[^0-9.]/g, ""));
      return isFinite(n) && n > 0 ? n : 0;
    };

    var render = function () {
      var amount = parseAmount(amountInput.value);
      var days = 30, rate = 80;
      termInputs.forEach(function (r) { if (r.checked) { days = parseInt(r.value, 10); } });
      advInputs.forEach(function (r) { if (r.checked) { rate = Math.min(90, parseInt(r.value, 10)); } });
      var advance = Math.round(amount * rate / 100);
      var balance = amount - advance;
      var feeRate = exampleFeeRate(feeInput, feeDayInput, days);
      var fee = Math.round(amount * feeRate / 100);
      var sooner = days - 1;
      var dayPct = (1 / days) * 100;

      gap.querySelectorAll("[data-out='days']").forEach(function (el) { el.textContent = days; });
      gap.querySelectorAll("[data-out='sooner']").forEach(function (el) { el.textContent = sooner; });
      gap.querySelectorAll("[data-out='amount']").forEach(function (el) { el.textContent = aud.format(amount); });
      gap.querySelectorAll("[data-out='advance']").forEach(function (el) { el.textContent = aud.format(advance); });
      gap.querySelectorAll("[data-out='balance']").forEach(function (el) { el.textContent = aud.format(balance); });
      var net = balance - fee;
      var set = function (key, text) { gap.querySelectorAll("[data-out='" + key + "']").forEach(function (el) { el.textContent = text; }); };
      set("rate", rate);
      set("feepct", pctText(feeRate));
      set("feeneg", feeRate ? "\u2212" + aud.format(fee) : "Not included");
      set("total", feeRate ? aud.format(amount - fee) : aud.format(amount) + " less fees");
      set("net", net < 0 ? "\u2212" + aud.format(-net) : aud.format(net));
      set("netlabel", net < 0 ? "you pay us the fees not covered by the balance" : "balance after fees");
      set("netabs", aud.format(Math.abs(net)));

      var fund = gap.querySelector(".lane__bar--fund");
      var gapday = gap.querySelector(".lane__bar--gapday");
      fund.style.left = dayPct + "%";
      fund.style.width = (100 - dayPct) + "%";
      gapday.style.width = dayPct + "%";
    };

    amountInput.addEventListener("input", render);
    amountInput.addEventListener("blur", function () {
      var n = parseAmount(amountInput.value);
      amountInput.value = n ? n.toLocaleString("en-AU") : "";
    });
    termInputs.forEach(function (r) { r.addEventListener("change", render); });
    advInputs.forEach(function (r) { r.addEventListener("change", render); });
    if (feeInput) { feeInput.addEventListener("input", render); }
    if (feeDayInput) { feeDayInput.addEventListener("input", render); }
    render();

    if (!reduceMotion) {
      gap.classList.add("is-intro");
      window.requestAnimationFrame(function () {
        window.setTimeout(function () { gap.classList.remove("is-intro"); }, 350);
      });
    }
  }

  /* ---------- Calculator tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".gap__tabs [role='tab']"));
  var selectTab = function (tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) { tab.focus(); }
    document.dispatchEvent(new CustomEvent("ff:tab", { detail: tab.id }));
  };
  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { selectTab(tab); track("calculator_tab", { tab: tab.id }); });
    tab.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        selectTab(next, true);
      }
    });
  });
  /* Open the supplier calculator directly with a link ending in #panel-sup */
  if (window.location.hash === "#panel-sup") {
    var supTab = document.getElementById("tab-sup");
    if (supTab) { selectTab(supTab); }
  }
  document.querySelectorAll("[data-open-tab]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = document.getElementById(a.getAttribute("data-open-tab"));
      if (!t) { return; }
      e.preventDefault();
      selectTab(t);
      document.querySelector(".gap").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      t.focus({ preventScroll: true });
    });
  });

  /* ---------- Pay a supplier ---------- */
  var sup = document.querySelector("[data-sup]");
  if (sup) {
    var supIn = sup.querySelector("[data-sup-amount]");
    var supFee = sup.querySelector("[data-sup-fee]");
    var supFeeDay = sup.querySelector("[data-sup-fee-day]");
    /* Both bars share one axis, from the supplier invoice (day 0) to the day you repay us.
       Each bar splits on the day the supplier is paid. After that day the cash is either
       paid out (paying it yourself) or still yours (with First Fund). Repayment is counted
       from the day we pay the supplier, so the cash always stays for the full repayment term. */
    var outBar = sup.querySelector("[data-sup-out]");
    var keepBar = sup.querySelector("[data-sup-keep]");
    var holds = [sup.querySelector("[data-sup-hold1]"), sup.querySelector("[data-sup-hold2]")];
    var supMoney = function (v) { var n = parseFloat(String(v).replace(/[^0-9.]/g, "")); return isFinite(n) && n > 0 ? n : 0; };
    var supRadio = function (name) { var r = sup.querySelector("input[name='" + name + "']:checked"); return r ? parseFloat(r.value) : 0; };
    var supUpdate = function () {
      var amount = supMoney(supIn.value), due = supRadio("sup-due"), repay = supRadio("sup-repay");
      var end = due + repay, split = (due / end) * 100;
      holds.forEach(function (h) { h.style.left = "0"; h.style.width = split + "%"; h.hidden = due === 0; });
      [outBar, keepBar].forEach(function (b) { b.style.left = split + "%"; b.style.width = (100 - split) + "%"; });
      outBar.classList.toggle("lane__bar--split", due > 0);
      keepBar.classList.toggle("lane__bar--split", due > 0);
      var when = due === 0 ? "upfront" : "on day " + due;
      sup.querySelectorAll("[data-sup='when']").forEach(function (n) { n.textContent = when; });
      sup.querySelectorAll("[data-sup='repayday']").forEach(function (n) { n.textContent = end; });
      sup.querySelectorAll("[data-sup='amount']").forEach(function (n) { n.textContent = aud.format(amount); });
      sup.querySelectorAll("[data-sup='kept']").forEach(function (n) { n.textContent = repay; });
      var feeRate = exampleFeeRate(supFee, supFeeDay, repay), fee = Math.round(amount * feeRate / 100);
      sup.querySelectorAll("[data-sup='feepct']").forEach(function (n) { n.textContent = pctText(feeRate); });
      sup.querySelectorAll("[data-sup='feepos']").forEach(function (n) { n.textContent = feeRate ? "+" + aud.format(fee) : "Not included"; });
      sup.querySelectorAll("[data-sup='total']").forEach(function (n) { n.textContent = feeRate ? aud.format(amount + fee) : aud.format(amount) + " plus fees"; });
    };
    supIn.addEventListener("input", supUpdate);
    if (supFee) { supFee.addEventListener("input", supUpdate); }
    if (supFeeDay) { supFeeDay.addEventListener("input", supUpdate); }
    supIn.addEventListener("blur", function () { var n = supMoney(supIn.value); supIn.value = n ? n.toLocaleString("en-AU") : ""; });
    sup.querySelectorAll("input[type='radio']").forEach(function (r) { r.addEventListener("change", supUpdate); });
    supUpdate();
  }

  /* ---------- Quote email subject from the page that linked here ---------- */
  var mailto = document.querySelector("[data-mailto]");
  if (mailto) {
    var names = {
      "invoice-finance": "Invoice finance", "invoice-factoring": "Invoice factoring", "invoice-discounting": "Invoice discounting",
      "selective-invoice-finance": "Single invoice finance", "supplier-finance": "Supplier finance",
      "trade-finance": "Trade finance", "purchase-order-finance": "Purchase order finance",
      "labour-hire": "Labour hire finance", "transport": "Transport invoice finance", "referral": "Client referral"
    };
    var prod = new URLSearchParams(window.location.search).get("product");
    if (prod && names[prod]) {
      mailto.href = mailto.href.replace(/subject=[^&]*/, "subject=" + encodeURIComponent("Quote request: " + names[prod]));
    }
  }

  /* ---------- Outbound contact tracking ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href^='mailto:'], a[href^='tel:']");
    if (a) { track("contact_click", { method: a.protocol.replace(":", "") }); }
    var q = e.target.closest && e.target.closest("a[href^='get-a-quote.html']");
    if (q) { track("quote_click", { location: q.getAttribute("data-loc") || "" }); }
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
