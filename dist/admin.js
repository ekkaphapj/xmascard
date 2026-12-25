"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const letter = $("letter");
  const cardForm = $("cardForm");
  const to = $("to");
  const wish = $("wish");
  const from = $("from");
  const customId = $("customId");
  const editingId = $("editingId");
  const formHeading = $("formHeading");
  const cancelEdit = $("cancelEdit");
  const submitCard = $("submitCard");
  const formError = $("formError");
  const cardList = $("cardList");
  const totalCount = $("totalCount");
  const searchBox = $("searchBox");
  const adminGrid = document.querySelector(".admin-grid");
  const origin = adminGrid?.dataset.origin || location.origin;

  const suggestions = [
    "ขอให้คริสต์มาสนี้เต็มไปด้วยรอยยิ้ม\nมีคนที่รักอยู่ข้าง ๆ และมีเรื่องดี ๆ\nให้ยิ้มได้ในทุกวันของปีใหม่นะ",
    "ขอบคุณที่เป็นส่วนหนึ่งของปีนี้นะ\nขอให้ปีหน้าใจดีกับเธอ\nเหมือนที่เธอใจดีกับเราเสมอมา",
    "ขอให้ของขวัญใต้ต้นคริสต์มาสปีนี้\nเป็นเวลาพักผ่อนที่เต็มอิ่ม\nกับความสุขเล็ก ๆ ที่หาได้ทุกวัน",
    "ขอให้คืนนี้อบอุ่นหัวใจ\nและขอให้ทุกความฝันของคุณ\nค่อย ๆ เป็นจริงในปีที่กำลังจะมาถึง",
    "คริสต์มาสนี้ขอให้ได้กินของอร่อย\nนอนเต็มอิ่ม หัวเราะจนปวดแก้ม\nแล้วมาเจอกันพร้อมเรื่องสนุก ๆ อีกนะ"
  ];

  let suggestion = 0;
  let cardsCache = [];
  let activeCard = null;
  let shareURL = "";
  let noticeTimer;
  let toastTimer;
  let ogBgImagePromise = null;

  function loadOgBgImage() {
    if (!ogBgImagePromise) {
      ogBgImagePromise = new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = "/og-bg.jpg";
      });
    }
    return ogBgImagePromise;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSparkle(ctx, cx, cy, r, fill) {
    const c = r * 0.15;
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + c, cy - c, cx + r * 0.82, cy);
    ctx.quadraticCurveTo(cx + c, cy + c, cx, cy + r);
    ctx.quadraticCurveTo(cx - c, cy + c, cx - r * 0.82, cy);
    ctx.quadraticCurveTo(cx - c, cy - c, cx, cy - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function wrapThaiCanvas(ctx, text, maxWidth) {
    const segmenter =
      typeof Intl !== "undefined" && "Segmenter" in Intl
        ? new Intl.Segmenter("th", { granularity: "word" })
        : null;
    const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
    const lines = [];

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) {
        lines.push("");
        continue;
      }
      const tokens = segmenter
        ? Array.from(segmenter.segment(trimmed), (s) => s.segment)
        : trimmed.split(/(\s+)/);

      let current = "";
      for (const token of tokens) {
        const candidate = current + token;
        if (current && ctx.measureText(candidate).width > maxWidth) {
          lines.push(current.trimEnd());
          current = token.trimStart();
        } else {
          current = candidate;
        }
      }
      if (current.trim()) lines.push(current.trimEnd());
    }
    return lines.length ? lines : [""];
  }

  async function renderCardOgDataUrl(card) {
    try {
      await Promise.all([
        document.fonts.load('400 62px "Script"'),
        document.fonts.load('400 28px "Thai"'),
        document.fonts.load('700 38px "Thai"'),
        document.fonts.ready,
      ]);
    } catch {
      // Proceed even if a font fails to preload
    }

    const bgImg = await loadOgBgImage();
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");

    // 1. Background illustration (village + Christmas tree + Santa)
    ctx.drawImage(bgImg, 0, 0, 1200, 630);

    // 2. Gold "Merry Christmas" + "2026" header above the speech card
    const centerX = 810;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const goldGrad = ctx.createLinearGradient(0, 42, 0, 108);
    goldGrad.addColorStop(0, "#fffdf0");
    goldGrad.addColorStop(0.55, "#ffe19e");
    goldGrad.addColorStop(1, "#f2bd65");
    ctx.shadowColor = "rgba(255, 187, 84, 0.35)";
    ctx.shadowBlur = 12;
    ctx.font = '400 66px "Script", Georgia, cursive';
    ctx.fillStyle = goldGrad;
    ctx.fillText("Merry Christmas", centerX, 98);
    ctx.restore();

    // Decorative year line
    ctx.save();
    ctx.strokeStyle = "rgba(255, 223, 158, 0.72)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(648, 128);
    ctx.lineTo(736, 128);
    ctx.moveTo(884, 128);
    ctx.lineTo(972, 128);
    ctx.stroke();

    ctx.fillStyle = "#ffdf9e";
    for (const dx of [736, 884]) {
      ctx.beginPath();
      ctx.moveTo(dx, 124);
      ctx.lineTo(dx + 4, 128);
      ctx.lineTo(dx, 132);
      ctx.lineTo(dx - 4, 128);
      ctx.closePath();
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.font = '400 22px Georgia, "Thai", serif';
    ctx.fillText("2 0 2 6", centerX, 136);
    ctx.restore();

    // 3. Speech card pointer + warm cream container
    ctx.save();
    ctx.shadowColor = "rgba(0, 19, 51, 0.45)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 8;

    ctx.beginPath();
    ctx.moveTo(442, 405);
    ctx.lineTo(479, 378);
    ctx.lineTo(479, 431);
    ctx.closePath();
    ctx.fillStyle = "#fff8e8";
    ctx.fill();
    ctx.strokeStyle = "#ffdf9e";
    ctx.lineWidth = 3;
    ctx.stroke();

    const cardGrad = ctx.createLinearGradient(476, 160, 1144, 576);
    cardGrad.addColorStop(0, "#fffdfa");
    cardGrad.addColorStop(1, "#fff2d6");
    drawRoundedRect(ctx, 476, 160, 668, 416, 30);
    ctx.fillStyle = cardGrad;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#ffdf9e";
    ctx.stroke();
    ctx.restore();

    // Inner bright rim
    ctx.save();
    drawRoundedRect(ctx, 484, 168, 652, 400, 24);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 4. Recipient heading
    const recipientText = "ถึง " + card.recipient_name;
    let titleSize = 38;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    while (titleSize > 24) {
      ctx.font = `700 ${titleSize}px "Thai", sans-serif`;
      if (ctx.measureText(recipientText).width <= 540) break;
      titleSize -= 2;
    }
    const titleWidth = ctx.measureText(recipientText).width;
    ctx.fillStyle = "#942e29";
    ctx.fillText(recipientText, centerX, 222);
    drawSparkle(ctx, centerX - titleWidth / 2 - 22, 221, 9.5, "#bf8324");
    drawSparkle(ctx, centerX + titleWidth / 2 + 22, 221, 9.5, "#bf8324");

    // 5. Wish body (pixel-exact Thai word wrapping)
    const maxWishWidth = 588;
    const wishConfigs = [
      { size: 28, lineHeight: 44, maxLines: 5 },
      { size: 25, lineHeight: 39, maxLines: 6 },
      { size: 22, lineHeight: 34, maxLines: 7 },
      { size: 19.5, lineHeight: 30, maxLines: 8 },
    ];
    let chosen = wishConfigs[wishConfigs.length - 1];
    let wishLines = [];
    for (const cfg of wishConfigs) {
      ctx.font = `400 ${cfg.size}px "Thai", sans-serif`;
      const wrapped = wrapThaiCanvas(ctx, card.wish, maxWishWidth);
      if (wrapped.length <= cfg.maxLines) {
        chosen = cfg;
        wishLines = wrapped;
        break;
      }
      wishLines = wrapped.slice(0, cfg.maxLines);
    }

    const hasSender = Boolean(card.sender_name && card.sender_name.trim());
    const areaTop = 264;
    const areaBottom = hasSender ? 464 : 504;
    const blockHeight = (wishLines.length - 1) * chosen.lineHeight;
    const startY = (areaTop + areaBottom) / 2 - blockHeight / 2;

    ctx.font = `400 ${chosen.size}px "Thai", sans-serif`;
    ctx.fillStyle = "#232e48";
    wishLines.forEach((line, idx) => {
      ctx.fillText(line, centerX, startY + idx * chosen.lineHeight);
    });

    // 6. Sender signature
    if (hasSender) {
      const senderText = "จาก " + card.sender_name.trim();
      let senderSize = 26;
      while (senderSize > 19) {
        ctx.font = `700 ${senderSize}px "Thai", sans-serif`;
        if (ctx.measureText(senderText).width <= 560) break;
        senderSize -= 2;
      }
      ctx.fillStyle = "#8a431d";
      ctx.fillText(senderText, centerX, 496);
    }

    // 7. Subtle footer brand
    const footerText = "Winterwish • xmas.thecottageudon.com";
    ctx.font = '400 16px "Thai", sans-serif';
    const footerW = ctx.measureText(footerText).width;
    ctx.fillStyle = "#9b7b4c";
    ctx.fillText(footerText, centerX + 8, 542);
    drawSparkle(ctx, centerX + 8 - footerW / 2 - 14, 541, 6.5, "#bf8324");

    return canvas.toDataURL("image/jpeg", 0.86);
  }

  function updateCount() {
    $("count").textContent = wish.value.length + " / " + wish.maxLength;
  }

  wish.value = suggestions[0];
  updateCount();

  $("suggest").onclick = () => {
    suggestion = (suggestion + 1 + Math.floor(Math.random() * (suggestions.length - 1))) % suggestions.length;
    wish.value = suggestions[suggestion];
    wish.setCustomValidity("");
    updateCount();
  };
  wish.oninput = updateCount;

  function showToast(msg) {
    clearTimeout(toastTimer);
    const el = $("adminToast");
    el.textContent = msg;
    el.hidden = false;
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  function notify(message) {
    clearTimeout(noticeTimer);
    $("notice").textContent = message;
    $("notice").hidden = false;
    noticeTimer = setTimeout(() => { $("notice").hidden = true; }, 2200);
  }

  letter.querySelector(".close").onclick = () => letter.close();
  letter.addEventListener("click", (e) => {
    if (e.target !== letter) return;
    const b = letter.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) {
      letter.close();
    }
  });

  function openPreview(card) {
    activeCard = card;
    shareURL = `${location.origin}/${card.id}`;
    $("dear").textContent = "ถึง " + card.recipient_name;
    $("words").textContent = card.wish;
    $("signed").textContent = card.sender_name ? "จาก " + card.sender_name : "";
    $("signed").hidden = !card.sender_name;
    $("watch").href = `/${card.id}`;
    const previewUrlLink = $("previewUrlLink");
    if (previewUrlLink) {
      previewUrlLink.href = `/${card.id}`;
      previewUrlLink.textContent = shareURL;
    }
    $("ogPreviewImg").src = `/og/${card.id}.jpg?v=${card.updated_at || Date.now()}`;
    $("manual").hidden = true;
    $("notice").hidden = true;
    letter.showModal();
    letter.scrollTop = 0;
  }

  function resetForm() {
    editingId.value = "";
    to.value = "";
    wish.value = suggestions[0];
    from.value = "";
    customId.value = "";
    $("customIdGroup").hidden = false;
    formHeading.textContent = "สร้างการ์ดคริสต์มาส";
    submitCard.querySelector("span").textContent = "บันทึกและสร้างลิงก์การ์ด";
    cancelEdit.hidden = true;
    formError.hidden = true;
    updateCount();
  }

  function startEdit(card) {
    editingId.value = card.id;
    to.value = card.recipient_name;
    wish.value = card.wish;
    from.value = card.sender_name || "";
    $("customIdGroup").hidden = true;
    formHeading.textContent = `แก้ไขการ์ด #${card.id}`;
    submitCard.querySelector("span").textContent = "บันทึกการแก้ไข";
    cancelEdit.hidden = false;
    formError.hidden = true;
    updateCount();
    to.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  cancelEdit.onclick = resetForm;

  $("editFromPreview").onclick = () => {
    letter.close();
    if (activeCard) startEdit(activeCard);
  };

  function fallbackExecCopy(text) {
    const container = letter && letter.open ? letter : document.body;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "0";
    ta.style.width = "2px";
    ta.style.height = "2px";
    ta.style.opacity = "0";
    ta.style.fontSize = "16px";
    container.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    container.removeChild(ta);
    return ok;
  }

  function flashButtonCopied(btn) {
    if (!btn) return;
    const target = btn.querySelector("span") || btn;
    if (!btn.dataset.origLabel) btn.dataset.origLabel = target.textContent;
    target.textContent = "✓ คัดลอกแล้ว";
    clearTimeout(Number(btn.dataset.copyTimer || 0));
    btn.dataset.copyTimer = String(
      setTimeout(() => {
        target.textContent = btn.dataset.origLabel || "คัดลอกลิงก์";
      }, 1800)
    );
  }

  async function copyLink(url, useModalNotice = false, btn = null) {
    let copied = fallbackExecCopy(url);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch {
        // Keep synchronous execCommand copy result on restricted webviews (e.g. LINE)
      }
    }

    if (copied) {
      flashButtonCopied(btn);
      if (useModalNotice) notify("คัดลอกลิงก์แล้ว");
      else showToast(`คัดลอก ${url} แล้ว`);
      return;
    }

    if (useModalNotice) {
      $("manual").value = url;
      $("manual").hidden = false;
      $("manual").focus();
      $("manual").select();
      notify("แตะค้างเพื่อคัดลอกลิงก์");
    } else {
      showToast("แตะลิงก์ค้างเพื่อคัดลอก");
    }
  }

  $("copy").onclick = () => copyLink(shareURL, true, $("copy"));
  $("manual").onclick = () => $("manual").select();
  $("share").hidden = !navigator.share;
  $("copy").classList.toggle("solo", !navigator.share);
  $("share").onclick = async () => {
    try {
      await navigator.share({
        title: activeCard ? `ถึง ${activeCard.recipient_name} • Merry Christmas 2026` : "Merry Christmas 2026",
        url: shareURL,
      });
    } catch (e) {
      if (e.name !== "AbortError") notify("แชร์ไม่ได้ ลองคัดลอกลิงก์แทน");
    }
  };

  function formatThaiDate(epochSec) {
    if (!epochSec) return "";
    try {
      return new Intl.DateTimeFormat("th-TH", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Bangkok",
      }).format(new Date(epochSec * 1000));
    } catch {
      return "";
    }
  }

  function renderCards() {
    const q = searchBox.value.trim().toLowerCase();
    const filtered = cardsCache.filter((c) => {
      if (!q) return true;
      return (
        c.id.includes(q) ||
        c.recipient_name.toLowerCase().includes(q) ||
        c.wish.toLowerCase().includes(q) ||
        (c.sender_name || "").toLowerCase().includes(q)
      );
    });

    totalCount.textContent = String(cardsCache.length);
    const navCount = $("navTotalCount");
    if (navCount) navCount.textContent = String(cardsCache.length);

    if (!filtered.length) {
      cardList.innerHTML = "";
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = cardsCache.length ? "ไม่พบการ์ดที่ตรงกับคำค้นหา" : "ยังไม่มีการ์ด ลองสร้างการ์ดแรกด้านซ้ายได้เลย";
      cardList.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const card of filtered) {
      const cardUrl = `${location.origin}/${card.id}`;
      const item = document.createElement("article");
      item.className = "card-item";

      const head = document.createElement("div");
      head.className = "card-item-head";

      const title = document.createElement("span");
      title.className = "card-item-to";
      title.textContent = "ถึง " + card.recipient_name;

      const meta = document.createElement("div");
      meta.className = "card-item-meta";

      const dateStr = formatThaiDate(card.created_at);
      if (dateStr) {
        const timeSpan = document.createElement("span");
        timeSpan.className = "card-item-time";
        timeSpan.textContent = dateStr;
        meta.appendChild(timeSpan);
      }

      const badge = document.createElement("a");
      badge.className = "card-id-badge";
      badge.href = `/${card.id}`;
      badge.target = "_blank";
      badge.rel = "noopener";
      badge.textContent = `#${card.id}`;
      meta.appendChild(badge);

      head.append(title, meta);
      item.appendChild(head);

      const linkRow = document.createElement("div");
      linkRow.className = "card-link-row";

      const linkAnchor = document.createElement("a");
      linkAnchor.className = "card-link-url";
      linkAnchor.href = `/${card.id}`;
      linkAnchor.target = "_blank";
      linkAnchor.rel = "noopener";
      linkAnchor.textContent = cardUrl;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "copy-now-btn";
      copyBtn.textContent = "คัดลอกลิงก์";
      copyBtn.onclick = () => copyLink(cardUrl, false, copyBtn);

      linkRow.append(linkAnchor, copyBtn);
      item.appendChild(linkRow);

      const wishP = document.createElement("p");
      wishP.className = "card-item-wish";
      wishP.textContent = card.wish;
      item.appendChild(wishP);

      if (card.sender_name) {
        const fromP = document.createElement("p");
        fromP.className = "card-item-from";
        fromP.textContent = "จาก " + card.sender_name;
        item.appendChild(fromP);
      }

      const actions = document.createElement("div");
      actions.className = "card-item-actions";

      const openLink = document.createElement("a");
      openLink.href = `/${card.id}`;
      openLink.target = "_blank";
      openLink.rel = "noopener";
      openLink.textContent = "เปิดดูการ์ด";

      const previewBtn = document.createElement("button");
      previewBtn.type = "button";
      previewBtn.textContent = "ตัวอย่าง / รูป LINE";
      previewBtn.onclick = () => openPreview(card);

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.textContent = "แก้ไข";
      editBtn.onclick = () => startEdit(card);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "danger";
      delBtn.textContent = "ลบ";
      delBtn.onclick = async () => {
        if (!confirm(`ต้องการลบการ์ด #${card.id} ของ "${card.recipient_name}" ใช่ไหม?`)) return;
        const res = await fetch(`/api/cards/${card.id}`, { method: "DELETE", credentials: "same-origin" });
        if (res.ok) {
          if (editingId.value === card.id) resetForm();
          showToast(`ลบการ์ด #${card.id} แล้ว`);
          await loadCards();
        } else {
          showToast("ลบไม่สำเร็จ");
        }
      };

      actions.append(openLink, previewBtn, editBtn, delBtn);
      item.appendChild(actions);
      frag.appendChild(item);
    }

    cardList.innerHTML = "";
    cardList.appendChild(frag);
  }

  async function loadCards() {
    try {
      const res = await fetch("/api/cards", { cache: "no-store", credentials: "same-origin" });
      if (res.status === 401) {
        location.reload();
        return;
      }
      const data = await res.json();
      cardsCache = Array.isArray(data.cards) ? data.cards : [];
      renderCards();
    } catch {
      cardList.innerHTML = '<p class="admin-alert">โหลดรายการการ์ดไม่สำเร็จ</p>';
    }
  }

  if ($("refreshCards")) {
    $("refreshCards").onclick = async () => {
      await loadCards();
      showToast("อัปเดตรายการการ์ดแล้ว");
    };
  }

  searchBox.oninput = renderCards;

  cardForm.onsubmit = async (e) => {
    e.preventDefault();
    formError.hidden = true;

    const payload = {
      recipient_name: to.value.trim(),
      wish: wish.value.trim(),
      sender_name: from.value.trim(),
    };
    const isEdit = Boolean(editingId.value);
    if (!isEdit && customId.value.trim()) {
      payload.id = customId.value.trim();
    }

    submitCard.disabled = true;
    const prevBtnText = submitCard.querySelector("span").textContent;
    submitCard.querySelector("span").textContent = "กำลังสร้างภาพและบันทึก...";
    try {
      try {
        payload.og_image_base64 = await renderCardOgDataUrl(payload);
      } catch {
        // Continue saving even if canvas export fails in a restricted browser
      }

      const res = await fetch(isEdit ? `/api/cards/${editingId.value}` : "/api/cards", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        formError.textContent = data.error || "บันทึกไม่สำเร็จ";
        formError.hidden = false;
        return;
      }
      const saved = data.card;
      resetForm();
      await loadCards();
      openPreview(saved);
    } catch {
      formError.textContent = "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้";
      formError.hidden = false;
    } finally {
      submitCard.disabled = false;
      submitCard.querySelector("span").textContent = editingId.value ? "บันทึกการแก้ไข" : prevBtnText;
    }
  };

  loadCards();
})();
