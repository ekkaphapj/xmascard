import type { CardRecord } from "./types";

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeJsonScript(data: unknown): string {
  return JSON.stringify(data)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
}

const SVG_ICONS = `<svg class="icons" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <symbol id="envelope" viewBox="0 0 24 24"><rect x="2" y="4.5" width="20" height="15" rx="2.4"/><path d="m3 6 8 6a1.7 1.7 0 0 0 2 0l8-6M3 18l6-6m12 6-6-6"/></symbol>
 <symbol id="note" viewBox="0 0 24 24"><path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.4"/><ellipse cx="17" cy="16" rx="3" ry="2.4"/></symbol>
 <symbol id="close" viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></symbol>
 <symbol id="link" viewBox="0 0 24 24"><path d="m10 13 4-4m-5 6 1-2m-2-2 5-5a4.25 4.25 0 0 1 6 6l-3 3M16 13l-5 5a4.25 4.25 0 1 1-6-6l3-3"/></symbol>
 <symbol id="share" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m8 10.5 7-4M8 13.5l7 4"/></symbol>
 <symbol id="spark" viewBox="0 0 24 24"><path d="M10 3q.9 8.1 8 9-7.1.9-8 9-.9-8.1-8-9 7.1-.9 8-9ZM19 2v6m-3-3h6"/></symbol>
 <symbol id="eye" viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z"/><circle cx="12" cy="12" r="3"/></symbol>
 <symbol id="replayIcon" viewBox="0 0 24 24"><path d="M4 11a8 8 0 1 1 1.8 6M4 5v6h6"/></symbol>
 <path id="ray" d="M0 0V-15M-4-12l4 4 4-4M-4-6l4 4 4-4"/>
 <symbol id="snow" viewBox="-17 -17 34 34"><use href="#ray"/><use href="#ray" transform="rotate(60)"/><use href="#ray" transform="rotate(120)"/><use href="#ray" transform="rotate(180)"/><use href="#ray" transform="rotate(240)"/><use href="#ray" transform="rotate(300)"/></symbol>
</svg>`;

const SCENE_MARKUP = `<div id="scene">
  <picture><source media="(max-width:64dvh)" srcset="/portrait.webp">
   <img src="/village.webp" draggable="false" alt="ต้นคริสต์มาสประดับไฟสีทองกลางหมู่บ้านหิมะยามค่ำคืน" fetchpriority="high">
  </picture>
  <button id="tree" aria-label="แตะต้นคริสต์มาสให้ดาวเปล่งประกาย"></button>
 </div>
 <canvas id="sky" aria-hidden="true"></canvas>`;

