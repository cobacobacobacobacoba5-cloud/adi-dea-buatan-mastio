(() => {
  const cfg = window.INVITATION_CONFIG;
  const params = new URLSearchParams(window.location.search);

  // 1. Personalisasi Nama Tamu & Kode QR (?qr=... atau ?to=...)
  const qrParam = (params.get("qr") || "").trim();
  const toParam = (params.get("to") || "").trim();
  const mappedName = qrParam && cfg.guestMap[qrParam.toLowerCase()];
  const guestName = toParam || mappedName || "Tamu Undangan";
  const guestCode = qrParam || `AD-${guestName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 14) || "guest"}`;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText("cover-guest-name", guestName);
  setText("qr-guest-label", guestName);
  setText("qr-code-text", guestCode);
  if (qrParam) {
    const codeEl = document.getElementById("cover-guest-code");
    codeEl.textContent = `Kode Tamu: ${qrParam}`;
    codeEl.hidden = false;
  }

  // Isi data dari config.js
  setText("hero-date", cfg.event.displayDate);
  setText("quote-text", `“${cfg.quote.text}”`);
  setText("quote-source", cfg.quote.source);
  setText("groom-name", cfg.couple.groom.fullName);
  setText("groom-parents", cfg.couple.groom.parents);
  setText("bride-name", cfg.couple.bride.fullName);
  setText("bride-parents", cfg.couple.bride.parents);

  ["akad", "resepsi"].forEach((key) => {
    const ev = cfg.event[key];
    setText(`${key}-title`, ev.title);
    setText(`${key}-date`, ev.date);
    setText(`${key}-time`, ev.time);
    setText(`${key}-venue`, ev.venue);
    setText(`${key}-address`, ev.address);
    const link = document.getElementById(`${key}-maps`);
    if (link) link.href = ev.mapsUrl;
  });

  // Google Calendar & .ics
  const cal = cfg.event.calendar;
  const gcalUrl = new URL("https://calendar.google.com/calendar/render");
  gcalUrl.searchParams.set("action", "TEMPLATE");
  gcalUrl.searchParams.set("text", cal.title);
  gcalUrl.searchParams.set("dates", `${cal.startUtc}/${cal.endUtc}`);
  gcalUrl.searchParams.set("details", cal.details);
  gcalUrl.searchParams.set("location", cal.location);
  document.getElementById("gcal-link").href = gcalUrl.toString();

  document.getElementById("ics-btn").addEventListener("click", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//AdiDeaWedding//ID",
      "BEGIN:VEVENT",
      `DTSTART:${cal.startUtc}`,
      `DTEND:${cal.endUtc}`,
      `SUMMARY:${cal.title}`,
      `DESCRIPTION:${cal.details}`,
      `LOCATION:${cal.location}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "wedding-adi-dea.ics";
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("File kalender .ics berhasil diunduh");
  });

  // 2. Buka Undangan & Audio
  const cover = document.getElementById("cover");
  const audio = document.getElementById("bg-audio");
  const musicBtn = document.getElementById("music-toggle");
  let isPlaying = false;

  if (cfg.musicUrl) {
    audio.src = cfg.musicUrl;
  }

  const toggleMusic = (forcePlay = false) => {
    if (!cfg.musicUrl) {
      if (!forcePlay) showToast("Tambahkan file MP3 di config.js untuk memutar musik");
      return;
    }
    if (isPlaying && !forcePlay) {
      audio.pause();
      isPlaying = false;
      musicBtn.classList.remove("playing");
    } else {
      audio.play().then(() => {
        isPlaying = true;
        musicBtn.classList.add("playing");
      }).catch(() => {});
    }
  };

  document.getElementById("open-invitation-btn").addEventListener("click", () => {
    cover.classList.add("is-open");
    document.body.classList.remove("locked");
    toggleMusic(true);
  });

  musicBtn.addEventListener("click", () => toggleMusic(false));

  // 3. Countdown
  const targetTs = new Date(cfg.event.isoDate).getTime();
  const updateCountdown = () => {
    const diff = Math.max(0, targetTs - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    setText("cd-days", String(d).padStart(2, "0"));
    setText("cd-hours", String(h).padStart(2, "0"));
    setText("cd-mins", String(m).padStart(2, "0"));
    setText("cd-secs", String(s).padStart(2, "0"));
  };
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // 4. Love Story
  setText("story-intro", cfg.loveStoryIntro || "");
  const storyWrap = document.getElementById("story-timeline");
  cfg.loveStory.forEach((item) => {
    const el = document.createElement("article");
    el.className = "story-item reveal";
    el.innerHTML = `
      <span class="story-year">${escapeHtml(item.year)}</span>
      <h4>${escapeHtml(item.phase)}</h4>
      <p class="muted">${escapeHtml(item.text)}</p>
    `;
    storyWrap.appendChild(el);
  });

  // 5. Galeri & Lightbox
  const galleryWrap = document.getElementById("gallery-grid");
  const lightbox = document.getElementById("lightbox");
  const lbContent = document.getElementById("lightbox-content");
  const lbCaption = document.getElementById("lightbox-caption");

  cfg.gallery.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gallery-tile reveal";
    btn.innerHTML = item.src
      ? `<img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" loading="lazy"><span class="gallery-caption-bar">${escapeHtml(item.caption)}</span>`
      : `<div class="gallery-placeholder">0${idx + 1}</div><span class="gallery-caption-bar">${escapeHtml(item.caption)}</span>`;
    btn.addEventListener("click", () => {
      lbContent.innerHTML = item.src
        ? `<img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}">`
        : `<div class="lightbox-placeholder">Foto 0${idx + 1}</div>`;
      lbCaption.textContent = item.caption;
      lightbox.hidden = false;
    });
    galleryWrap.appendChild(btn);
  });

  const closeLightbox = () => { lightbox.hidden = true; };
  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLightbox(); });

  // 6. Generator Visual QR Pass Unik (Canvas ringan 0 dependency)
  // Catatan: Untuk scanner QR standar di hari-H, kita bisa pasang encoder QR ISO lengkap (1 file ~4KB).
  renderGuestPassMatrix(document.getElementById("qr-canvas"), `${guestCode}|${guestName}`);
  document.getElementById("download-qr-btn").addEventListener("click", () => {
    const canvas = document.getElementById("qr-canvas");
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `qr-${guestCode}.png`;
    a.click();
    showToast("Gambar QR tamu berhasil disimpan");
  });

  // 7. Amplop Digital
  const giftWrap = document.getElementById("gift-list");
  cfg.gifts.forEach((gift) => {
    const card = document.createElement("article");
    card.className = "gift-card reveal";
    card.innerHTML = `
      <div class="gift-bank">${escapeHtml(gift.bank)}</div>
      <div class="gift-number">${escapeHtml(gift.number)}</div>
      <div class="gift-holder">${escapeHtml(gift.holder)}</div>
      <button type="button" class="btn-copy">Salin Nomor Rekening</button>
    `;
    card.querySelector(".btn-copy").addEventListener("click", () => {
      const cleanNum = gift.number.replace(/\s+/g, "");
      navigator.clipboard?.writeText(cleanNum).then(() => {
        showToast(`Nomor ${gift.bank} disalin`);
      }).catch(() => {
        showToast(`Nomor rekening: ${cleanNum}`);
      });
    });
    giftWrap.appendChild(card);
  });

  // 8. RSVP & Ucapan (dengan fitur Reply + penyimpanan lokal demo)
  const STORAGE_KEY = "adi_dea_wishes_v1";
  const defaultWishes = [
    {
      id: "w-1",
      name: "Keluarga Besar",
      status: "Hadir",
      guests: "2",
      message: "Selamat menempuh hidup baru untuk Adi & Dea. Semoga menjadi keluarga sakinah, mawaddah, warahmah.",
      time: "Contoh ucapan",
      replies: [
        { author: "Adi & Dea", text: "Terima kasih banyak atas doa restunya!" }
      ]
    }
  ];

  const loadWishes = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) && saved.length ? saved : defaultWishes;
    } catch {
      return defaultWishes;
    }
  };

  let wishes = loadWishes();
  const saveWishes = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes)); } catch {}
  };

  const nameInput = document.getElementById("input-name");
  if (guestName !== "Tamu Undangan") nameInput.value = guestName;

  const wishesWrap = document.getElementById("wishes-list");
  const renderWishes = () => {
    setText("wishes-count", `${wishes.length} Ucapan`);
    wishesWrap.innerHTML = "";
    wishes.forEach((w) => {
      const card = document.createElement("article");
      card.className = "wish-card";
      const repliesHtml = (w.replies || []).map((r) => `
        <div class="reply-item"><strong>${escapeHtml(r.author)}:</strong> ${escapeHtml(r.text)}</div>
      `).join("");
      card.innerHTML = `
        <div class="wish-top">
          <span class="wish-author">${escapeHtml(w.name)}</span>
          <span class="wish-badge">${escapeHtml(w.status)} • ${escapeHtml(w.guests)} org</span>
        </div>
        <p class="wish-text">${escapeHtml(w.message)}</p>
        <div class="wish-meta">
          <span>${escapeHtml(w.time)}</span>
          <button type="button" class="reply-btn">Balas</button>
        </div>
        ${repliesHtml ? `<div class="wish-replies">${repliesHtml}</div>` : ""}
      `;
      card.querySelector(".reply-btn").addEventListener("click", () => {
        const replyText = prompt(`Balas ucapan dari ${w.name}:`);
        if (replyText && replyText.trim()) {
          w.replies = w.replies || [];
          w.replies.push({ author: guestName, text: replyText.trim() });
          saveWishes();
          renderWishes();
          showToast("Balasan ditambahkan");
        }
      });
      wishesWrap.appendChild(card);
    });
  };
  renderWishes();

  document.getElementById("rsvp-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const entry = {
      id: `w-${Date.now()}`,
      name: document.getElementById("input-name").value.trim(),
      status: document.getElementById("input-status").value,
      guests: document.getElementById("input-guests").value,
      message: document.getElementById("input-message").value.trim(),
      time: "Baru saja",
      replies: []
    };
    if (!entry.name || !entry.message) return;

    wishes.unshift(entry);
    saveWishes();
    renderWishes();
    document.getElementById("input-message").value = "";
    showToast("Terima kasih! Konfirmasi & ucapan Anda tersimpan.");

    if (cfg.apiEndpoint) {
      fetch(cfg.apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...entry, qrCode: guestCode })
      }).catch(() => {});
    }
  });

  // 9. Scroll Reveal
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add("visible");
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Helpers
  let toastTimer;
  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function renderGuestPassMatrix(canvas, seedText) {
    const ctx = canvas.getContext("2d");
    const size = 21;
    const scale = Math.floor(canvas.width / (size + 4));
    const offset = Math.floor((canvas.width - size * scale) / 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const drawFinder = (gx, gy) => {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const border = x === 0 || x === 6 || y === 0 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          if (border || core) {
            ctx.fillStyle = "#19241F";
            ctx.fillRect(offset + (gx + x) * scale, offset + (gy + y) * scale, scale, scale);
          }
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(size - 7, 0);
    drawFinder(0, size - 7);

    ctx.fillStyle = "#19241F";
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inTopLeft = x < 8 && y < 8;
        const inTopRight = x >= size - 8 && y < 8;
        const inBotLeft = x < 8 && y >= size - 8;
        if (inTopLeft || inTopRight || inBotLeft) continue;
        hash ^= (x * 31 + y * 17);
        hash = Math.imul(hash, 16777619);
        if ((hash >>> 0) % 2 === 0) {
          ctx.fillRect(offset + x * scale, offset + y * scale, scale, scale);
        }
      }
    }
  }
})();
