// themes/tracy-blog/static/js/article-enhancements.js
(function () {
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function enhanceCodeBlocks() {
    const pres = document.querySelectorAll(".markdown-body pre");
    pres.forEach((pre) => {
      if (pre.closest(".code-block-wrapper") || pre.closest(".mermaid")) return;

      const code = pre.querySelector("code");
      let lang = "";
      if (code) {
        lang = code.getAttribute("data-lang") || "";
        if (!lang && code.className) {
          const match = code.className.match(/language-([a-zA-Z0-9_+-]+)/);
          if (match) lang = match[1];
        }
      }
      const displayLang = lang ? lang.toUpperCase() : "CODE";

      const target = pre.parentElement && pre.parentElement.classList.contains("highlight")
        ? pre.parentElement
        : pre;

      const wrapper = document.createElement("div");
      wrapper.className = "code-block-wrapper";

      const header = document.createElement("div");
      header.className = "code-block-header";

      const langBadge = document.createElement("span");
      langBadge.className = "code-lang";
      langBadge.textContent = displayLang;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "code-copy-btn";
      copyBtn.setAttribute("aria-label", "复制代码");
      copyBtn.innerHTML = `
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
        </svg>
        <span>复制</span>
      `;

      let timer = null;
      copyBtn.addEventListener("click", () => {
        const text = (code ? code.innerText : pre.innerText).replace(/\n$/, "");
        copyText(text).then(() => {
          copyBtn.classList.add("copied");
          const label = copyBtn.querySelector("span");
          if (label) label.textContent = "已复制";
          clearTimeout(timer);
          timer = setTimeout(() => {
            copyBtn.classList.remove("copied");
            if (label) label.textContent = "复制";
          }, 1800);
        }).catch(() => {
          const label = copyBtn.querySelector("span");
          if (label) label.textContent = "复制失败";
          clearTimeout(timer);
          timer = setTimeout(() => {
            if (label) label.textContent = "复制";
          }, 1800);
        });
      });

      header.appendChild(langBadge);
      header.appendChild(copyBtn);

      target.parentNode.insertBefore(wrapper, target);
      wrapper.appendChild(header);
      wrapper.appendChild(target);
    });
  }

  function initDiagramLightbox() {
    const mermaidNodes = document.querySelectorAll(".markdown-body .mermaid");
    if (mermaidNodes.length === 0) return;

    let overlay = null;
    let stage = null;
    let scaleLabel = null;
    let currentScale = 1;

    function ensureModal() {
      if (overlay) return;
      overlay = document.createElement("div");
      overlay.id = "diagram-lightbox";
      overlay.className = "fixed inset-0 z-50 hidden bg-slate-900/75 backdrop-blur-sm flex flex-col items-center justify-center p-4";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "图表放大预览");

      overlay.innerHTML = `
        <div class="w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
            <span class="text-sm font-semibold text-gray-700">图表放大预览</span>
            <div class="flex items-center gap-2">
              <button type="button" id="lb-zoom-out" class="px-2.5 py-1 text-xs font-medium bg-white border border-gray-200 rounded-md hover:bg-gray-100 text-gray-700">－</button>
              <span id="lb-scale" class="text-xs font-mono text-gray-500 min-w-[44px] text-center">100%</span>
              <button type="button" id="lb-zoom-in" class="px-2.5 py-1 text-xs font-medium bg-white border border-gray-200 rounded-md hover:bg-gray-100 text-gray-700">＋</button>
              <button type="button" id="lb-reset" class="px-2.5 py-1 text-xs font-medium bg-white border border-gray-200 rounded-md hover:bg-gray-100 text-gray-700">重置</button>
              <button type="button" id="lb-close" aria-label="关闭预览" class="ml-2 px-2.5 py-1 text-xs font-medium bg-gray-800 text-white rounded-md hover:bg-gray-700">关闭</button>
            </div>
          </div>
          <div id="lb-stage-wrap" class="overflow-auto p-6 bg-white flex-1">
            <div id="lb-stage" class="inline-block origin-top-left transition-transform duration-150"></div>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      stage = overlay.querySelector("#lb-stage");
      scaleLabel = overlay.querySelector("#lb-scale");

      function applyScale() {
        if (!stage || !scaleLabel) return;
        stage.style.transform = `scale(${currentScale})`;
        scaleLabel.textContent = `${Math.round(currentScale * 100)}%`;
      }

      function closeModal() {
        overlay.classList.add("hidden");
        document.body.style.overflow = "";
      }

      overlay.querySelector("#lb-zoom-in").addEventListener("click", () => {
        currentScale = Math.min(2.5, +(currentScale + 0.25).toFixed(2));
        applyScale();
      });
      overlay.querySelector("#lb-zoom-out").addEventListener("click", () => {
        currentScale = Math.max(0.5, +(currentScale - 0.25).toFixed(2));
        applyScale();
      });
      overlay.querySelector("#lb-reset").addEventListener("click", () => {
        currentScale = 1;
        applyScale();
      });
      overlay.querySelector("#lb-close").addEventListener("click", closeModal);
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !overlay.classList.contains("hidden")) {
          closeModal();
        }
      });

      overlay._openWithSvg = (svg) => {
        const clone = svg.cloneNode(true);
        const viewBox = clone.getAttribute("viewBox");
        if (viewBox) {
          const parts = viewBox.split(/[\s,]+/).map(Number);
          if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
            clone.style.width = `${Math.max(parts[2], 720)}px`;
            clone.style.maxWidth = "none";
            clone.style.height = "auto";
          }
        } else {
          clone.style.maxWidth = "none";
          clone.style.minWidth = "720px";
        }
        stage.innerHTML = "";
        stage.appendChild(clone);
        currentScale = 1;
        applyScale();
        overlay.classList.remove("hidden");
        document.body.style.overflow = "hidden";
      };
    }

    mermaidNodes.forEach((node) => {
      if (node.parentElement && node.parentElement.classList.contains("mermaid-wrapper")) return;

      const wrapper = document.createElement("div");
      wrapper.className = "mermaid-wrapper";

      const zoomBtn = document.createElement("button");
      zoomBtn.type = "button";
      zoomBtn.className = "mermaid-zoom-btn";
      zoomBtn.setAttribute("aria-label", "放大查看图表");
      zoomBtn.innerHTML = `
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7"></path>
        </svg>
        <span>放大</span>
      `;

      const openDiagram = () => {
        const svg = node.querySelector("svg");
        if (!svg) return;
        ensureModal();
        overlay._openWithSvg(svg);
      };

      zoomBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openDiagram();
      });
      node.addEventListener("click", openDiagram);

      node.parentNode.insertBefore(wrapper, node);
      wrapper.appendChild(zoomBtn);
      wrapper.appendChild(node);
    });
  }

  function initBackToTop() {
    const btn = document.getElementById("back-to-top");
    if (!btn) return;

    function updateVisibility() {
      const show = window.scrollY > 300;
      btn.classList.toggle("hidden", !show);
    }

    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();

    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function init() {
    enhanceCodeBlocks();
    initDiagramLightbox();
    initBackToTop();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