export function renderRecipientPage(card: CardRecord, origin: string): string {
  const title = `ถึง ${card.recipient_name} • Merry Christmas 2026`;
  const singleLineWish = card.wish.replace(/\s+/g, " ").trim();
  const desc = card.sender_name
    ? `${singleLineWish} — จาก ${card.sender_name}`
    : singleLineWish;
  const pageUrl = `${origin}/${card.id}`;
  const ogImageUrl = `${origin}/og/${card.id}.jpg?v=${card.updated_at}`;

  const payload = safeJsonScript({
    id: card.id,
    recipient_name: card.recipient_name,
    wish: card.wish,
    sender_name: card.sender_name,
  });

  return `<!doctype html>
<html lang="th" class="waiting">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<meta name="theme-color" content="#031337">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="${escapeHtml(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Winterwish • Christmas 2026">
<meta property="og:url" content="${escapeHtml(pageUrl)}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(desc)}">
<meta property="og:image" content="${escapeHtml(ogImageUrl)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(desc)}">
<meta name="twitter:image" content="${escapeHtml(ogImageUrl)}">
<title>${escapeHtml(title)}</title>
<link rel="icon" href="/star.svg" type="image/svg+xml">
<link rel="preload" href="/village.webp" media="(width > 64dvh)" as="image">
<link rel="preload" href="/portrait.webp" media="(max-width:64dvh)" as="image">
<link rel="preload" href="/great-vibes.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/style.css?v=6">
<script id="card-data" type="application/json">${payload}</script>
<script defer src="/card.js?v=6"></script>
</head>
<body class="received recipient-only">
${SVG_ICONS}
<main>
 ${SCENE_MARKUP}
 <header>
  <div class="brand"><svg><use href="#snow"/></svg>Winterwish</div>
  <button id="music" class="round" aria-label="เปิดเพลง" title="เปิดเพลง" aria-pressed="false"><svg><use href="#note"/><path id="slash" d="m3 3 18 18"/></svg></button>
  <audio loop preload="auto" src="/christmas.mp3?v=5"></audio>
 </header>
 <h1 lang="en"><span>Merry Christmas</span><small><i></i>2026<i></i></small></h1>
 <div class="intro-controls">
  <button id="withMusic" class="gold" hidden><svg><use href="#envelope"/></svg>เปิดการ์ดอวยพร</button>
  <button id="skip" hidden>ข้ามไปอ่านคำอวยพร</button>
 </div>
 <section id="greeting" aria-label="การ์ดคริสต์มาส" hidden>
  <div class="delivery">
   <div class="santa" role="img" aria-label="ซานต้ายิ้มแล้วยื่นของขวัญให้คุณ">
    <div class="figure"><div class="poses"></div>
     <span class="glints" aria-hidden="true"><b>✦</b><b>✦</b><b>✦</b></span>
    </div>
   </div>
   <div class="speech">
    <div id="messageArea" tabindex="0">
     <h2 id="name"></h2>
     <p id="greetingText"></p>
     <p id="signature"></p>
    </div>
   </div>
  </div>
  <div class="tools">
   <button class="text" id="replay"><svg><use href="#replayIcon"/></svg><span>ดูอีกครั้ง</span></button>
  </div>
 </section>
</main>
<p role="status" id="soundMessage" hidden>เปิดเพลงไม่ได้ ลองอีกครั้งนะ</p>
</body>
</html>`;
}

export function renderPublicLandingPage(origin: string, notFound = false): string {
  const title = notFound ? "ไม่พบการ์ดอวยพร • Winterwish" : "Winterwish • Merry Christmas 2026";
  const desc = "ส่งความอบอุ่นในคืนคริสต์มาสผ่านการ์ดพร้อมคำอวยพรถึงคนพิเศษ";
  return `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<meta name="theme-color" content="#031337">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${escapeHtml(origin)}/village.webp">
<title>${escapeHtml(title)}</title>
<link rel="icon" href="/star.svg" type="image/svg+xml">
<link rel="preload" href="/village.webp" media="(width > 64dvh)" as="image">
<link rel="preload" href="/portrait.webp" media="(max-width:64dvh)" as="image">
<link rel="preload" href="/great-vibes.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/style.css?v=6">
<script defer src="/card.js?v=6"></script>
</head>
<body>
${SVG_ICONS}
<main>
 ${SCENE_MARKUP}
 <header>
  <div class="brand"><svg><use href="#snow"/></svg>Winterwish</div>
  <button id="music" class="round" aria-label="เปิดเพลง" title="เปิดเพลง" aria-pressed="false"><svg><use href="#note"/><path id="slash" d="m3 3 18 18"/></svg></button>
  <audio loop preload="none" src="/christmas.mp3?v=5"></audio>
 </header>
 <h1 lang="en"><span>Merry Christmas</span><small><i></i>2026<i></i></small></h1>
 <div class="actions">
  ${
    notFound
      ? `<p role="alert" id="error">ไม่พบการ์ดอวยพรนี้ ลองตรวจสอบลิงก์จากผู้ส่งอีกครั้งนะ</p>`
      : `<p class="landing-note">แตะที่ต้นคริสต์มาสเพื่อจุดประกายไฟ • หากคุณได้รับการ์ด กรุณาเปิดผ่านลิงก์ที่ได้รับ</p>`
  }
 </div>
</main>
<p role="status" id="soundMessage" hidden>เปิดเพลงไม่ได้ ลองอีกครั้งนะ</p>
</body>
</html>`;
}

