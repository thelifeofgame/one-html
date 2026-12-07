// OneHTML /launch page interaction module (CSP-safe: zero inline script or onclick)
(function initLaunchPage() {
  const form = document.getElementById("launch-lead-form");
  const modeButtons = document.querySelectorAll("[data-launch-mode]");
  const modeInput = document.getElementById("launch-mode-input");
  const workFieldWrap = document.getElementById("launch-work-field-wrap");
  const amountFieldWrap = document.getElementById("launch-amount-field-wrap");
  const amountInput = document.getElementById("launch-amount-input");
  const noteInput = document.getElementById("launch-note-input");
  const submitBtn = document.getElementById("launch-submit-btn");
  const feedbackEl = document.getElementById("launch-form-feedback");
  const langToggleBtn = document.getElementById("launch-lang-toggle");

  let lang =
    localStorage.getItem("onehtml.lang") ||
    (navigator.language && navigator.language.startsWith("zh") ? "zh" : "en");

  function t(en, zh) {
    return lang === "zh" ? zh : en;
  }

  function applyLanguage() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    if (langToggleBtn) {
      langToggleBtn.textContent = lang === "zh" ? "EN" : "中文";
    }
    document.querySelectorAll("[data-i18n-en]").forEach((el) => {
      const text = lang === "zh" ? el.dataset.i18nZh : el.dataset.i18nEn;
      if (text) el.textContent = text;
    });
    document.querySelectorAll("[data-placeholder-en]").forEach((el) => {
      const ph = lang === "zh" ? el.dataset.placeholderZh : el.dataset.placeholderEn;
      if (ph) el.setAttribute("placeholder", ph);
    });
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", () => {
      lang = lang === "en" ? "zh" : "en";
      try {
        localStorage.setItem("onehtml.lang", lang);
      } catch {}
      applyLanguage();
    });
  }

  function setMode(nextMode, presetOffer = "") {
    if (!modeInput) return;
    const isPro = nextMode === "pro";
    modeInput.value = isPro ? "pro" : "sponsor";

    modeButtons.forEach((btn) => {
      const active =
        btn.dataset.launchMode === nextMode &&
        (!presetOffer || btn.dataset.launchPreset === presetOffer);
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (workFieldWrap) {
      workFieldWrap.hidden = false;
    }
    if (amountFieldWrap && amountInput) {
      if (isPro) {
        amountInput.value = "5";
        amountFieldWrap.hidden = true;
      } else {
        amountFieldWrap.hidden = false;
        if (presetOffer === "paid") {
          amountInput.value = "15";
        } else {
          amountInput.value = "5";
        }
      }
    }
    if (noteInput) {
      if (isPro) {
        if (!noteInput.value || noteInput.value.includes("Launch Week")) {
          noteInput.value = t(
            "Interested in Pro: watermark-free iframe embed & custom domain binding",
            "预订 Pro 席位：无水印嵌入 & 自定义域名绑定",
          );
        }
      } else if (presetOffer === "free") {
        noteInput.value = t(
          "Launch Week Free Claim — 7-day homepage & leaderboard spotlight",
          "申请首发月免费 7 天首页与排行榜置顶认领",
        );
      } else if (presetOffer === "paid") {
        noteInput.value = t(
          "Featured Sponsor Spotlight ($5+ / 7 days priority placement)",
          "申请 Featured Sponsor 优先置顶展示（$5+ / 7 天）",
        );
      }
    }
    if (submitBtn) {
      submitBtn.textContent = isPro
        ? t(
            "Reserve Pro Early-Bird Spot · No Payment Today",
            "免费锁定 Pro 早鸟预订席位 · 今日不扣款",
          )
        : t(
            "Submit Spotlight Claim · No Payment Collected",
            "提交置顶展示申请 · 暂不扣款",
          );
    }
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setMode(btn.dataset.launchMode || "sponsor", btn.dataset.launchPreset || "");
      form?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  document.querySelectorAll("[data-claim-work]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const workId = btn.dataset.claimWork;
      const select = document.getElementById("launch-work-select");
      if (select && workId) {
        select.value = workId;
      }
      setMode("sponsor", "free");
      form?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!submitBtn) return;
      submitBtn.disabled = true;
      if (feedbackEl) {
        feedbackEl.hidden = true;
        feedbackEl.className = "launch-feedback";
        feedbackEl.textContent = "";
      }

      const formData = new FormData(form);
      const mode = formData.get("mode") === "pro" ? "pro" : "sponsor";
      const work_id = String(formData.get("work_id") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const rawAmount = Number(formData.get("amount") || 5);
      const amount_cents = mode === "pro" ? 500 : Math.max(500, Math.round(rawAmount * 100));
      const note = String(formData.get("note") || "").trim();

      try {
        const res = await fetch("/api/sponsors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            work_id,
            email,
            amount_cents,
            note,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || t("Submission failed. Please try again.", "提交未成功，请稍后重试。"));
        }
        form.reset();
        setMode(mode);
        if (feedbackEl) {
          feedbackEl.hidden = false;
          feedbackEl.className = "launch-feedback is-success";
          feedbackEl.textContent =
            mode === "pro"
              ? t(
                  "Pro Early-Bird reservation saved! No payment was collected. We will reach out to your email when Pro rolls out.",
                  "Pro 早鸟预订已成功保存！未产生任何扣款，功能上线时我们将第一时间通过邮件通知你。",
                )
              : t(
                  "Spotlight claim submitted! No payment was collected. An administrator will review your request shortly.",
                  "7 天置顶展示申请已提交！未产生任何扣款，管理员将尽快完成人工审核。",
                );
        }
      } catch (err) {
        if (feedbackEl) {
          feedbackEl.hidden = false;
          feedbackEl.className = "launch-feedback is-error";
          feedbackEl.textContent = err.message || t("Something went wrong.", "提交失败，请重试。");
        }
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  applyLanguage();
})();
