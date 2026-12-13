(function () {
  const modal = document.getElementById("contact-modal");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const interestInput = document.getElementById("customer-interest");
  const phoneInput = document.getElementById("customer-phone");
  const contactForm = document.getElementById("popup-contact-form");
  const formFeedback = document.getElementById("form-feedback");

  const GITHUB_OWNER = "thaosieuthanh";
  const GITHUB_REPO = "myprint-vn";
  const GITHUB_BRANCH = "main";

  function openContactModal(interestLabel = "") {
    if (!modal) return;
    if (interestInput) interestInput.value = interestLabel;
    if (formFeedback) {
      formFeedback.hidden = true;
      formFeedback.textContent = "";
    }
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    setTimeout(() => {
      if (phoneInput) phoneInput.focus();
    }, 60);
  }

  function closeContactModal() {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest(".open-contact-modal");
    if (trigger) {
      e.preventDefault();
      openContactModal(trigger.getAttribute("data-interest") || "");
    }
  });

  if (closeModalBtn) closeModalBtn.addEventListener("click", closeContactModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeContactModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeContactModal();
  });

  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      const actionUrl = contactForm.getAttribute("action") || "";
      if (!actionUrl || actionUrl.includes("your-form-id")) {
        e.preventDefault();
        if (formFeedback) {
          formFeedback.hidden = false;
          formFeedback.textContent =
            "Đã ghi nhận thông tin trên bản mẫu. Vui lòng gắn mã Formspree thật hoặc gọi 0922672828 để nhận phản hồi ngay.";
        }
        return;
      }

      e.preventDefault();
      try {
        const res = await fetch(actionUrl, {
          method: "POST",
          body: new FormData(contactForm),
          headers: { Accept: "application/json" }
        });
        if (res.ok) {
          contactForm.reset();
          if (formFeedback) {
            formFeedback.hidden = false;
            formFeedback.textContent =
              "Gửi yêu cầu thành công! MYPRINT sẽ liên hệ lại với bạn sớm nhất.";
          }
        } else {
          throw new Error("Submit error");
        }
      } catch (_) {
        if (formFeedback) {
          formFeedback.hidden = false;
          formFeedback.textContent =
            "Chưa gửi được qua form. Bạn vui lòng gọi trực tiếp 0922672828 hoặc chat Zalo để được hỗ trợ ngay.";
        }
      }
    });
  }

  function extractYouTubeId(url = "") {
    const match = url.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    return match ? match[1] : "";
  }

  // Lấy danh sách file .json trong thư mục data/<folder> qua GitHub API (dự phòng đọc index.json)
  async function listFolderJsonFiles(folderName) {
    try {
      const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/data/${folderName}?ref=${GITHUB_BRANCH}`;
      const res = await fetch(apiUrl, { cache: "no-store" });
      if (res.ok) {
        const entries = await res.json();
        if (Array.isArray(entries)) {
          return entries
            .filter((f) => f && f.type === "file" && f.name.endsWith(".json") && f.name !== "index.json")
            .map((f) => f.name);
        }
      }
    } catch (_) {}

    try {
      const idxRes = await fetch(`/data/${folderName}/index.json`, { cache: "no-store" });
      if (idxRes.ok) {
        const idxData = await idxRes.json();
        if (Array.isArray(idxData)) {
          return idxData.filter((name) => typeof name === "string" && name !== "index.json");
        }
      }
    } catch (_) {}

    return [];
  }

  async function fetchCollectionItems(folderName) {
    const files = await listFolderJsonFiles(folderName);
    const items = [];
    for (const file of files) {
      try {
        const r = await fetch(`/data/${folderName}/${file}?t=${Date.now()}`, { cache: "no-store" });
        if (r.ok) {
          const data = await r.json();
          if (data && typeof data === "object" && data.published !== false) {
            items.push(data);
          }
        }
      } catch (_) {}
    }
    return items;
  }

  async function loadSettings() {
    try {
      const res = await fetch(`/data/settings.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const s = await res.json();

      if (s.logo) {
        const logoEl = document.getElementById("site-logo");
        if (logoEl) logoEl.src = s.logo;
      }
      if (s.banner_price) {
        const el = document.getElementById("banner-price");
        if (el) el.textContent = s.banner_price;
      }
      if (s.hero_title) {
        const el = document.getElementById("hero-title");
        if (el) el.textContent = s.hero_title;
      }
      if (s.hero_subtitle) {
        const el = document.getElementById("hero-subtitle");
        if (el) el.textContent = s.hero_subtitle;
      }
      if (s.hotline) {
        const cleanPhone = s.hotline.replace(/[^0-9]/g, "");
        const hText = document.getElementById("contact-hotline-text");
        if (hText) hText.textContent = s.hotline;
        const fPhone = document.getElementById("footer-phone");
        if (fPhone) {
          fPhone.textContent = s.hotline;
          fPhone.href = `tel:${cleanPhone}`;
        }
        const zHero = document.getElementById("zalo-link-hero");
        if (zHero) zHero.href = `https://zalo.me/${cleanPhone}`;
      }
      if (s.email) {
        const eText = document.getElementById("contact-email-text");
        if (eText) eText.textContent = s.email;
        const fEmail = document.getElementById("footer-email");
        if (fEmail) {
          fEmail.textContent = s.email;
          fEmail.href = `mailto:${s.email}`;
        }
      }
      if (s.address) {
        const fAddr = document.getElementById("footer-address");
        if (fAddr) fAddr.textContent = s.address;
        const fAddrCopy = document.getElementById("footer-address-copy");
        if (fAddrCopy) fAddrCopy.textContent = s.address;
      }
      if (s.company_name) {
        const fComp = document.getElementById("footer-company");
        if (fComp) fComp.textContent = s.company_name;
        const fBrand = document.getElementById("footer-brand-name");
        if (fBrand) fBrand.textContent = s.company_name;
      }
    } catch (_) {}
  }

  async function loadMachines() {
    const container = document.getElementById("machines-list");
    if (!container) return;

    const items = await fetchCollectionItems("machines");
    if (!items.length) {
      container.innerHTML = `<div class="empty-state">
        <p>Danh sách máy cho thuê đang được cập nhật trên hệ thống quản trị.</p>
        <button type="button" class="btn btn-primary open-contact-modal" data-interest="Yêu cầu tư vấn dòng máy cho thuê">Liên hệ để có giá tốt nhất</button>
      </div>`;
      return;
    }

    container.innerHTML = items
      .map((m) => {
        const label = m.price_label || "Liên hệ để có giá tốt nhất";
        const cta = m.cta_text || "Liên hệ";
        const specsHtml = Array.isArray(m.specs) && m.specs.length
          ? `<ul class="card-list">${m.specs.map((x) => `<li>${x}</li>`).join("")}</ul>`
          : "";
        return `<article class="card">
          <div>
            ${m.image ? `<img class="card-img" src="${m.image}" alt="${m.title || ""}" />` : ""}
            ${m.category ? `<span class="badge-cat" style="margin-top:12px;">${m.category}</span>` : ""}
            <h3 class="card-title" style="margin-top:8px;">${m.title || ""}</h3>
            <div class="price-contact-label" style="margin-top:6px;">${label}</div>
            ${specsHtml}
          </div>
          <button type="button" class="btn btn-primary btn-block open-contact-modal" data-interest="Thuê máy: ${m.title || ""}">${cta}</button>
        </article>`;
      })
      .join("");
  }

  async function loadPackages() {
    const container = document.getElementById("packages-list");
    if (!container) return;

    const items = await fetchCollectionItems("packages");
    if (!items.length) {
      container.innerHTML = `<div class="empty-state">
        <p>Các gói thuê máy đang được cập nhật trên hệ thống quản trị.</p>
        <button type="button" class="btn btn-primary open-contact-modal" data-interest="Tư vấn gói thuê máy">Liên hệ để có giá tốt nhất</button>
      </div>`;
      return;
    }

    container.innerHTML = items
      .map((p) => {
        const label = p.price_label || "Liên hệ để có giá tốt nhất";
        const featHtml = Array.isArray(p.features) && p.features.length
          ? `<ul class="card-list">${p.features.map((x) => `<li>${x}</li>`).join("")}</ul>`
          : "";
        return `<article class="card ${p.featured ? "featured" : ""}">
          <div>
            <h3 class="card-title">${p.title || ""}</h3>
            <div class="price-contact-label" style="margin:8px 0 10px;">${label}</div>
            ${featHtml}
          </div>
          <button type="button" class="btn btn-primary btn-block open-contact-modal" data-interest="Gói thuê: ${p.title || ""}">Liên hệ</button>
        </article>`;
      })
      .join("");
  }

  let allVideos = [];
  let activeCategory = "Tất cả";
  let searchQuery = "";

  function renderVideos() {
    const container = document.getElementById("videos-list");
    if (!container) return;

    const filtered = allVideos.filter((v) => {
      const matchCat = activeCategory === "Tất cả" || v.category === activeCategory;
      const haystack = `${v.title || ""} ${v.models || ""} ${v.category || ""}`.toLowerCase();
      const matchSearch = !searchQuery || haystack.includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });

    if (!filtered.length) {
      container.innerHTML = `<div class="empty-state">
        <p>Chưa có video hướng dẫn phù hợp. Bạn có thể thêm video YouTube trực tiếp trong mục quản trị.</p>
      </div>`;
      return;
    }

    container.innerHTML = filtered
      .map((v) => {
        const vid = extractYouTubeId(v.youtube_url || "");
        const embedHtml = vid
          ? `<div class="video-embed"><iframe src="https://www.youtube-nocookie.com/embed/${vid}" title="${v.title || "Hướng dẫn sửa chữa"}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`
          : `<div class="empty-state"><p>Link YouTube chưa hợp lệ</p></div>`;

        const stepsHtml = Array.isArray(v.steps) && v.steps.length
          ? `<ul class="card-list">${v.steps.map((s) => `<li>${s}</li>`).join("")}</ul>`
          : "";

        return `<article class="card">
          <div>
            ${embedHtml}
            ${v.category ? `<span class="badge-cat" style="margin-top:12px;">${v.category}</span>` : ""}
            <h3 class="card-title" style="margin-top:8px;">${v.title || ""}</h3>
            ${v.models ? `<div class="video-models" style="margin:4px 0 8px;">Áp dụng: ${v.models}</div>` : ""}
            ${stepsHtml}
          </div>
          <button type="button" class="btn btn-outline btn-block open-contact-modal" data-interest="Hỗ trợ kỹ thuật: ${v.title || ""}">Liên hệ hỗ trợ kỹ thuật</button>
        </article>`;
      })
      .join("");
  }

  async function loadVideos() {
    allVideos = await fetchCollectionItems("videos");
    renderVideos();
  }

  document.querySelectorAll(".filter-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.getAttribute("data-category") || "Tất cả";
      renderVideos();
    });
  });

  const searchInput = document.getElementById("video-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value.trim();
      renderVideos();
    });
  }

  loadSettings();
  loadMachines();
  loadPackages();
  loadVideos();
})();
