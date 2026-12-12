(function () {
  let fuse = null;
  let indexData = [];
  let debounceTimer = null;

  async function init() {
    const input = document.getElementById("search-input");
    const box = document.getElementById("search-results");
    const list = document.getElementById("search-results-list");
    const empty = document.getElementById("search-empty");
    const loading = document.getElementById("search-loading");

    if (!input || !box || !list || !empty || !loading) return;

    // 打开/关闭
    function openBox() { box.classList.remove("hidden"); }
    function closeBox() { box.classList.add("hidden"); }

    // 点击外部关闭
    document.addEventListener("click", (e) => {
      const wrap = document.getElementById("search-wrap");
      if (wrap && !wrap.contains(e.target)) closeBox();
    });

    input.addEventListener("focus", () => openBox());
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        input.value = "";
        render([]);
        closeBox();
      }
    });

    // 拉取索引
    loading.classList.remove("hidden");
    try {
      const indexUrl = window.__INDEX_JSON__ || "/index.json";
      const res = await fetch(indexUrl, { cache: "no-store" });
      indexData = await res.json();

      fuse = new Fuse(indexData, {
        includeScore: true,
        ignoreLocation: true,
        threshold: 0.2,
        minMatchCharLength: 2,
        keys: [
          { name: "title", weight: 0.55 },
          { name: "tags", weight: 0.20 },
          { name: "summary", weight: 0.15 },
          { name: "content", weight: 0.10 }
        ]
      });
    } catch (err) {
      // 索引失败时直接禁用输入
      input.placeholder = "搜索不可用（索引加载失败）";
      input.disabled = true;
    } finally {
      loading.classList.add("hidden");
    }

    function escapeHtml(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function highlight(text, q) {
      const escapedText = escapeHtml(text);
      if (!escapedText || !q) return escapedText;
      const escapedQuery = escapeHtml(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return escapedText.replace(new RegExp(escapedQuery, "ig"), (m) => `<mark class="bg-yellow-200/60 rounded px-1">${m}</mark>`);
    }

    function render(results, q = "") {
      list.innerHTML = "";
      if (!q || q.length < 2) {
        empty.textContent = "输入至少 2 个字符开始搜索";
        empty.classList.remove("hidden");
        return;
      }
      if (!results || results.length === 0) {
        empty.textContent = `未找到与「${q}」相关的文章`;
        empty.classList.remove("hidden");
        return;
      }
      empty.classList.add("hidden");

      // 只展示前 8 条
      results.slice(0, 8).forEach((r) => {
        const item = r.item || r;
        const title = highlight(item.title, q);
        const summaryRaw = (item.summary || item.content || "").slice(0, 90);
        const summary = highlight(summaryRaw, q);

        const tags = (item.tags || []).slice(0, 5).map(t =>
          `<span class="text-xs bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 px-2 py-0.5 rounded">${escapeHtml(t)}</span>`
        ).join("");

        const li = document.createElement("li");
        li.innerHTML = `
          <a class="block p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800/80 transition-colors" href="${escapeHtml(item.relpermalink)}">
            <div class="text-sm font-semibold text-gray-800 dark:text-slate-100 break-words">${title}</div>
            <div class="text-xs text-gray-500 dark:text-slate-400 mt-1 line-clamp-2 break-words">${summary}</div>
            <div class="mt-2 flex gap-2 flex-wrap">${tags}</div>
          </a>
        `;
        list.appendChild(li);
      });
    }

    input.addEventListener("input", () => {
      if (!fuse) return;

      const q = input.value.trim();
      openBox();

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (q.length < 2) {
          render([]);
          return;
        }
        const results = fuse.search(q);
        render(results, q);
      }, 120);
    });

    // 初始空态
    render([]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