export function renderAdminLoginPage(options: { error?: string; misconfigured?: boolean } = {}): string {
  const { error, misconfigured } = options;
  return `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#031337">
<meta name="robots" content="noindex, nofollow">
<title>เข้าสู่ระบบผู้ดูแล • Winterwish</title>
<link rel="icon" href="/star.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css?v=6">
<script defer src="/card.js?v=6"></script>
</head>
<body class="admin-page">
${SVG_ICONS}
<main>
 ${SCENE_MARKUP}
 <header>
  <div class="brand"><svg><use href="#snow"/></svg>Winterwish Admin</div>
  <button id="music" class="round" aria-label="เปิดเพลง" title="เปิดเพลง" aria-pressed="false"><svg><use href="#note"/><path id="slash" d="m3 3 18 18"/></svg></button>
  <audio loop preload="none" src="/christmas.mp3?v=5"></audio>
 </header>
 <section class="admin-center">
  <div class="admin-panel login-panel">
   <svg class="ornament"><use href="#snow"/></svg>
   <h2>เข้าสู่ระบบสร้างการ์ด</h2>
   <p class="hint">สำหรับผู้ดูแลระบบเพื่อสร้างและจัดการลิงก์การ์ดคริสต์มาส</p>
   ${
     misconfigured
       ? `<p class="admin-alert" role="alert">ยังไม่ได้ตั้งค่า ADMIN_PASSWORD ใน Cloudflare Worker Secrets</p>`
       : `<form method="post" action="/admin/login" class="admin-form">
    <label for="password">รหัสผ่านแอดมิน</label>
    <input id="password" name="password" type="password" required autocomplete="current-password" placeholder="กรอกรหัสผ่านผู้ดูแล">
    ${error ? `<p class="admin-alert" role="alert">${escapeHtml(error)}</p>` : ""}
    <button class="gold" type="submit">เข้าสู่ระบบ</button>
   </form>`
   }
  </div>
 </section>
</main>
<p role="status" id="soundMessage" hidden>เปิดเพลงไม่ได้ ลองอีกครั้งนะ</p>
</body>
</html>`;
}

