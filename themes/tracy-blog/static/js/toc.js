// themes/tracy-blog/static/js/toc.js
(function () {
  function cloneLink(a) {
    const link = a.cloneNode(true);
    // 清理少数标题中残余的 ** 符号，保持大纲干净
    if (link.textContent && link.textContent.includes("**")) {
      link.textContent = link.textContent.replace(/\*\*/g, "");
    }
    return link;
  }

  function build(node) {
    // node: UL -> 转成可折叠的 details/summary 结构
    const frag = document.createDocumentFragment();

    Array.from(node.children).forEach((li) => {
      const a = li.querySelector(":scope > a");
      const childUl = li.querySelector(":scope > ul");
      if (!a) {
        if (childUl) {
          frag.appendChild(build(childUl));
        }
        return;
      }

      if (childUl) {
        const details = document.createElement("details");
        details.open = true;

        const summary = document.createElement("summary");

        const arrow = document.createElement("span");
        arrow.className = "toc-arrow";
        arrow.textContent = "▸";

        const link = cloneLink(a);
        link.addEventListener("click", (e) => {
          e.stopPropagation();
        });

        summary.appendChild(arrow);
        summary.appendChild(link);

        const children = document.createElement("div");
        children.className = "toc-children";
        children.appendChild(build(childUl));

        details.appendChild(summary);
        details.appendChild(children);

        frag.appendChild(details);
      } else {
        const item = document.createElement("div");
        item.className = "toc-leaf";
        item.appendChild(cloneLink(a));
        frag.appendChild(item);
      }
    });

    return frag;
  }

  function initScrollSpy(desktopToc, mobileToc, scrollContainer) {
    const desktopLinks = Array.from(desktopToc.querySelectorAll('a[href^="#"]'));
    if (desktopLinks.length === 0) return;

    const entries = desktopLinks
      .map((link) => {
        const rawHref = link.getAttribute("href");
        if (!rawHref || rawHref.length < 2) return null;
        let id = rawHref.slice(1);
        try {
          id = decodeURIComponent(id);
        } catch (_) {}
        const heading = document.getElementById(id);
        if (!heading) return null;
        const mobileLink = mobileToc
          ? mobileToc.querySelector(`a[href="${CSS.escape ? rawHref.replace(/"/g, '\\"') : rawHref}"]`)
          : null;
        return { id, heading, link, mobileLink };
      })
      .filter(Boolean);

    if (entries.length === 0) return;

    let activeId = null;
    let ticking = false;

    function setActive(entry) {
      if (!entry || entry.id === activeId) return;
      activeId = entry.id;

      entries.forEach((item) => {
        const isCurrent = item.id === activeId;
        item.link.classList.toggle("toc-active", isCurrent);
        if (item.mobileLink) {
          item.mobileLink.classList.toggle("toc-active", isCurrent);
        }
      });

      // 自动展开当前项所在的折叠父级
      let parent = entry.link.closest("details");
      while (parent) {
        parent.open = true;
        parent = parent.parentElement ? parent.parentElement.closest("details") : null;
      }

      // 保持高亮项在大纲滚动容器可视范围内
      if (scrollContainer && !scrollContainer.classList.contains("hidden")) {
        const containerRect = scrollContainer.getBoundingClientRect();
        const linkRect = entry.link.getBoundingClientRect();
        if (linkRect.top < containerRect.top + 16 || linkRect.bottom > containerRect.bottom - 16) {
          const targetTop =
            entry.link.offsetTop - scrollContainer.clientHeight / 2 + entry.link.clientHeight / 2;
          scrollContainer.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
        }
      }
    }

    function update() {
      ticking = false;
      const offset = 115;
      let current = entries[0];

      for (let i = 0; i < entries.length; i++) {
        if (entries[i].heading.getBoundingClientRect().top <= offset) {
          current = entries[i];
        } else {
          break;
        }
      }

      // 滚到页面最底部时高亮最后一个章节
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        current = entries[entries.length - 1];
      }

      setActive(current);
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );

    update();
  }

  function initMobileDrawer(mobileToc) {
    const trigger = document.getElementById("mobile-toc-trigger");
    const drawer = document.getElementById("mobile-toc-drawer");
    const backdrop = document.getElementById("mobile-toc-backdrop");
    const closeBtn = document.getElementById("mobile-toc-close");

    if (!trigger || !drawer || !mobileToc) return;

    function openDrawer() {
      drawer.classList.remove("hidden");
      trigger.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
    }

    function closeDrawer() {
      drawer.classList.add("hidden");
      trigger.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    }

    trigger.addEventListener("click", openDrawer);
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    mobileToc.addEventListener("click", (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (link) {
        closeDrawer();
      }
    }, true);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !drawer.classList.contains("hidden")) {
        closeDrawer();
      }
    });
  }

  function transformToc() {
    const tocWrap = document.getElementById("toc");
    if (!tocWrap) return;

    const tocNav = tocWrap.querySelector("#TableOfContents");
    if (!tocNav) return;

    const rootUl = tocNav.querySelector(":scope > ul");
    if (!rootUl) return;

    const desktopFrag = build(rootUl);
    const mobileFrag = desktopFrag.cloneNode(true);

    tocNav.innerHTML = "";
    tocNav.appendChild(desktopFrag);

    const mobileToc = document.getElementById("mobile-toc-body");
    if (mobileToc) {
      mobileToc.innerHTML = "";
      mobileToc.appendChild(mobileFrag);
      // 给克隆后的链接重新绑定 stopPropagation
      mobileToc.querySelectorAll("summary a").forEach((a) => {
        a.addEventListener("click", (e) => e.stopPropagation());
      });
    }

    const toggleBtn = document.getElementById("toc-toggle");
    const scroll = document.getElementById("toc-scroll");
    const KEY = "toc_hidden";

    function applyHidden(hidden) {
      if (!scroll || !toggleBtn) return;

      const openIcon = document.getElementById("toc-eye-open");
      const closedIcon = document.getElementById("toc-eye-closed");

      if (hidden) {
        scroll.classList.add("hidden");
        openIcon && openIcon.classList.add("hidden");
        closedIcon && closedIcon.classList.remove("hidden");
      } else {
        scroll.classList.remove("hidden");
        openIcon && openIcon.classList.remove("hidden");
        closedIcon && closedIcon.classList.add("hidden");
      }
    }

    if (toggleBtn && scroll) {
      const saved = localStorage.getItem(KEY);
      applyHidden(saved === "1");

      toggleBtn.addEventListener("click", () => {
        const hidden = !scroll.classList.contains("hidden");
        localStorage.setItem(KEY, hidden ? "1" : "0");
        applyHidden(hidden);
      });
    }

    initScrollSpy(tocWrap, mobileToc, scroll);
    initMobileDrawer(mobileToc);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", transformToc);
  } else {
    transformToc();
  }
})();
