/* Mockup cho 2 hướng thiết kế B (Tạp chí) và C (Nhập vai theo ảnh bìa).
 * Chạy:  node docs/design/mockups/build-bc.js && node docs/design/mockups/render-bc.js
 */
const fs = require("fs");
const path = require("path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ICONS = { ...require("react-icons/fi"), ...require("react-icons/io5"), ...require("react-icons/md"), ...require("react-icons/ri") };
const ic = (name, size = 20) => {
  const C = ICONS[name];
  if (!C) throw new Error("Icon not found: " + name);
  return `<span class="ic">${renderToStaticMarkup(React.createElement(C, { size }))}</span>`;
};
const img = (p) => "../../../src/assets/images/" + p;

const S = {
  lt: { t: "Lạc Trôi", a: "Sơn Tùng M-TP", c: "son-tung-mtp/lt.jpg", d: "3:52" },
  nnca: { t: "Nơi Này Có Anh", a: "Sơn Tùng M-TP", c: "son-tung-mtp/nnca.jpg", d: "4:20" },
  cctv: { t: "Có Chàng Trai Viết Lên Cây", a: "Phan Mạnh Quỳnh", c: "phan-manh-quynh/cctvlc.jpg", d: "5:01" },
  dyn: { t: "Dynamite", a: "BTS", c: "national/dynamite.jpg", d: "3:19" },
  lsg: { t: "Lovesick Girls", a: "BLACKPINK", c: "national/love-sick-girls.jpg", d: "3:14" },
  gh: { t: "Golden Hour", a: "JVKE", c: "national/golden-hour.jpg", d: "3:29" },
  htca: { t: "Hãy Trao Cho Anh", a: "Sơn Tùng M-TP, Snoop Dogg", c: "son-tung-mtp/htca.jpg", d: "4:05" },
  tk: { t: "Tri Kỷ", a: "Phan Mạnh Quỳnh", c: "phan-manh-quynh/triki.jpg", d: "4:47" },
  ex: { t: "Em Xinh", a: "MONO", c: "ex.jpg", d: "3:01" },
  nd: { t: "Ngày Đầu Sau Chia Tay", a: "Đức Phúc", c: "ndsct.jpg", d: "4:12" },
  alone: { t: "Alone", a: "Alan Walker", c: "national/alone.jpg", d: "2:41" },
  stay: { t: "Stay", a: "The Kid LAROI, Justin Bieber", c: "national/stay.jpg", d: "2:21" },
  ctcht: { t: "Chúng Ta Của Hiện Tại", a: "Sơn Tùng M-TP", c: "son-tung-mtp/ctcht.jpg", d: "5:01" },
  mrmsc: { t: "Muộn Rồi Mà Sao Còn", a: "Sơn Tùng M-TP", c: "son-tung-mtp/mrmsc.png", d: "4:35" },
};

/* Bảng màu trích (thủ công) từ ảnh bìa — hướng C dùng để nhuộm cả giao diện */
const PAL = {
  cctv: { c1: "#E8B04B", c2: "#2F7F86", c3: "#C96E3A", deep: "#0C2422", acc: "#F2C46B" },
  dyn: { c1: "#3DD6B5", c2: "#FF8FB1", c3: "#F6C177", deep: "#0B2A2A", acc: "#7CF0D2" },
  lt: { c1: "#C3242F", c2: "#7D6E73", c3: "#E0574A", deep: "#170E11", acc: "#FF6B6B" },
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700;800&family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{background:#2a2a2e;font-family:'Be Vietnam Pro','Segoe UI',sans-serif;padding:40px;display:flex;flex-direction:column;gap:40px;align-items:flex-start}
img{display:block;object-fit:cover}
.ic{display:inline-flex;align-items:center;justify-content:center;line-height:0}
.shot{position:relative;overflow:hidden;flex:none;width:1440px;height:900px}
.row{display:flex;align-items:center}.col{display:flex;flex-direction:column}
.between{justify-content:space-between}.f1{flex:1;min-width:0}
.ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* ================= B · TẠP CHÍ ================= */
.B{--bg:#111111;--bg2:#1B1B1B;--line:#2B2B2B;--text:#F3EFE6;--muted:#9C978C;--acc:#D4FF3A;--on-acc:#111111;--hot:#FF5B3A;
   background:var(--bg);color:var(--text)}
.B.paper{--bg:#F3EFE6;--bg2:#E8E1D3;--line:#D3CBBB;--text:#141414;--muted:#6E685C;--acc:#FF5B3A;--on-acc:#FFFFFF;--hot:#141414}
.disp{font-family:'Bricolage Grotesque','Be Vietnam Pro',sans-serif;font-weight:800;letter-spacing:-.045em;line-height:.88}
.B .nav{height:84px;display:flex;align-items:center;padding:0 40px;gap:36px;border-bottom:1px solid var(--line)}
.B .brand{font-size:34px}
.B .brand i{font-style:normal;color:var(--acc)}
.B .links{display:flex;gap:28px;font-size:15px;font-weight:600;color:var(--muted)}
.B .links .on{color:var(--text)}
.B .links .on::after{content:"";display:block;height:3px;margin-top:6px;border-radius:2px;background:var(--acc)}
.B .search{height:44px;width:300px;border-radius:999px;border:1.5px solid var(--line);display:flex;align-items:center;gap:10px;padding:0 16px;color:var(--muted);font-size:14px}
.B .kbd{margin-left:auto;font-size:11px;border:1px solid var(--line);border-radius:6px;padding:2px 6px}
.B .round{width:44px;height:44px;border-radius:50%;border:1.5px solid var(--line);display:flex;align-items:center;justify-content:center}
.B .tag{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.B .chip{height:30px;padding:0 14px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.06em;display:inline-flex;align-items:center;gap:6px}
.B .btn{height:56px;padding:0 26px;border-radius:999px;font-weight:700;font-size:16px;display:inline-flex;align-items:center;gap:10px}
.B .btn-acc{background:var(--acc);color:var(--on-acc)}
.B .btn-line{border:1.5px solid var(--text);color:var(--text)}
.B .genre{border-radius:22px;padding:18px 20px;position:relative;overflow:hidden;color:#111;height:132px}
.B .genre .disp{font-size:40px}
.B .genre img{position:absolute;right:-14px;bottom:-18px;width:96px;height:96px;border-radius:12px;transform:rotate(-10deg);box-shadow:0 10px 24px rgba(0,0,0,.35)}
.B .genre small{font-size:12px;font-weight:600;opacity:.75}
.B .num{font-family:'Bricolage Grotesque';font-weight:800;color:var(--muted);font-size:28px;letter-spacing:-.03em}
.pill{position:absolute;left:50%;transform:translateX(-50%);bottom:26px;height:76px;border-radius:999px;display:flex;align-items:center;gap:16px;padding:0 22px 0 12px;box-shadow:0 24px 60px rgba(0,0,0,.5);color:#fff}
.pill .disc{width:54px;height:54px;border-radius:50%;border:3px solid rgba(255,255,255,.25)}
.pill .pp{width:46px;height:46px;border-radius:50%;background:#fff;color:#111;display:flex;align-items:center;justify-content:center}
.pill .bar{height:4px;border-radius:999px;background:rgba(255,255,255,.25);position:relative}
.pill .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:#fff}

/* ================= C · NHẬP VAI ================= */
.C{color:#fff;font-family:'Be Vietnam Pro',sans-serif}
.C .field{position:absolute;inset:0;background:
   radial-gradient(55% 65% at 12% 18%, var(--c1) 0%, transparent 62%),
   radial-gradient(50% 60% at 88% 22%, var(--c2) 0%, transparent 60%),
   radial-gradient(70% 70% at 55% 105%, var(--c3) 0%, transparent 62%), var(--deep)}
.C .field::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.28)}
.C .fieldimg{position:absolute;inset:-80px;width:calc(100% + 160px);height:calc(100% + 160px);filter:blur(90px) saturate(1.4);opacity:.45}
.glass{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(28px) saturate(1.3);-webkit-backdrop-filter:blur(28px) saturate(1.3);border-radius:26px}
.glass-2{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.2);backdrop-filter:blur(20px);border-radius:18px}
.C .muted{color:rgba(255,255,255,.66)}
.C .rail{position:absolute;left:20px;top:20px;bottom:20px;width:76px;display:flex;flex-direction:column;align-items:center;padding:18px 0;gap:10px}
.C .rail .it{width:48px;height:48px;border-radius:16px;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.7)}
.C .rail .it.on{background:rgba(255,255,255,.18);color:#fff}
.C .pp{border-radius:50%;background:#fff;color:#111;display:flex;align-items:center;justify-content:center;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.C .cap{font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.7)}
.C .chip{white-space:nowrap;height:32px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:500}
.wave{display:flex;align-items:center;gap:3px;height:44px}
.wave i{width:4px;border-radius:3px;background:#fff}
`;

/* ---------- helpers ---------- */
const wave = (n, played, seed = 1, h = 44) => {
  let s = seed;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return `<div class="wave" style="height:${h}px">${Array.from({ length: n }, (_, i) => {
    const v = 0.25 + 0.75 * Math.abs(Math.sin(i * 0.35 + seed) * 0.6 + r() * 0.4);
    return `<i style="height:${Math.round(v * h)}px;opacity:${i < played ? 1 : 0.32}"></i>`;
  }).join("")}</div>`;
};

/* ================= B ================= */
const bNav = (active, paper) => `<div class="nav">
  <div class="disp brand">music<i>.</i></div>
  <div class="links">${["Nghe", "Bảng xếp hạng", "Thể loại", "Thư viện"].map((l) => `<span class="${l === active ? "on" : ""}">${l}</span>`).join("")}</div>
  <div class="f1"></div>
  <div class="search">${ic("IoSearch", 18)} Tìm bài hát, nghệ sĩ… <span class="kbd">Ctrl K</span></div>
  <div class="round">${ic("IoNotificationsOutline", 20)}</div>
  <img src="${img("avatar.png")}" style="width:44px;height:44px;border-radius:50%;border:1.5px solid var(--line)">
</div>`;

const bPill = (s, bg, w = 780) => `<div class="pill" style="width:${w}px;background:${bg}">
  <img class="disc" src="${img(s.c)}">
  <div style="width:180px"><div class="ell" style="font-weight:700;font-size:15px">${s.t}</div><div class="ell" style="font-size:12px;opacity:.7">${s.a}</div></div>
  <div class="row" style="gap:16px;opacity:.85">${ic("IoPlaySkipBack", 20)}</div>
  <div class="pp">${ic("IoPause", 22)}</div>
  <div class="row" style="gap:16px;opacity:.85">${ic("IoPlaySkipForward", 20)}</div>
  <div class="f1 col" style="gap:6px"><div class="bar"><i style="width:38%"></i></div><div class="row between" style="font-size:11px;opacity:.7"><span>1:28</span><span>${s.d}</span></div></div>
  <div class="row" style="gap:14px;opacity:.85">${ic("MdLyrics", 20)}${ic("IoListOutline", 20)}${ic("IoHeart", 20)}</div>
</div>`;

const bHome = (paper) => `<div class="shot B ${paper ? "paper" : ""}" data-shot="${paper ? "b-home-paper" : "b-home"}">
  ${bNav("Nghe")}
  <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:20px;padding:30px 40px 0">
    <div class="col" style="gap:18px">
      <div class="row" style="gap:10px"><span class="chip" style="background:var(--acc);color:var(--on-acc)">#01 TUẦN NÀY</span><span class="tag">V-Pop · Tuần 51</span></div>
      <div class="disp" style="font-size:150px;line-height:1.02">LẠC<br>TRÔI<span style="color:var(--acc)">.</span></div>
      <div style="font-size:17px;max-width:520px;line-height:1.5"><b>Sơn Tùng M-TP</b> <span style="color:var(--muted)">— 12,4 triệu lượt nghe trong 7 ngày, giữ vững vị trí số 1 tuần thứ 3 liên tiếp.</span></div>
      <div class="row" style="gap:14px;margin-top:4px"><span class="btn btn-acc">${ic("IoPlay", 20)} Nghe ngay</span><span class="btn btn-line">${ic("IoAdd", 20)} Lưu vào thư viện</span></div>
    </div>
    <div style="position:relative">
      <img src="${img(S.lt.c)}" style="position:absolute;right:20px;top:0px;width:410px;height:410px;border-radius:28px;transform:rotate(4deg);box-shadow:0 30px 70px rgba(0,0,0,.45)">
      <div class="disp" style="position:absolute;right:380px;top:280px;width:128px;height:128px;border-radius:50%;background:var(--hot);color:${paper ? "#F3EFE6" : "#111"};display:flex;align-items:center;justify-content:center;font-size:46px;transform:rotate(-12deg)">#1</div>
    </div>
  </div>
  <div style="padding:34px 40px 0"><div class="row between" style="margin-bottom:14px"><span class="tag">Chọn tâm trạng</span><span class="tag" style="color:var(--text)">Tất cả thể loại →</span></div>
    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:16px">
      ${[["V-POP", "#FF5B3A", "1.248 bài", S.htca.c], ["K-POP", "#FF8AD8", "862 bài", S.dyn.c], ["US-UK", "#7DA2FF", "2.031 bài", S.stay.c], ["BALLAD", "#E8D3A8", "540 bài", S.tk.c], ["CHILL", "#D4FF3A", "318 bài", S.gh.c]].map(([n, c, k, cv]) => `<div class="genre" style="background:${c}"><div class="disp">${n}</div><small>${k}</small><img src="${img(cv)}"></div>`).join("")}
    </div>
  </div>
  ${bPill(S.lt, paper ? "#2A1517" : "#3A1A1E")}
</div>`;

const bNow = () => `<div class="shot B" data-shot="b-nowplaying" style="background:#0F2B29">
  <div class="disp" style="position:absolute;left:-20px;top:560px;font-size:300px;line-height:1.1;color:transparent;-webkit-text-stroke:2px rgba(232,176,75,.13);white-space:nowrap">MẮT BIẾC</div>
  <div class="row between" style="position:absolute;left:40px;right:40px;top:28px;color:#F3EFE6">
    <div class="row" style="gap:12px"><div class="disp" style="font-size:26px">music<span style="color:#E8B04B">.</span></div><span style="opacity:.6;font-size:13px">/ Đang phát từ Mắt Biếc OST</span></div>
    <div class="row" style="gap:26px;font-weight:600;font-size:15px"><span style="border-bottom:3px solid #E8B04B;padding-bottom:6px">Lời bài hát</span><span style="opacity:.6">Tiếp theo</span><span style="opacity:.6">Bình luận</span><span style="width:44px;height:44px;border-radius:50%;border:1.5px solid rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center">${ic("IoClose", 20)}</span></div>
  </div>
  <div style="position:absolute;left:40px;top:130px;display:grid;grid-template-columns:440px 1fr;gap:60px;right:40px;color:#F3EFE6">
    <div class="col" style="gap:20px">
      <img src="${img(S.cctv.c)}" style="width:440px;height:440px;border-radius:24px;box-shadow:0 40px 90px rgba(0,0,0,.55)">
      <div class="row between"><div><div class="disp" style="font-size:40px;line-height:1">Có Chàng Trai<br>Viết Lên Cây</div><div style="opacity:.7;margin-top:8px">Phan Mạnh Quỳnh · 2019</div></div><span style="color:#E8B04B">${ic("IoHeart", 30)}</span></div>
    </div>
    <div class="col" style="gap:26px;padding-top:40px">
      ${[["Dòng lời đã hát qua hiện mờ dần", 0.25], ["Câu trước vẫn còn nhìn thấy", 0.4], ["Dòng đang hát được tô vàng", 1], ["Câu tiếp theo sáng dần lên", 0.55], ["Rồi đến những câu sau nữa", 0.3], ["Lời bài hát chạy theo nhạc", 0.18]].map(([l, o], i) => `<div class="disp" style="font-size:${o === 1 ? 64 : 44}px;letter-spacing:-.03em;line-height:1;opacity:${o};color:${o === 1 ? "#E8B04B" : "#F3EFE6"}">${l}</div>`).join("")}
    </div>
  </div>
  ${bPill(S.cctv, "#E8B04B".replace("#E8B04B", "#7A5A1E"), 980)}
</div>`;

const bChart = () => {
  const rows = [[S.lt, 42, "▲2"], [S.cctv, 31, "▼1"], [S.dyn, 18, "▲3"], [S.htca, 12, "—"], [S.lsg, 9, "▼4"], [S.tk, 7, "▲2"]];
  return `<div class="shot B" data-shot="b-chart">
  ${bNav("Bảng xếp hạng")}
  <div class="row between" style="padding:26px 40px 10px;align-items:flex-end">
    <div class="disp" style="font-size:118px">TOP 100<span style="color:var(--acc)">.</span></div>
    <div class="col" style="gap:12px;align-items:flex-end"><div class="row" style="gap:8px">${[["V-POP", "#FF5B3A", 1], ["US-UK", "#7DA2FF"], ["K-POP", "#FF8AD8"]].map(([n, c, on]) => `<span class="chip" style="background:${on ? c : "transparent"};color:${on ? "#111" : "var(--text)"};border:1.5px solid ${c};height:38px;padding:0 18px">${n}</span>`).join("")}</div><div class="row" style="gap:10px;color:var(--muted);font-weight:600"><span class="round" style="width:36px;height:36px">${ic("IoChevronBack", 16)}</span>Tuần 51 · 14–20/12<span class="round" style="width:36px;height:36px">${ic("IoChevronForward", 16)}</span></div></div>
  </div>
  <div style="padding:0 40px">
  ${rows.map(([s, p, d], i) => `<div style="display:grid;grid-template-columns:120px 76px 1.2fr 1fr 80px 60px;align-items:center;gap:22px;height:${i === 0 ? 112 : 92}px;border-top:1px solid var(--line);${i === 0 ? "background:var(--acc);color:var(--on-acc);border-radius:22px;border:none;padding:0 20px;margin:6px -20px" : ""}">
    <div class="disp" style="font-size:${i === 0 ? 96 : 76}px;${i === 0 ? "" : i < 3 ? "color:var(--text)" : "color:transparent;-webkit-text-stroke:1.5px var(--muted)"}">${String(i + 1).padStart(2, "0")}</div>
    <img src="${img(s.c)}" style="width:${i === 0 ? 76 : 64}px;height:${i === 0 ? 76 : 64}px;border-radius:14px">
    <div><div class="ell" style="font-weight:800;font-size:${i === 0 ? 26 : 21}px;letter-spacing:-.01em">${s.t}</div><div class="ell" style="font-size:14px;opacity:.7">${s.a}</div></div>
    <div style="height:14px;border-radius:999px;background:${i === 0 ? "rgba(0,0,0,.15)" : "var(--bg2)"};position:relative"><i style="position:absolute;left:0;top:0;bottom:0;width:${p * 2.2}%;border-radius:999px;background:${i === 0 ? "#111" : "var(--text)"}"></i></div>
    <div style="font-weight:800;font-size:18px">${p}%</div>
    <div style="font-weight:700;font-size:14px;color:${i === 0 ? "#111" : d.startsWith("▲") ? "var(--acc)" : d.startsWith("▼") ? "var(--hot)" : "var(--muted)"}">${d}</div>
  </div>`).join("")}
  </div>
  ${bPill(S.lt, "#3A1A1E")}
</div>`;
};

const phone = (inner, bg) => `<div style="width:390px;height:844px;border-radius:46px;border:10px solid #000;overflow:hidden;position:relative;flex:none;box-shadow:0 30px 60px rgba(0,0,0,.45);background:${bg}">
  <div class="row between" style="height:44px;padding:0 26px;font-size:14px;font-weight:600;position:relative;z-index:2"><span>9:41</span><span class="row" style="gap:4px">${ic("IoCellular", 14)}${ic("IoWifi", 14)}${ic("IoBatteryFull", 18)}</span></div>${inner}</div>`;

const bMobile = () => `<div class="shot" data-shot="b-mobile" style="background:#1d1d21;display:flex;gap:56px;justify-content:center;align-items:center">
  <div class="B" style="color:#F3EFE6">${phone(`
    <div style="padding:6px 22px" class="col">
      <div class="row between"><div class="disp" style="font-size:28px">music<span style="color:#D4FF3A">.</span></div><img src="${img("avatar.png")}" style="width:36px;height:36px;border-radius:50%"></div>
      <div class="row" style="gap:8px;margin-top:22px"><span class="chip" style="background:#D4FF3A;color:#111">#01 TUẦN NÀY</span></div>
      <div class="disp" style="font-size:92px;line-height:1.02;margin-top:10px">LẠC<br>TRÔI<span style="color:#D4FF3A">.</span></div>
      <div style="font-size:14px;color:#9C978C;margin-top:10px"><b style="color:#F3EFE6">Sơn Tùng M-TP</b> — 12,4 Tr lượt nghe</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px">${[["V-POP", "#FF5B3A"], ["K-POP", "#FF8AD8"], ["US-UK", "#7DA2FF"], ["CHILL", "#D4FF3A"]].map(([n, c]) => `<div style="height:86px;border-radius:18px;background:${c};color:#111;padding:12px 14px" class="disp"><span style="font-size:26px">${n}</span></div>`).join("")}</div>
    </div>
    <div class="pill" style="width:360px;height:64px;bottom:96px;padding:0 14px 0 8px;gap:10px;background:#3A1A1E"><img class="disc" src="${img(S.lt.c)}" style="width:46px;height:46px"><div class="f1"><div class="ell" style="font-weight:700;font-size:14px">Lạc Trôi</div><div style="font-size:11px;opacity:.7">Sơn Tùng M-TP</div></div><div class="pp" style="width:40px;height:40px">${ic("IoPause", 18)}</div></div>
    <div class="row" style="position:absolute;bottom:0;left:0;right:0;height:80px;justify-content:space-around;border-top:1px solid #2B2B2B;padding-bottom:10px;font-size:12px;font-weight:700;color:#9C978C"><span style="color:#F3EFE6">Nghe</span><span>BXH</span><span>Tìm</span><span>Thư viện</span></div>
  `, "#111")}</div>
  <div style="color:#F3EFE6">${phone(`
    <div class="disp" style="position:absolute;left:-10px;top:300px;font-size:150px;color:transparent;-webkit-text-stroke:1.5px rgba(232,176,75,.3);white-space:nowrap">MẮT BIẾC</div>
    <div style="padding:8px 24px;position:relative" class="col">
      <div class="row between"><span>${ic("IoChevronDown", 24)}</span><span style="font-size:12px;opacity:.7">Mắt Biếc OST</span><span>${ic("IoEllipsisHorizontal", 24)}</span></div>
      <img src="${img(S.cctv.c)}" style="width:322px;height:322px;border-radius:22px;margin-top:22px;box-shadow:0 30px 60px rgba(0,0,0,.5)">
      <div class="disp" style="font-size:34px;margin-top:22px;line-height:1">Có Chàng Trai<br>Viết Lên Cây</div>
      <div style="opacity:.7;margin-top:6px">Phan Mạnh Quỳnh</div>
      <div class="disp" style="font-size:26px;color:#E8B04B;margin-top:20px;line-height:1.05">Dòng lời<br>đang hát…</div>
      <div class="pill" style="position:relative;left:auto;transform:none;bottom:auto;margin-top:26px;width:322px;height:70px;background:#7A5A1E;justify-content:space-between;padding:0 22px">${ic("IoShuffle", 22)}${ic("IoPlaySkipBack", 26)}<div class="pp" style="width:50px;height:50px">${ic("IoPause", 24)}</div>${ic("IoPlaySkipForward", 26)}${ic("IoRepeat", 22)}</div>
    </div>`, "#0F2B29")}</div>
  <div class="B" style="color:#F3EFE6">${phone(`
    <div style="padding:6px 22px" class="col">
      <div class="disp" style="font-size:64px;margin-top:10px">TOP 100<span style="color:#D4FF3A">.</span></div>
      <div class="row" style="gap:6px;margin:14px 0 8px"><span class="chip" style="background:#FF5B3A;color:#111">V-POP</span><span class="chip" style="border:1.5px solid #7DA2FF">US-UK</span><span class="chip" style="border:1.5px solid #FF8AD8">K-POP</span></div>
      ${[S.lt, S.cctv, S.dyn, S.htca, S.lsg, S.tk].map((s, i) => `<div class="row" style="gap:12px;height:${i === 0 ? 84 : 70}px;${i === 0 ? "background:#D4FF3A;color:#111;border-radius:18px;padding:0 12px;margin:4px -12px" : "border-top:1px solid #2B2B2B"}"><span class="disp" style="font-size:${i === 0 ? 46 : 36}px;width:54px;${i > 2 ? "color:transparent;-webkit-text-stroke:1.2px #9C978C" : ""}">${String(i + 1).padStart(2, "0")}</span><img src="${img(s.c)}" style="width:48px;height:48px;border-radius:10px"><div class="f1"><div class="ell" style="font-weight:800">${s.t}</div><div class="ell" style="font-size:12px;opacity:.7">${s.a}</div></div></div>`).join("")}
    </div>`, "#111")}</div>
</div>`;

/* ================= C ================= */
const pv = (p) => `--c1:${p.c1};--c2:${p.c2};--c3:${p.c3};--deep:${p.deep}`;
const cRail = (on = "home") => `<div class="rail glass">
  <div style="width:46px;height:46px;border-radius:50%;background:#fff;color:#111;display:flex;align-items:center;justify-content:center;margin-bottom:14px">${ic("IoMusicalNotes", 22)}</div>
  ${[["home", "IoHomeOutline"], ["explore", "IoCompassOutline"], ["chart", "IoPulseOutline"], ["lib", "IoLibraryOutline"], ["fav", "IoHeartOutline"]].map(([k, i]) => `<div class="it ${k === on ? "on" : ""}">${ic(i, 22)}</div>`).join("")}
  <div class="f1"></div><div class="it">${ic("IoColorPaletteOutline", 22)}</div>
  <img src="${img("avatar.png")}" style="width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,.3)">
</div>`;

const cHome = (key, song, shot, queue, recs) => {
  const p = PAL[key];
  return `<div class="shot C" data-shot="${shot}" style="${pv(p)}">
  <div class="field"></div><img class="fieldimg" src="${img(song.c)}">
  ${cRail("home")}
  <div style="position:absolute;left:126px;right:20px;top:20px;bottom:20px;display:grid;grid-template-columns:1fr 340px;gap:20px">
    <div class="col" style="gap:22px;min-width:0">
      <div class="row between" style="height:56px"><div><div class="muted" style="font-size:14px">Chiều thứ Bảy, 16:05</div><div style="font-size:24px;font-weight:700">Nghe gì tiếp nhỉ?</div></div>
        <div class="glass-2 row" style="width:340px;height:48px;gap:10px;padding:0 18px;border-radius:999px;color:rgba(255,255,255,.75)">${ic("IoSearch", 18)} Tìm bài hát, lời, tâm trạng…</div></div>
      <div class="row" style="gap:40px;align-items:flex-end;padding:18px 10px 0">
        <div style="position:relative;flex:none">
          <img src="${img(song.c)}" style="width:330px;height:330px;border-radius:30px;box-shadow:0 40px 90px rgba(0,0,0,.45)">
          <img src="${img(song.c)}" style="position:absolute;left:0;top:340px;width:330px;height:90px;border-radius:30px;transform:scaleY(-1);opacity:.18;filter:blur(2px);-webkit-mask-image:linear-gradient(to top,#000,transparent)">
        </div>
        <div class="col f1" style="gap:16px;padding-bottom:10px">
          <span class="cap">Đang phát · dành riêng cho bạn</span>
          <div style="font-size:60px;font-weight:700;letter-spacing:-.03em;line-height:1.02">${song.t}</div>
          <div class="muted" style="font-size:18px">${song.a}</div>
          ${wave(68, 26, song.t.length)}
          <div class="row between muted" style="font-size:12px;margin-top:-8px"><span>1:54</span><span>${song.d}</span></div>
          <div class="row" style="gap:26px;margin-top:4px"><span class="muted">${ic("IoShuffle", 24)}</span>${ic("IoPlaySkipBack", 30)}<div class="pp" style="width:76px;height:76px">${ic("IoPause", 32)}</div>${ic("IoPlaySkipForward", 30)}<span class="muted">${ic("IoRepeat", 24)}</span><div class="f1"></div><span class="glass-2 chip">${ic("MdLyrics", 16)} Lời</span><span class="glass-2 chip">${ic("IoHeart", 16)} Đã thích</span></div>
        </div>
      </div>
      <div class="col" style="gap:14px;margin-top:auto">
        <div class="row between"><div style="font-size:20px;font-weight:700">Hợp với tâm trạng lúc này</div><span class="muted" style="font-size:13px">Xem thêm →</span></div>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px">
          ${recs.map(([s, glow]) => `<div class="glass" style="padding:12px;border-radius:22px;box-shadow:0 18px 40px ${glow}55"><img src="${img(s.c)}" style="width:100%;aspect-ratio:1;border-radius:14px"><div class="ell" style="font-weight:600;margin-top:10px;font-size:14px">${s.t}</div><div class="ell muted" style="font-size:12px">${s.a}</div></div>`).join("")}
        </div>
      </div>
    </div>
    <div class="glass col" style="padding:22px;gap:12px">
      <div class="row between"><div style="font-size:18px;font-weight:700">Tiếp theo</div><span class="muted">${ic("IoEllipsisHorizontal", 20)}</span></div>
      <div class="glass-2 row" style="gap:10px;padding:10px;border-radius:16px"><span style="width:8px;height:8px;border-radius:50%;background:${p.acc}"></span><span style="font-size:13px">Tự động phát theo <b>${song.a.split(",")[0]}</b></span></div>
      ${queue.map((s, i) => `<div class="row" style="gap:12px;padding:8px;border-radius:14px;${i === 0 ? "background:rgba(255,255,255,.1)" : ""}"><img src="${img(s.c)}" style="width:48px;height:48px;border-radius:12px"><div class="f1"><div class="ell" style="font-weight:600;font-size:14px">${s.t}</div><div class="ell muted" style="font-size:12px">${s.a}</div></div><span class="muted" style="font-size:12px">${s.d}</span></div>`).join("")}
      <div class="f1"></div>
      <div class="glass-2" style="padding:14px;border-radius:18px"><div class="cap" style="margin-bottom:10px">Bạn bè đang nghe</div><div class="row" style="gap:10px">${["son-tung-mtp/sontung.jpg", "Moonessa.jpg", "dua lipa.jpg"].map((a, i) => `<img src="${img(a)}" style="width:36px;height:36px;border-radius:50%;border:2px solid rgba(255,255,255,.4);margin-left:${i ? -16 : 0}px">`).join("")}<span style="font-size:13px">3 người đang nghe <b>${song.t}</b></span></div></div>
    </div>
  </div>
</div>`;
};

const ring = (n, r1, seed) => {
  let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, len = 14 + rnd() * 46 * (0.6 + 0.4 * Math.abs(Math.sin(i / 5)));
    const x1 = 300 + Math.cos(a) * r1, y1 = 300 + Math.sin(a) * r1, x2 = 300 + Math.cos(a) * (r1 + len), y2 = 300 + Math.sin(a) * (r1 + len);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="white" stroke-opacity="${(0.35 + rnd() * 0.6).toFixed(2)}" stroke-width="5" stroke-linecap="round"/>`;
  }).join("");
};

const cNow = () => {
  const p = PAL.lt, s = S.lt;
  return `<div class="shot C" data-shot="c-nowplaying" style="${pv(p)}">
  <div class="field"></div><img class="fieldimg" src="${img(s.c)}">
  <div class="row between" style="position:absolute;left:36px;right:36px;top:30px">
    <div class="glass-2 row" style="height:44px;padding:0 16px;gap:8px;border-radius:999px">${ic("IoChevronDown", 18)} Thu nhỏ</div>
    <div class="glass-2 row" style="height:44px;padding:4px;gap:4px;border-radius:999px;font-size:13px;font-weight:600"><span style="padding:8px 16px;border-radius:999px;background:#fff;color:#111">Nhập vai</span><span style="padding:8px 16px">Lời</span><span style="padding:8px 16px">Tiếp theo</span></div>
    <div class="glass-2 row" style="height:44px;padding:0 16px;gap:8px;border-radius:999px">${ic("IoShareSocialOutline", 18)} Chia sẻ</div>
  </div>
  <div style="position:absolute;left:50%;top:70px;transform:translateX(-50%);width:600px;height:600px">
    <svg viewBox="0 0 600 600" style="position:absolute;inset:0">${ring(120, 196, 7)}</svg>
    <img src="${img(s.c)}" style="position:absolute;left:110px;top:110px;width:380px;height:380px;border-radius:50%;box-shadow:0 40px 100px rgba(0,0,0,.55)">
    <div style="position:absolute;left:285px;top:285px;width:30px;height:30px;border-radius:50%;background:rgba(0,0,0,.6);border:6px solid rgba(255,255,255,.5)"></div>
  </div>
  <div style="position:absolute;left:0;right:0;top:660px;text-align:center" class="col">
    <div style="font-size:15px;letter-spacing:.3em" class="muted">♪ ♪ ♪</div>
    <div style="font-size:40px;font-weight:700;letter-spacing:-.02em;margin-top:6px">Dòng lời <span style="color:${p.acc}">đang hát</span> hiện ở đây</div>
    <div style="font-size:18px;margin-top:8px" class="muted">Câu kế tiếp hiện mờ bên dưới</div><div style="font-size:16px;margin-top:6px;opacity:.4">Rồi đến câu sau nữa, mờ hơn</div>
  </div>
  <div class="glass row" style="position:absolute;left:50%;transform:translateX(-50%);bottom:26px;width:820px;height:76px;border-radius:999px;padding:0 14px 0 12px;gap:18px">
    <img src="${img(s.c)}" style="width:52px;height:52px;border-radius:50%">
    <div style="width:150px"><div style="font-weight:700">${s.t}</div><div class="muted" style="font-size:12px">${s.a}</div></div>
    <div class="f1">${wave(54, 22, 3, 30)}</div>
    ${ic("IoPlaySkipBack", 22)}<div class="pp" style="width:52px;height:52px">${ic("IoPause", 24)}</div>${ic("IoPlaySkipForward", 22)}
    <span class="muted">${ic("IoVolumeMediumOutline", 22)}</span>
  </div>
</div>`;
};

const cChart = () => {
  const p = PAL.lt;
  const rows = [[S.lt, 100, "1,24 Tr"], [S.cctv, 82, "1,02 Tr"], [S.dyn, 64, "796 N"], [S.htca, 51, "634 N"], [S.lsg, 43, "531 N"], [S.tk, 36, "447 N"], [S.gh, 30, "372 N"], [S.ex, 24, "298 N"]];
  return `<div class="shot C" data-shot="c-chart" style="${pv(p)}">
  <div class="field"></div><img class="fieldimg" src="${img(S.lt.c)}">
  ${cRail("chart")}
  <div style="position:absolute;left:126px;right:20px;top:20px;bottom:20px;display:grid;grid-template-columns:1fr 330px;gap:20px">
    <div class="glass col" style="padding:26px 30px;gap:12px">
      <div class="row between"><div class="row" style="gap:14px"><div style="font-size:34px;font-weight:700;letter-spacing:-.02em">Đua top</div><span class="glass-2 chip"><span style="width:8px;height:8px;border-radius:50%;background:#FF4D4D;box-shadow:0 0 0 4px rgba(255,77,77,.25)"></span>Trực tiếp · cập nhật 30 giây trước</span></div>
        <div class="glass-2 row" style="height:40px;padding:4px;gap:4px;border-radius:999px;font-size:13px;font-weight:600"><span style="padding:7px 14px;border-radius:999px;background:#fff;color:#111">Việt Nam</span><span style="padding:7px 14px">US-UK</span><span style="padding:7px 14px">K-Pop</span></div></div>
      <div class="col" style="gap:10px;margin-top:8px">
      ${rows.map(([s, w, v], i) => `<div class="row" style="gap:16px;height:66px">
        <div style="width:34px;font-size:22px;font-weight:700;text-align:center;${i ? "opacity:.7" : ""}">${i + 1}</div>
        <div class="f1" style="position:relative;height:56px">
          ${i < 3 ? `<div style="position:absolute;left:0;top:6px;bottom:6px;width:calc(${w}% - 40px);border-radius:999px;background:rgba(255,255,255,.06)"></div>` : ""}
          <div style="position:absolute;left:0;top:0;bottom:0;width:${w}%;border-radius:999px;background:linear-gradient(90deg,rgba(255,255,255,${i === 0 ? 0.42 : 0.2}),rgba(255,255,255,${i === 0 ? 0.22 : 0.08}));border:1px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 20px">
            <div class="ell" style="font-weight:600;font-size:15px">${s.t} <span class="muted" style="font-weight:400;font-size:13px">· ${s.a}</span></div>
            <img src="${img(s.c)}" style="width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,.6);flex:none">
          </div>
        </div>
        <div style="width:80px;text-align:right;font-weight:700">${v}</div>
      </div>`).join("")}
      </div>
    </div>
    <div class="col" style="gap:20px">
      <div class="glass" style="padding:22px"><div class="cap">Tăng nhanh nhất</div><img src="${img(S.dyn.c)}" style="width:100%;aspect-ratio:1.4;border-radius:18px;margin:14px 0"><div style="font-size:22px;font-weight:700">Dynamite</div><div class="muted">BTS</div><div style="font-size:44px;font-weight:700;margin-top:10px;color:#7CF0D2">+312%</div><div class="muted" style="font-size:13px">lượt nghe so với hôm qua</div></div>
      <div class="glass f1" style="padding:22px"><div class="cap" style="margin-bottom:12px">24 giờ của #1</div><svg viewBox="0 0 280 120" style="width:100%"><path d="M0 100 C40 90 60 60 100 70 S170 20 210 35 260 10 280 8" fill="none" stroke="#fff" stroke-width="3"/><path d="M0 100 C40 90 60 60 100 70 S170 20 210 35 260 10 280 8 L280 120 L0 120Z" fill="rgba(255,255,255,.12)"/></svg><div class="row between muted" style="font-size:12px;margin-top:8px"><span>00:00</span><span>12:00</span><span>Bây giờ</span></div></div>
    </div>
  </div>
</div>`;
};

const cMobile = () => {
  const a = PAL.cctv, b = PAL.lt, c = PAL.dyn;
  const field = (p, cover) => `<div class="field" style="${pv(p)}"></div><img class="fieldimg" src="${img(cover)}">`;
  return `<div class="shot" data-shot="c-mobile" style="background:#1d1d21;display:flex;gap:56px;justify-content:center;align-items:center">
  <div class="C">${phone(`${field(a, S.cctv.c)}
    <div style="position:relative;padding:8px 22px" class="col">
      <div class="muted" style="font-size:13px">Chiều thứ Bảy</div><div style="font-size:24px;font-weight:700">Nghe gì tiếp nhỉ?</div>
      <img src="${img(S.cctv.c)}" style="width:346px;height:300px;border-radius:26px;margin-top:18px;box-shadow:0 30px 60px rgba(0,0,0,.4)">
      <div style="font-size:24px;font-weight:700;margin-top:16px;line-height:1.15">Có Chàng Trai Viết Lên Cây</div><div class="muted">Phan Mạnh Quỳnh</div>
      ${wave(40, 15, 4, 34)}
      <div class="row between" style="margin-top:6px"><span class="muted">${ic("IoShuffle", 22)}</span>${ic("IoPlaySkipBack", 28)}<div class="pp" style="width:64px;height:64px">${ic("IoPause", 28)}</div>${ic("IoPlaySkipForward", 28)}<span class="muted">${ic("IoRepeat", 22)}</span></div>
    </div>
    <div class="glass row" style="position:absolute;left:12px;right:12px;bottom:14px;height:66px;border-radius:24px;justify-content:space-around">${["IoHomeOutline", "IoCompassOutline", "IoPulseOutline", "IoLibraryOutline"].map((i, k) => `<span style="opacity:${k ? 0.6 : 1}">${ic(i, 24)}</span>`).join("")}</div>`, a.deep)}</div>
  <div class="C">${phone(`${field(b, S.lt.c)}
    <div style="position:relative" class="col">
      <div style="position:relative;width:370px;height:370px;margin:40px auto 0"><svg viewBox="0 0 600 600" style="position:absolute;inset:0;width:100%;height:100%">${ring(90, 196, 11)}</svg><img src="${img(S.lt.c)}" style="position:absolute;left:68px;top:68px;width:234px;height:234px;border-radius:50%"></div>
      <div style="text-align:center;padding:0 24px;margin-top:20px"><div style="font-size:26px;font-weight:700;line-height:1.2">Dòng lời <span style="color:${b.acc}">đang hát</span> hiện ở đây</div><div class="muted" style="margin-top:10px;font-size:15px">Câu kế tiếp hiện mờ bên dưới</div></div>
      <div class="glass row" style="margin:40px 16px 0;height:72px;border-radius:999px;padding:0 10px;gap:12px"><img src="${img(S.lt.c)}" style="width:50px;height:50px;border-radius:50%"><div class="f1"><div style="font-weight:700">Lạc Trôi</div><div class="muted" style="font-size:12px">Sơn Tùng M-TP</div></div><div class="pp" style="width:50px;height:50px">${ic("IoPause", 24)}</div></div>
    </div>`, b.deep)}</div>
  <div class="C">${phone(`${field(b, S.lt.c)}
    <div style="position:relative;padding:8px 18px" class="col">
      <div class="row" style="gap:10px"><div style="font-size:28px;font-weight:700">Đua top</div><span class="glass-2 chip" style="height:26px;font-size:11px"><span style="width:7px;height:7px;border-radius:50%;background:#FF4D4D"></span>Trực tiếp</span></div>
      <div class="col" style="gap:10px;margin-top:18px">${[[S.lt, 100], [S.cctv, 82], [S.dyn, 64], [S.htca, 51], [S.lsg, 43], [S.tk, 36], [S.gh, 30], [S.ex, 24]].map(([s, w], i) => `<div class="row" style="gap:10px;height:54px"><span style="width:20px;font-weight:700;${i ? "opacity:.7" : ""}">${i + 1}</span><div class="f1" style="position:relative;height:48px"><div style="position:absolute;left:0;top:0;bottom:0;width:${Math.max(w, 46)}%;border-radius:999px;background:rgba(255,255,255,${i === 0 ? 0.36 : 0.16});border:1px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:space-between;padding:0 4px 0 14px"><span class="ell" style="font-size:13px;font-weight:600">${s.t}</span><img src="${img(s.c)}" style="width:38px;height:38px;border-radius:50%;flex:none"></div></div></div>`).join("")}</div>
    </div>`, b.deep)}</div>
</div>`;
};

const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Music — hướng B & C</title><style>${css}</style></head><body>
${bHome(false)}
${bHome(true)}
${bNow()}
${bChart()}
${bMobile()}
${cHome("cctv", S.cctv, "c-home", [S.tk, S.nd, S.ctcht, S.gh, S.ex], [[S.tk, "#8EC5D6"], [S.nd, "#C96E3A"], [S.gh, "#C9A227"], [S.alone, "#5C8FB0"], [S.mrmsc, "#E0574A"]])}
${cHome("dyn", S.dyn, "c-home-dyn", [S.lsg, S.stay, S.gh, S.alone, S.ex], [[S.lsg, "#2C6E6A"], [S.stay, "#5C8FB0"], [S.gh, "#C9A227"], [S.htca, "#F6C177"], [S.ex, "#E8B04B"]])}
${cNow()}
${cChart()}
${cMobile()}
</body></html>`;
fs.writeFileSync(path.join(__dirname, "mockups-bc.html"), html);
console.log("Wrote mockups-bc.html");