export function renderAdminDashboardPage(origin: string): string {
  return `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#031337">
<meta name="robots" content="noindex, nofollow">
<title>จัดการการ์ดคริสต์มาส • Winterwish Admin</title>
<link rel="icon" href="/star.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css?v=6">
<script defer src="/card.js?v=6"></script>
<script defer src="/admin.js?v=6"></script>
</head>
<body class="admin-page">
${SVG_ICONS}
<main class="admin-main">
 ${SCENE_MARKUP}
 <header>
  <div class="brand"><svg><use href="#snow"/></svg>Winterwish Admin</div>
  <div class="admin-header-actions">
   <button id="music" class="round" aria-label="เปิดเพลง" title="เปิดเพลง" aria-pressed="false"><svg><use href="#note"/><path id="slash" d="m3 3 18 18"/></svg></button>
   <form method="post" action="/admin/logout"><button type="submit" class="admin-logout">ออกจากระบบ</button></form>
  </div>
  <audio loop preload="none" src="/christmas.mp3?v=5"></audio>
 </header>
 <nav class="admin-quick-nav" aria-label="เมนูลัดหน้าแอดมิน">
  <a href="#createCardSection" class="quick-pill">สร้างการ์ดใหม่</a>
  <a href="#issuedCardsSection" class="quick-pill quick-pill-gold">รายการการ์ดที่ออกไปแล้ว (<span id="navTotalCount">0</span>)</a>
 </nav>
 <div class="admin-grid" data-origin="${escapeHtml(origin)}">
  <section id="createCardSection" class="admin-panel">
   <div class="admin-panel-head">
    <h2 id="formHeading">สร้างการ์ดคริสต์มาส</h2>
    <button type="button" id="cancelEdit" class="text" hidden>ยกเลิกการแก้ไข</button>
   </div>
   <form id="cardForm" class="admin-form">
    <input type="hidden" id="editingId" value="">
    <label for="to">ถึง</label>
    <input id="to" placeholder="ชื่อผู้รับ" required maxlength="40" autocomplete="off">
    <div class="row">
     <label for="wish">คำอวยพร</label>
     <button type="button" id="suggest" class="text"><svg><use href="#spark"/></svg>สุ่มคำอวยพร</button>
    </div>
    <div class="message"><textarea id="wish" required maxlength="220" rows="4"></textarea><span id="count"></span></div>
    <label for="from">จาก <span>(ไม่บังคับ)</span></label>
    <input id="from" placeholder="ชื่อของคุณ" maxlength="40" autocomplete="off">
    <div id="customIdGroup">
     <label for="customId">เลขประจำการ์ด <span>(ไม่บังคับ — เว้นว่างเพื่อสุ่มเลข 6 หลัก)</span></label>
     <input id="customId" inputmode="numeric" pattern="[0-9]{4,12}" maxlength="12" placeholder="เช่น 140985" autocomplete="off">
    </div>
    <p id="formError" class="admin-alert" role="alert" hidden></p>
    <button id="submitCard" class="gold" type="submit"><svg><use href="#eye"/></svg><span>บันทึกและสร้างลิงก์การ์ด</span></button>
   </form>
  </section>
  <section id="issuedCardsSection" class="admin-panel admin-list-panel">
   <div class="admin-panel-head">
    <h2>รายการการ์ดที่ออกไปแล้ว (<span id="totalCount">0</span>)</h2>
    <div class="admin-list-tools">
     <input id="searchBox" class="admin-search" type="search" placeholder="ค้นหาชื่อ หรือเลข ID...">
     <button type="button" id="refreshCards" class="admin-refresh">รีเฟรช</button>
    </div>
   </div>
   <div id="cardList" class="card-list">
    <p class="hint">กำลังโหลดรายการการ์ด...</p>
   </div>
  </section>
 </div>
</main>
<dialog id="letter" aria-labelledby="dear">
 <button type="button" class="close round" aria-label="ปิด"><svg><use href="#close"/></svg></button>
 <article>
  <svg class="ornament"><use href="#snow"/></svg>
  <div lang="en" class="script">Merry Christmas</div>
  <div class="year"><i></i>2026<i></i></div>
  <h2 id="dear"></h2>
  <p id="words"></p><p id="signed"></p>
  <div class="end">✦</div>
 </article>
 <div class="og-preview-box">
  <p class="hint">ภาพตัวอย่าง Thumbnail ในแชท LINE</p>
  <img id="ogPreviewImg" alt="ตัวอย่างภาพ Thumbnail บน LINE" loading="lazy">
 </div>
 <section id="sharing">
  <a id="previewUrlLink" class="preview-url-pill" target="_blank" rel="noopener"></a>
  <div class="share-row">
   <button id="copy" class="gold" type="button"><svg><use href="#link"/></svg><span>คัดลอกลิงก์</span></button>
   <button id="share" class="gold" type="button"><svg><use href="#share"/></svg>แชร์การ์ด</button>
  </div>
  <input id="manual" readonly hidden aria-label="ลิงก์การ์ด">
  <p class="hint">ผู้รับที่เปิดลิงก์นี้จะเห็นเฉพาะการ์ดของตัวเองเต็มจอ</p>
  <div class="tools">
   <button class="text" id="editFromPreview" type="button">แก้ไขการ์ด</button>
   <a class="text" id="watch" target="_blank" rel="noopener"><svg><use href="#spark"/></svg>ดูแบบผู้รับ</a>
  </div>
 </section>
 <div role="status" id="notice" hidden></div>
</dialog>
<p role="status" id="soundMessage" hidden>เปิดเพลงไม่ได้ ลองอีกครั้งนะ</p>
<p role="status" id="adminToast" hidden></p>
</body>
</html>`;
}
