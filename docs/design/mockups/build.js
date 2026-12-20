/* Sinh file mockups.html cho bản thiết kế giao diện mới.
 * Chạy:  node docs/design/mockups/build.js
 * Sau đó: node docs/design/mockups/render.js  (chụp ảnh từng khung bằng Playwright)
 */
const fs = require("fs");
const path = require("path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const io5 = require("react-icons/io5");
const fi = require("react-icons/fi");
const md = require("react-icons/md");
const ri = require("react-icons/ri");

const ICONS = { ...fi, ...io5, ...md, ...ri };
const ic = (name, size = 20, extra = "") => {
  const C = ICONS[name];
  if (!C) throw new Error("Icon not found: " + name);
  return `<span class="ic ${extra}">${renderToStaticMarkup(React.createElement(C, { size }))}</span>`;
};

const IMG = "../../../src/assets/images/";
const img = (p) => IMG + p;

const songs = [
  { t: "Lạc Trôi", a: "Sơn Tùng M-TP", c: "son-tung-mtp/lt.jpg", d: "3:52", al: "Lạc Trôi (Single)" },
  { t: "Nơi Này Có Anh", a: "Sơn Tùng M-TP", c: "son-tung-mtp/nnca.jpg", d: "4:20", al: "m-tp M-TP" },
  { t: "Có Chàng Trai Viết Lên Cây", a: "Phan Mạnh Quỳnh", c: "phan-manh-quynh/cctvlc.jpg", d: "5:01", al: "Mắt Biếc OST" },
  { t: "Dynamite", a: "BTS", c: "national/dynamite.jpg", d: "3:19", al: "BE" },
  { t: "Lovesick Girls", a: "BLACKPINK", c: "national/love-sick-girls.jpg", d: "3:14", al: "THE ALBUM" },
  { t: "Golden Hour", a: "JVKE", c: "national/golden-hour.jpg", d: "3:29", al: "this is what ____ feels like" },
  { t: "Hãy Trao Cho Anh", a: "Sơn Tùng M-TP, Snoop Dogg", c: "son-tung-mtp/htca.jpg", d: "4:05", al: "Hãy Trao Cho Anh" },
  { t: "Tri Kỷ", a: "Phan Mạnh Quỳnh", c: "phan-manh-quynh/triki.jpg", d: "4:47", al: "Tri Kỷ" },
  { t: "Em Xinh", a: "MONO", c: "ex.jpg", d: "3:01", al: "22" },
  { t: "Ngày Đầu Sau Chia Tay", a: "Đức Phúc", c: "ndsct.jpg", d: "4:12", al: "Ngày Đầu Sau Chia Tay" },
];

/* ---------------------------------------------------------------- CSS */
const css = `
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{background:#2a2a2e;font-family:'Be Vietnam Pro','Segoe UI',sans-serif;padding:40px;display:flex;flex-direction:column;gap:40px;align-items:flex-start}
img{display:block;object-fit:cover}
.ic{display:inline-flex;align-items:center;justify-content:center;line-height:0}

/* ===== Theme tokens ===== */
.t-default{--bg:#0D0B14;--elev:#13111C;--surface:#1B1826;--surface-2:#262236;--border:#2E2A40;--text:#F5F3FF;--muted:#A09AB8;--primary:#8B5CF6;--primary-2:#EC4899;--on-primary:#fff;--glow:rgba(139,92,246,.35)}
.t-theme_1{--bg:#0B0B0C;--elev:#111113;--surface:#18181B;--surface-2:#232327;--border:#2A2A2F;--text:#FAFAFA;--muted:#A1A1AA;--primary:#10B981;--primary-2:#34D399;--on-primary:#04130D;--glow:rgba(16,185,129,.3)}
.t-theme_2{--bg:#F6F5FA;--elev:#FFFFFF;--surface:#FFFFFF;--surface-2:#EFEDF5;--border:#E4E1EE;--text:#16131F;--muted:#6B6680;--primary:#7C3AED;--primary-2:#DB2777;--on-primary:#fff;--glow:rgba(124,58,237,.18)}
.t-theme_3{--bg:#070B1E;--elev:#0C1230;--surface:#121A3D;--surface-2:#1B2550;--border:#24305F;--text:#EEF2FF;--muted:#9AA6D1;--primary:#6366F1;--primary-2:#22D3EE;--on-primary:#fff;--glow:rgba(99,102,241,.35)}
.t-theme_4{--bg:#14080C;--elev:#1C0D13;--surface:#26111A;--surface-2:#341823;--border:#43202E;--text:#FFF1F4;--muted:#C9A0AD;--primary:#F43F5E;--primary-2:#FB923C;--on-primary:#fff;--glow:rgba(244,63,94,.35)}
[class*="t-"]{color:var(--text)}
.shot{position:relative;overflow:hidden;background:var(--bg);flex:none}
.desk{width:1440px;height:900px}
.board{width:1440px;height:900px;padding:56px;background:var(--bg)}
.muted{color:var(--muted)}
.grad{background:linear-gradient(135deg,var(--primary),var(--primary-2))}
.grad-text{background:linear-gradient(135deg,var(--primary),var(--primary-2));-webkit-background-clip:text;color:transparent}

/* ===== Primitives ===== */
.btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 18px;border-radius:999px;font:600 14px/1 inherit;font-family:inherit;border:1px solid transparent;cursor:pointer;white-space:nowrap}
.btn-primary{background:var(--primary);color:var(--on-primary);box-shadow:0 6px 20px var(--glow)}
.btn-secondary{background:var(--surface-2);color:var(--text);border-color:var(--border)}
.btn-outline{background:transparent;color:var(--text);border-color:var(--border)}
.btn-ghost{background:transparent;color:var(--muted)}
.btn-danger{background:#F43F5E;color:#fff}
.btn-sm{height:32px;padding:0 14px;font-size:13px}
.btn-lg{height:48px;padding:0 24px;font-size:15px}
.btn-icon{width:40px;padding:0;justify-content:center}
.btn-icon.btn-sm{width:32px}
.btn[disabled]{opacity:.45}
.play-fab{width:48px;height:48px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px var(--glow)}
.field{display:flex;flex-direction:column;gap:6px}
.label{font-size:13px;font-weight:600;color:var(--text)}
.input{height:44px;border-radius:12px;background:var(--surface-2);border:1px solid var(--border);padding:0 14px;display:flex;align-items:center;gap:10px;color:var(--muted);font-size:14px}
.input.focus{border-color:var(--primary);box-shadow:0 0 0 4px var(--glow);color:var(--text)}
.input.error{border-color:#F43F5E}
.err{font-size:12px;color:#FB7185}
.hint{font-size:12px;color:var(--muted)}
.textarea{height:120px;align-items:flex-start;padding-top:12px}
.search{height:44px;border-radius:999px;background:var(--surface-2);display:flex;align-items:center;gap:10px;padding:0 18px;color:var(--muted);font-size:14px;border:1px solid transparent}
.badge{display:inline-flex;align-items:center;height:22px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--surface-2);color:var(--muted)}
.badge-primary{background:color-mix(in srgb,var(--primary) 18%,transparent);color:var(--primary)}
.badge-success{background:rgba(34,197,94,.15);color:#4ADE80}
.badge-danger{background:rgba(244,63,94,.15);color:#FB7185}
.dot{min-width:18px;height:18px;border-radius:999px;background:#F43F5E;color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;padding:0 5px}
.avatar{border-radius:50%;object-fit:cover}
.toggle{width:44px;height:24px;border-radius:999px;background:var(--surface-2);border:1px solid var(--border);position:relative}
.toggle::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:var(--muted)}
.toggle.on{background:var(--primary);border-color:var(--primary)}
.toggle.on::after{left:22px;background:#fff}
.check{width:20px;height:20px;border-radius:6px;border:1.5px solid var(--border);display:inline-flex;align-items:center;justify-content:center}
.check.on{background:var(--primary);border-color:var(--primary);color:#fff}
.tabs{display:inline-flex;gap:4px;padding:4px;background:var(--surface);border-radius:999px;border:1px solid var(--border)}
.tab{height:34px;padding:0 16px;border-radius:999px;display:flex;align-items:center;font-size:13px;font-weight:600;color:var(--muted)}
.tab.on{background:var(--surface-2);color:var(--text)}
.chip{height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--border);display:inline-flex;align-items:center;font-size:13px;font-weight:500;color:var(--muted)}
.chip.on{background:var(--text);color:var(--bg);border-color:var(--text)}
.pager{display:flex;gap:6px;align-items:center}
.pg{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:var(--muted);border:1px solid var(--border)}
.pg.on{background:var(--primary);color:var(--on-primary);border-color:var(--primary)}
.progress{height:4px;border-radius:999px;background:var(--surface-2);position:relative}
.progress>i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:var(--text)}
.progress.hover>i{background:var(--primary)}
.progress .knob{position:absolute;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.card{background:var(--surface);border:1px solid var(--border);border-radius:16px}
.toast{display:flex;gap:12px;align-items:center;padding:14px 16px;border-radius:14px;background:var(--surface-2);border:1px solid var(--border);box-shadow:0 12px 32px rgba(0,0,0,.35);font-size:14px}
.tooltip{display:inline-block;padding:6px 10px;border-radius:8px;background:var(--text);color:var(--bg);font-size:12px;font-weight:600}
h1.h1{font-size:40px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
h2.h2{font-size:22px;font-weight:700;letter-spacing:-.01em}
h3.h3{font-size:16px;font-weight:700}
.sm{font-size:13px}.xs{font-size:12px}
.row{display:flex;align-items:center}
.col{display:flex;flex-direction:column}
.between{justify-content:space-between}
.g4{gap:4px}.g6{gap:6px}.g8{gap:8px}.g10{gap:10px}.g12{gap:12px}.g16{gap:16px}.g20{gap:20px}.g24{gap:24px}.g32{gap:32px}.g40{gap:40px}
.f1{flex:1;min-width:0}
.ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cap{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}

/* ===== App shell ===== */
.app{display:grid;grid-template-columns:240px 1fr;grid-template-rows:1fr 84px;height:100%}
.app.noplayer{grid-template-rows:1fr}
.side{grid-row:1;background:var(--elev);border-right:1px solid var(--border);padding:20px 12px;display:flex;flex-direction:column;gap:4px;overflow:hidden}
.logo{display:flex;align-items:center;gap:10px;padding:4px 10px 18px;font-weight:800;font-size:19px;letter-spacing:-.02em}
.logo .mk{width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#fff}
.nav{display:flex;align-items:center;gap:12px;height:40px;padding:0 12px;border-radius:10px;font-size:14px;font-weight:500;color:var(--muted)}
.nav.on{background:var(--surface-2);color:var(--text)}
.nav.on .ic{color:var(--primary)}
.side .sep{height:1px;background:var(--border);margin:10px 12px}
.side .cap{padding:6px 12px}
.pl-mini{display:flex;align-items:center;gap:10px;padding:6px 12px;font-size:13px;color:var(--muted)}
.pl-mini img{width:32px;height:32px;border-radius:8px}
.main{grid-row:1;overflow:hidden;display:flex;flex-direction:column;min-width:0}
.top{height:68px;flex:none;display:flex;align-items:center;gap:12px;padding:0 32px}
.top .search{width:420px}
.content{flex:1;overflow:hidden;padding:8px 32px 32px}
.navbtn{width:36px;height:36px;border-radius:50%;background:var(--surface);display:flex;align-items:center;justify-content:center;color:var(--muted)}
.icon-btn{position:relative;width:40px;height:40px;border-radius:50%;background:var(--surface);display:flex;align-items:center;justify-content:center;color:var(--text)}
.icon-btn .dot{position:absolute;top:-2px;right:-4px}

/* ===== Player ===== */
.player{grid-column:1/-1;grid-row:2;background:var(--elev);border-top:1px solid var(--border);display:grid;grid-template-columns:1fr 1.3fr 1fr;align-items:center;padding:0 20px;gap:24px}
.np{display:flex;align-items:center;gap:14px;min-width:0}
.np img{width:56px;height:56px;border-radius:10px}
.ctrl{display:flex;flex-direction:column;align-items:center;gap:8px}
.ctrl .btns{display:flex;align-items:center;gap:18px;color:var(--muted)}
.ctrl .pp{width:40px;height:40px;border-radius:50%;background:var(--text);color:var(--bg);display:flex;align-items:center;justify-content:center}
.ctrl .time{display:flex;align-items:center;gap:10px;width:100%;font-size:11px;color:var(--muted)}
.ctrl .time .progress{flex:1}
.ctrl .on{color:var(--primary)}
.tools{display:flex;align-items:center;justify-content:flex-end;gap:16px;color:var(--muted)}
.vol{display:flex;align-items:center;gap:8px}
.vol .progress{width:96px}
.eq{display:inline-flex;gap:2px;align-items:flex-end;height:14px}
.eq i{width:3px;background:var(--primary);border-radius:2px}

/* ===== Cards ===== */
.cover{position:relative;border-radius:14px;overflow:hidden;aspect-ratio:1}
.cover img{width:100%;height:100%}
.cover .hov{position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,rgba(0,0,0,.55));display:flex;align-items:flex-end;justify-content:flex-end;padding:10px}
.pcard{display:flex;flex-direction:column;gap:10px}
.pcard .tt{font-size:14px;font-weight:600}
.pcard .st{font-size:12px;color:var(--muted);line-height:1.4}
.acard{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}
.acard img{width:100%;aspect-ratio:1;border-radius:50%}
.srow{display:grid;grid-template-columns:28px 44px 1fr 1fr 70px 80px;align-items:center;gap:14px;height:60px;padding:0 14px;border-radius:12px;font-size:14px}
.srow img{width:44px;height:44px;border-radius:8px}
.srow .n{color:var(--muted);text-align:center;font-weight:600}
.srow.hover{background:var(--surface-2)}
.srow.playing{background:color-mix(in srgb,var(--primary) 14%,transparent)}
.srow.playing .tt{color:var(--primary)}
.srow .acts{display:flex;justify-content:flex-end;gap:10px;color:var(--muted)}
.thead{display:grid;grid-template-columns:28px 44px 1fr 1fr 70px 80px;gap:14px;padding:0 14px 10px;border-bottom:1px solid var(--border);margin-bottom:6px}
.rank{font-size:28px;font-weight:800;text-align:center;-webkit-text-stroke:1.2px var(--muted);color:transparent}
.rank.r1{-webkit-text-stroke:0;color:var(--primary)}
.rank.r2{-webkit-text-stroke:0;color:var(--primary-2)}
.rank.r3{-webkit-text-stroke:0;color:#F59E0B}

/* ===== Modal ===== */
.scrim{position:absolute;inset:0;background:rgba(5,4,10,.6);backdrop-filter:blur(4px)}
.modal{background:var(--elev);border:1px solid var(--border);border-radius:20px;box-shadow:0 30px 80px rgba(0,0,0,.5);padding:24px}
.popover{background:var(--elev);border:1px solid var(--border);border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.45)}

/* ===== Table (dashboard) ===== */
.tbl{width:100%;border-collapse:separate;border-spacing:0;font-size:14px}
.tbl th{text-align:left;font-size:12px;font-weight:600;color:var(--muted);padding:12px 16px;border-bottom:1px solid var(--border);text-transform:uppercase;letter-spacing:.05em}
.tbl td{padding:12px 16px;border-bottom:1px solid var(--border)}
.tbl tr.hover td{background:var(--surface-2)}

/* ===== Phone ===== */
.phone{width:390px;height:844px;border-radius:44px;border:10px solid #000;overflow:hidden;position:relative;background:var(--bg);box-shadow:0 30px 60px rgba(0,0,0,.45);flex:none}
.status{height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 26px;font-size:14px;font-weight:600}
.tabbar{position:absolute;left:0;right:0;bottom:0;height:78px;background:var(--elev);border-top:1px solid var(--border);display:flex;justify-content:space-around;align-items:flex-start;padding-top:12px}
.tabbar .ti{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;color:var(--muted)}
.tabbar .ti.on{color:var(--primary)}
.miniplayer{position:absolute;left:8px;right:8px;bottom:86px;height:60px;border-radius:14px;background:var(--surface-2);display:flex;align-items:center;gap:10px;padding:0 10px;box-shadow:0 10px 24px rgba(0,0,0,.4);overflow:hidden}
.miniplayer img{width:42px;height:42px;border-radius:8px}
.miniplayer .bar{position:absolute;left:10px;right:10px;bottom:0;height:2px;background:var(--border)}
.miniplayer .bar i{display:block;width:40%;height:100%;background:var(--primary)}

/* ===== Spec board ===== */
.sw{width:100%;height:64px;border-radius:12px;border:1px solid rgba(255,255,255,.08)}
.spec-title{font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:14px}
`;

/* ------------------------------------------------------------ helpers */
const eq = () => `<span class="eq"><i style="height:6px"></i><i style="height:14px"></i><i style="height:9px"></i><i style="height:12px"></i></span>`;

const sidebar = (active = "home") => {
  const items1 = [
    ["home", "IoCompassOutline", "Khám phá"],
    ["library", "IoLibraryOutline", "Thư viện"],
    ["chart", "IoStatsChartOutline", "#M-Chart"],
  ];
  const items2 = [
    ["new", "IoSparklesOutline", "BXH Nhạc mới"],
    ["genre", "IoGridOutline", "Chủ đề & Thể loại"],
    ["top", "IoTrophyOutline", "Top 100"],
    ["history", "IoTimeOutline", "Nghe gần đây"],
    ["fav", "IoHeartOutline", "Bài hát yêu thích"],
    ["album", "IoDiscOutline", "Album"],
  ];
  const nav = ([k, i, l]) => `<div class="nav ${k === active ? "on" : ""}">${ic(i, 20)}<span>${l}</span></div>`;
  return `<aside class="side">
    <div class="logo"><div class="mk grad">${ic("IoMusicalNotes", 18)}</div><span>Music<span class="grad-text">.</span></span></div>
    ${items1.map(nav).join("")}
    <div class="sep"></div>
    ${items2.map(nav).join("")}
    <div class="sep"></div>
    <div class="row between" style="padding:2px 12px 6px"><span class="cap" style="padding:0">Playlist của bạn</span><span class="muted">${ic("IoAdd", 18)}</span></div>
    <div class="pl-mini"><img src="${img("top-100-young.jpg")}"><span class="ell">Chill cuối tuần</span></div>
    <div class="pl-mini"><img src="${img("son-tung-mtp/sontung.jpg")}"><span class="ell">Sơn Tùng Collection</span></div>
    <div class="pl-mini"><img src="${img("national/stay.jpg")}"><span class="ell">US-UK Hits</span></div>
  </aside>`;
};

const topbar = (opts = {}) => `<div class="top">
  <div class="navbtn">${ic("IoChevronBack", 18)}</div>
  <div class="navbtn">${ic("IoChevronForward", 18)}</div>
  <div class="search ${opts.focus ? "focus" : ""}" style="${opts.focus ? "border-color:var(--primary);background:var(--surface)" : ""}">${ic("IoSearch", 18)}<span style="${opts.query ? "color:var(--text)" : ""}">${opts.query || "Tìm bài hát, nghệ sĩ, album…"}</span></div>
  <div class="f1"></div>
  <div class="icon-btn">${ic("IoColorPaletteOutline", 20)}</div>
  <div class="icon-btn">${ic("IoNotificationsOutline", 20)}<span class="dot">3</span></div>
  <img class="avatar" src="${img("avatar.png")}" style="width:40px;height:40px;border:2px solid var(--border)">
</div>`;

const player = (s = songs[0], opts = {}) => `<footer class="player">
  <div class="np"><img src="${img(s.c)}"><div class="f1"><div class="ell" style="font-weight:600;font-size:14px">${s.t}</div><div class="ell muted xs" style="margin-top:3px">${s.a}</div></div>
    <span style="color:var(--primary)">${ic("IoHeart", 20)}</span><span class="muted">${ic("IoEllipsisHorizontal", 20)}</span></div>
  <div class="ctrl">
    <div class="btns"><span class="on">${ic("IoShuffle", 20)}</span>${ic("IoPlaySkipBack", 20)}<div class="pp">${ic("IoPause", 20)}</div>${ic("IoPlaySkipForward", 20)}${ic("IoRepeat", 20)}</div>
    <div class="time"><span>1:24</span><div class="progress ${opts.hover ? "hover" : ""}"><i style="width:36%"></i>${opts.hover ? '<span class="knob" style="left:36%"></span>' : ""}</div><span>${s.d}</span></div>
  </div>
  <div class="tools"><span class="${opts.lyrics ? "on" : ""}" style="${opts.lyrics ? "color:var(--primary)" : ""}">${ic("MdLyrics", 20)}</span>${ic("RiPlayList2Line", 20)}${ic("IoTvOutline", 20)}<div class="vol">${ic("IoVolumeMediumOutline", 20)}<div class="progress"><i style="width:70%"></i></div></div><span style="${opts.queue ? "color:var(--primary)" : ""}">${ic("IoListOutline", 20)}</span></div>
</footer>`;

const pcard = (cover, title, sub, hover = false) => `<div class="pcard"><div class="cover"><img src="${img(cover)}">${hover ? `<div class="hov"><div class="play-fab">${ic("IoPlay", 22)}</div></div>` : ""}</div><div><div class="tt ell">${title}</div><div class="st">${sub}</div></div></div>`;

const srow = (s, i, state = "", opts = {}) => `<div class="srow ${state}">
  <div class="n">${state === "playing" ? eq() : state === "hover" ? `<span style="color:var(--text)">${ic("IoPlay", 16)}</span>` : i}</div>
  <img src="${img(s.c)}">
  <div class="f1"><div class="tt ell" style="font-weight:600">${s.t}</div><div class="ell muted xs" style="margin-top:3px">${s.a}</div></div>
  <div class="ell muted sm">${opts.album === false ? "" : s.al}</div>
  <div class="acts">${state ? `<span style="color:${state === "playing" ? "var(--primary)" : "inherit"}">${ic(state === "playing" ? "IoHeart" : "IoHeartOutline", 18)}</span>` : ""}</div>
  <div class="row g10" style="justify-content:flex-end"><span class="muted sm">${s.d}</span>${state ? `<span class="muted">${ic("IoEllipsisHorizontal", 18)}</span>` : `<span style="width:18px"></span>`}</div>
</div>`;

const shell = (theme, active, content, opts = {}) => `<div class="shot desk t-${theme}" data-shot="${opts.shot}">
  <div class="app ${opts.noplayer ? "noplayer" : ""}">${sidebar(active)}<main class="main">${topbar(opts.top)}<div class="content">${content}</div></main>${opts.noplayer ? "" : player(opts.song, opts.player)}</div>
  ${opts.overlay || ""}
</div>`;

/* --------------------------------------------------------------- HOME */
const homeContent = () => `
<div style="position:relative;height:240px;border-radius:24px;overflow:hidden;margin-bottom:28px">
  <img src="${img("bg-st.jpg")}" style="position:absolute;inset:0;width:100%;height:100%;object-position:center 30%">
  <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,6,14,.92) 0%,rgba(8,6,14,.55) 50%,rgba(8,6,14,0) 100%)"></div>
  <div style="position:absolute;left:40px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:12px;max-width:520px;color:#fff">
    <span class="badge badge-primary" style="width:fit-content">Nghệ sĩ nổi bật</span>
    <h1 class="h1" style="font-size:44px">Sơn Tùng M-TP</h1>
    <p style="color:rgba(255,255,255,.75);font-size:14px">Tuyển tập những ca khúc làm nên tên tuổi — từ Nơi Này Có Anh đến Hãy Trao Cho Anh.</p>
    <div class="row g12" style="margin-top:6px"><button class="btn btn-primary btn-lg">${ic("IoPlay", 18)} Phát ngay</button><button class="btn btn-lg" style="background:rgba(255,255,255,.14);color:#fff">${ic("IoHeartOutline", 18)} Theo dõi</button></div>
  </div>
</div>
<div class="row g8" style="margin-bottom:22px"><span class="chip on">Tất cả</span><span class="chip">V-Pop</span><span class="chip">K-Pop</span><span class="chip">US-UK</span><span class="chip">Ballad</span><span class="chip">EDM</span><span class="chip">Lofi</span></div>
<div class="row between" style="margin-bottom:14px"><h2 class="h2">Nghe gần đây</h2><span class="muted sm row g4">Tất cả ${ic("IoChevronForward", 14)}</span></div>
<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:20px;margin-bottom:28px">
  ${pcard("top-100-young.jpg", "Top 100 V-Pop", "Những bài hát được nghe nhiều nhất", true)}
  ${pcard("phan-manh-quynh/banner.jpg", "Phan Mạnh Quỳnh", "Những bản ballad đậm chất tự sự")}
  ${pcard("national/LFD.png", "Future Nostalgia", "Dua Lipa · 2020")}
  ${pcard("national/nvbts.jpg", "K-Pop Bùng Nổ", "BTS, BLACKPINK, NewJeans…")}
  ${pcard("loveyourselt.jpg", "Acoustic Chill", "Nhẹ nhàng cho buổi tối")}
  ${pcard("want.jpg", "Remix Thịnh Hành", "Sôi động cả ngày dài")}
</div>
<div class="row between" style="margin-bottom:10px"><h2 class="h2">Gợi ý dành cho bạn</h2><span class="muted sm row g4">Làm mới ${ic("IoRefresh", 14)}</span></div>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px 20px">${[songs[3],songs[7],songs[5]].map((s)=>`<div class="srow" style="grid-template-columns:44px 1fr auto;padding:0 8px"><img src="${img(s.c)}"><div class="f1"><div class="ell" style="font-weight:600">${s.t}</div><div class="xs muted">${s.a}</div></div><span class="muted sm">${s.d}</span></div>`).join("")}</div>`;

const home = (theme, shot) => shell(theme, "home", homeContent(), { shot, song: songs[1] });

/* -------------------------------------------------------------- TOKENS */
const tokens = () => {
  const sw = (bg, name, hex, light) => `<div class="col g6"><div class="sw" style="background:${bg};${light ? "border-color:rgba(0,0,0,.08)" : ""}"></div><div class="sm" style="font-weight:600">${name}</div><div class="xs muted">${hex}</div></div>`;
  return `<div class="shot board t-default" data-shot="tokens">
  <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:56px;height:100%">
    <div class="col g32">
      <div><div class="spec-title">Màu nền & bề mặt — theme mặc định “Tím đêm”</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px">
          ${sw("#0D0B14", "bg", "#0D0B14")}${sw("#13111C", "elev", "#13111C")}${sw("#1B1826", "surface", "#1B1826")}${sw("#262236", "surface-2", "#262236")}${sw("#2E2A40", "border", "#2E2A40")}
        </div></div>
      <div><div class="spec-title">Màu chữ & nhấn</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px">
          ${sw("#F5F3FF", "text", "#F5F3FF", true)}${sw("#A09AB8", "muted", "#A09AB8")}${sw("#8B5CF6", "primary", "#8B5CF6")}${sw("#EC4899", "primary-2", "#EC4899")}${sw("linear-gradient(135deg,#8B5CF6,#EC4899)", "gradient", "logo, hero")}
        </div></div>
      <div><div class="spec-title">Màu trạng thái</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px">
          ${sw("#22C55E", "success", "#22C55E")}${sw("#F59E0B", "warning", "#F59E0B")}${sw("#F43F5E", "danger", "#F43F5E")}${sw("#38BDF8", "info", "#38BDF8")}<div></div>
        </div></div>
      <div><div class="spec-title">Bo góc · khoảng cách</div>
        <div class="row g24" style="align-items:flex-end">
          ${[["8", "nhỏ"], ["12", "input"], ["16", "card"], ["24", "banner"], ["999", "nút, chip"]].map(([r, n]) => `<div class="col g6" style="align-items:center"><div style="width:72px;height:72px;background:var(--surface-2);border:1px solid var(--border);border-radius:${Math.min(+r, 36)}px"></div><div class="xs muted">${r === "999" ? "full" : r + "px"} · ${n}</div></div>`).join("")}
        </div>
        <div class="row g8" style="margin-top:20px;align-items:flex-end">${[4, 8, 12, 16, 20, 24, 32, 40].map((s) => `<div class="col g6" style="align-items:center"><div style="width:${s}px;height:${s}px;background:var(--primary);border-radius:3px"></div><span class="xs muted">${s}</span></div>`).join("")}<span class="xs muted" style="margin-left:10px">Lưới 4px</span></div>
      </div>
    </div>
    <div class="col g20">
      <div class="spec-title">Chữ — Be Vietnam Pro</div>
      <div class="card" style="padding:28px;display:flex;flex-direction:column;gap:18px">
        <div><div class="xs muted">Display · 44 / ExtraBold</div><div style="font-size:44px;font-weight:800;letter-spacing:-.02em;line-height:1.1">Sơn Tùng M-TP</div></div>
        <div><div class="xs muted">H1 · 32 / ExtraBold</div><div style="font-size:32px;font-weight:800;letter-spacing:-.02em">Bảng xếp hạng</div></div>
        <div><div class="xs muted">H2 · 22 / Bold</div><div style="font-size:22px;font-weight:700">Gợi ý dành cho bạn</div></div>
        <div><div class="xs muted">H3 · 16 / Bold</div><div style="font-size:16px;font-weight:700">Có Chàng Trai Viết Lên Cây</div></div>
        <div><div class="xs muted">Body · 14 / Regular</div><div style="font-size:14px;line-height:1.6">Những giai điệu Việt được yêu thích nhất tuần này, cập nhật mỗi ngày.</div></div>
        <div><div class="xs muted">Caption · 12 / Medium</div><div class="muted" style="font-size:12px;font-weight:500">Phan Mạnh Quỳnh · 5:01</div></div>
        <div><div class="xs muted">Overline · 11 / Bold, in hoa</div><div class="cap">Playlist của bạn</div></div>
      </div>
      <div class="card" style="padding:20px;display:flex;gap:16px;align-items:center">
        <div style="width:56px;height:56px;border-radius:14px;background:var(--surface);box-shadow:0 12px 32px rgba(0,0,0,.45)"></div>
        <div style="width:56px;height:56px;border-radius:14px;background:var(--primary);box-shadow:0 8px 24px var(--glow)"></div>
        <div class="sm muted" style="line-height:1.5">Đổ bóng mềm cho popup/modal; nút chính có quầng sáng theo màu chủ đạo.</div>
      </div>
    </div>
  </div></div>`;
};

/* -------------------------------------------------------------- THEMES */
const themes = () => {
  const list = [
    ["default", "Tím đêm", "Mặc định"],
    ["theme_1", "Than chì", "Tối trung tính"],
    ["theme_2", "Ban ngày", "Nền sáng"],
    ["theme_3", "Đại dương", "Xanh chàm"],
    ["theme_4", "Hoa hồng", "Đỏ hồng ấm"],
  ];
  const sample = ([k, name, sub]) => `<div class="t-${k}" style="background:var(--bg);border-radius:20px;overflow:hidden;border:1px solid var(--border);display:flex;flex-direction:column;height:100%">
    <div style="padding:20px;display:flex;flex-direction:column;gap:14px;flex:1">
      <div class="row between"><div><div style="font-weight:800;font-size:18px">${name}</div><div class="xs muted">${sub} · ${k}</div></div><div class="logo" style="padding:0"><div class="mk grad">${ic("IoMusicalNotes", 16)}</div></div></div>
      <div class="row g6">${["--bg", "--surface", "--surface-2", "--primary", "--primary-2"].map((v) => `<div style="flex:1;height:26px;border-radius:7px;background:var(${v});border:1px solid var(--border)"></div>`).join("")}</div>
      <div class="nav on" style="margin:0 -4px">${ic("IoCompassOutline", 18)}<span>Khám phá</span></div>
      <div class="nav" style="margin:-10px -4px 0">${ic("IoStatsChartOutline", 18)}<span>#M-Chart</span></div>
      ${pcard(songs[[0, 3, 2, 4, 5][list.findIndex((l) => l[0] === k)]].c, songs[[0, 3, 2, 4, 5][list.findIndex((l) => l[0] === k)]].t, songs[[0, 3, 2, 4, 5][list.findIndex((l) => l[0] === k)]].a, true)}
      <div class="row g8"><button class="btn btn-primary btn-sm">${ic("IoPlay", 14)} Phát</button><button class="btn btn-secondary btn-sm">Theo dõi</button></div>
      <div class="input" style="height:38px;font-size:13px">${ic("IoSearch", 16)} Tìm kiếm…</div>
      <div class="col g4" style="margin-top:4px">${[songs[7],songs[1],songs[8]].map((s,i)=>`<div class="srow ${i===0?"playing":i===1?"hover":""}" style="grid-template-columns:36px 1fr auto;height:50px;padding:0 8px;gap:10px"><img src="${img(s.c)}" style="width:36px;height:36px"><div class="f1"><div class="tt ell sm" style="font-weight:600">${s.t}</div><div class="xs muted ell">${s.a}</div></div>${i===0?eq():`<span class="xs muted">${s.d}</span>`}</div>`).join("")}</div>
    </div>
    <div style="background:var(--elev);border-top:1px solid var(--border);padding:12px 16px;display:flex;align-items:center;gap:10px">
      <div class="ctrl" style="flex:1"><div class="time" style="font-size:10px"><span>1:24</span><div class="progress hover"><i style="width:40%"></i><span class="knob" style="left:40%"></span></div><span>3:52</span></div></div>
      <div class="pp" style="width:32px;height:32px;border-radius:50%;background:var(--text);color:var(--bg);display:flex;align-items:center;justify-content:center">${ic("IoPause", 16)}</div>
    </div>
  </div>`;
  return `<div class="shot board" data-shot="themes" style="background:#1d1d21;padding:40px"><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:20px;height:100%">${list.map(sample).join("")}</div></div>`;
};

/* ---------------------------------------------------------- COMPONENTS */
const components = () => `<div class="shot board t-default" data-shot="components">
<div style="display:grid;grid-template-columns:1fr 1fr;gap:48px 56px">
  <div class="col g16"><div class="spec-title" style="margin:0">Button</div>
    <div class="row g12"><button class="btn btn-primary">${ic("IoPlay", 16)} Phát tất cả</button><button class="btn btn-secondary">Theo dõi</button><button class="btn btn-outline">Huỷ</button><button class="btn btn-ghost">Bỏ qua</button></div>
    <div class="row g12"><button class="btn btn-danger">${ic("IoTrashOutline", 16)} Xoá</button><button class="btn btn-primary" disabled>Đang lưu…</button><button class="btn btn-primary btn-sm">Nhỏ</button><button class="btn btn-primary btn-lg">Lớn</button></div>
    <div class="row g12"><button class="btn btn-secondary btn-icon">${ic("IoHeartOutline", 18)}</button><button class="btn btn-secondary btn-icon">${ic("IoShareSocialOutline", 18)}</button><button class="btn btn-ghost btn-icon">${ic("IoEllipsisHorizontal", 18)}</button><div class="play-fab">${ic("IoPlay", 22)}</div><span class="tooltip">Thêm vào yêu thích</span></div>
  </div>
  <div class="col g16"><div class="spec-title" style="margin:0">Input · Select · Search</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
      <div class="field"><span class="label">Tên playlist</span><div class="input focus">Chill cuối tuần<span style="width:1px;height:18px;background:var(--primary)"></span></div></div>
      <div class="field"><span class="label">Email</span><div class="input error">abc@</div><span class="err">Email không hợp lệ</span></div>
      <div class="field"><span class="label">Thể loại</span><div class="input" style="justify-content:space-between;color:var(--text)">V-Pop ${ic("IoChevronDown", 16)}</div></div>
      <div class="field"><span class="label">Tìm kiếm</span><div class="search">${ic("IoSearch", 18)} Tìm bài hát…</div></div>
    </div>
  </div>
  <div class="col g16"><div class="spec-title" style="margin:0">Lựa chọn · Badge · Avatar</div>
    <div class="row g20"><div class="row g8"><span class="toggle on"></span><span class="sm">Bật</span></div><div class="row g8"><span class="toggle"></span><span class="sm">Tắt</span></div><div class="row g8"><span class="check on">${ic("IoCheckmark", 14)}</span><span class="sm">Công khai</span></div><div class="row g8"><span class="check"></span><span class="sm">Riêng tư</span></div></div>
    <div class="row g8"><span class="badge">POP</span><span class="badge badge-primary">Mới</span><span class="badge badge-success">Đã duyệt</span><span class="badge badge-danger">Bị khoá</span><span class="dot">3</span></div>
    <div class="row g12">${["avatar.png", "son-tung-mtp/sontung.jpg", "Moonessa.jpg", "dua lipa.jpg"].map((a, i) => `<img class="avatar" src="${img(a)}" style="width:${[56, 48, 40, 32][i]}px;height:${[56, 48, 40, 32][i]}px">`).join("")}<div class="row" style="margin-left:8px">${["son-tung-mtp/sontung.jpg", "Moonessa.jpg", "dua lipa.jpg"].map((a, i) => `<img class="avatar" src="${img(a)}" style="width:36px;height:36px;border:2px solid var(--bg);margin-left:${i ? -10 : 0}px">`).join("")}<span class="badge" style="margin-left:6px">+12</span></div></div>
  </div>
  <div class="col g16"><div class="spec-title" style="margin:0">Tabs · Chip · Phân trang</div>
    <div class="row g16"><div class="tabs"><span class="tab on">Bài hát</span><span class="tab">Album</span><span class="tab">Nghệ sĩ</span></div><div class="row g8"><span class="chip on">Tất cả</span><span class="chip">V-Pop</span><span class="chip">K-Pop</span></div></div>
    <div class="pager"><span class="pg">${ic("IoChevronBack", 16)}</span><span class="pg on">1</span><span class="pg">2</span><span class="pg">3</span><span class="pg" style="border:none">…</span><span class="pg">12</span><span class="pg">${ic("IoChevronForward", 16)}</span></div>
  </div>
  <div class="col g16"><div class="spec-title" style="margin:0">Thanh tiến trình · Âm lượng</div>
    <div class="col g16" style="max-width:520px">
      <div class="row g10 xs muted"><span>1:24</span><div class="progress f1"><i style="width:36%"></i></div><span>3:52</span><span style="margin-left:8px">bình thường</span></div>
      <div class="row g10 xs muted"><span>1:24</span><div class="progress hover f1"><i style="width:36%"></i><span class="knob" style="left:36%"></span></div><span>3:52</span><span style="margin-left:8px">khi rê chuột</span></div>
      <div class="vol row g8 muted">${ic("IoVolumeMediumOutline", 20)}<div class="progress hover" style="width:140px"><i style="width:70%"></i><span class="knob" style="left:70%"></span></div></div>
    </div>
  </div>
  <div class="col g16"><div class="spec-title" style="margin:0">Thông báo (toast)</div>
    <div class="col g10" style="max-width:420px">
      <div class="toast"><span style="color:#4ADE80">${ic("IoCheckmarkCircle", 22)}</span><div class="f1"><div style="font-weight:600">Đã thêm vào playlist</div><div class="xs muted">“Lạc Trôi” → Chill cuối tuần</div></div><span class="muted">${ic("IoClose", 18)}</span></div>
      <div class="toast"><span style="color:var(--primary)">${ic("IoMusicalNotes", 22)}</span><div class="f1"><div style="font-weight:600">Vừa có album mới!</div><div class="xs muted">Phan Mạnh Quỳnh · Tri Kỷ</div></div><span class="muted">${ic("IoClose", 18)}</span></div>
    </div>
  </div>
</div></div>`;

/* --------------------------------------------------------------- CARDS */
const cards = () => `<div class="shot board t-default" data-shot="cards">
<div style="display:grid;grid-template-columns:1fr 1fr;gap:44px 56px">
  <div class="col g16"><div class="spec-title" style="margin:0">Card playlist / album — bình thường · rê chuột</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px">
      ${pcard("top-100-young.jpg", "Top 100 V-Pop", "Những bài hát được nghe nhiều nhất")}
      ${pcard("phan-manh-quynh/banner.jpg", "Phan Mạnh Quỳnh", "Những bản ballad đậm chất tự sự", true)}
      ${pcard("national/golden-hour.jpg", "Golden Hour", "JVKE · 2022")}
    </div>
  </div>
  <div class="col g16"><div class="spec-title" style="margin:0">Card nghệ sĩ</div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:20px">
      ${[["son-tung-mtp/sontung.jpg", "Sơn Tùng M-TP", "2,1 Tr quan tâm"], ["phan-manh-quynh/banner.jpg", "Phan Mạnh Quỳnh", "890 N quan tâm"], ["dua lipa.jpg", "Dua Lipa", "1,4 Tr quan tâm"], ["taylor swift.jpg", "Taylor Swift", "3,2 Tr quan tâm"]].map(([c, n, f]) => `<div class="acard"><img src="${img(c)}"><div><div style="font-weight:600;font-size:14px">${n}</div><div class="xs muted" style="margin-top:3px">${f}</div></div><button class="btn btn-secondary btn-sm">${ic("IoPersonAddOutline", 14)} Quan tâm</button></div>`).join("")}
    </div>
  </div>
  <div class="col g10" style="grid-column:1/-1"><div class="spec-title" style="margin:0 0 4px">Dòng bài hát — bình thường · rê chuột · đang phát</div>
    <div class="card" style="padding:14px">
      <div class="thead cap"><span>#</span><span></span><span>Bài hát</span><span>Album</span><span></span><span style="text-align:right">${ic("IoTimeOutline", 14)}</span></div>
      ${srow(songs[2], 1)}${srow(songs[0], 2, "hover")}${srow(songs[1], 3, "playing")}${srow(songs[3], 4)}
    </div>
  </div>
</div></div>`;

/* --------------------------------------------------------------- ALBUM */
const album = () => shell("default", "album", `
<div style="position:relative;margin:-8px -32px 0;padding:24px 32px 28px">
  <div style="position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--primary) 30%,transparent),transparent)"></div>
  <div class="row g32" style="position:relative;align-items:flex-end">
    <img src="${img("phan-manh-quynh/cctvlc.jpg")}" style="width:220px;height:220px;border-radius:20px;box-shadow:0 24px 60px rgba(0,0,0,.5)">
    <div class="col g12 f1">
      <span class="cap">Album · 2019</span>
      <h1 class="h1" style="font-size:52px">Mắt Biếc OST</h1>
      <div class="row g8 sm"><img class="avatar" src="${img("phan-manh-quynh/banner.jpg")}" style="width:28px;height:28px"><b>Phan Mạnh Quỳnh</b><span class="muted">· 8 bài hát · 34 phút · 12,4 N lượt thích</span></div>
      <div class="row g12" style="margin-top:8px"><div class="play-fab" style="width:56px;height:56px">${ic("IoPlay", 26)}</div><button class="btn btn-secondary btn-icon">${ic("IoHeartOutline", 20)}</button><button class="btn btn-secondary btn-icon">${ic("IoShareSocialOutline", 20)}</button><button class="btn btn-ghost btn-icon">${ic("IoEllipsisHorizontal", 20)}</button></div>
    </div>
  </div>
</div>
<div class="thead cap" style="margin-top:4px"><span>#</span><span></span><span>Bài hát</span><span>Album</span><span></span><span style="text-align:right">${ic("IoTimeOutline", 14)}</span></div>
${srow({ ...songs[2], al: "Mắt Biếc OST" }, 1, "playing")}
${srow({ ...songs[7], al: "Mắt Biếc OST" }, 2, "hover")}
${srow({ t: "Có Một Nơi Như Thế", a: "Phan Mạnh Quỳnh", c: "phan-manh-quynh/cmnnt.jpg", d: "4:33", al: "Mắt Biếc OST" }, 3)}
${srow({ t: "Hãy Ra Khỏi Người Đó Đi", a: "Phan Mạnh Quỳnh", c: "phan-manh-quynh/hrkndd.jpg", d: "4:58", al: "Mắt Biếc OST" }, 4)}
<div class="row between" style="margin:26px 0 14px"><h2 class="h2">Có thể bạn cũng thích</h2><span class="muted sm row g4">Tất cả ${ic("IoChevronForward", 14)}</span></div>
<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:20px">
  ${pcard("phan-manh-quynh/triki.jpg", "Tri Kỷ", "Phan Mạnh Quỳnh · 2023")}
  ${pcard("son-tung-mtp/ctcht.jpg", "Chúng Ta Của Hiện Tại", "Sơn Tùng M-TP · 2020")}
  ${pcard("ndsct.jpg", "Ngày Đầu Sau Chia Tay", "Đức Phúc · 2018")}
  ${pcard("son-tung-mtp/ctktvn.jpg", "Chúng Ta Không Thuộc Về Nhau", "Sơn Tùng M-TP · 2016")}
  ${pcard("son-tung-mtp/mrmsc.png", "Muộn Rồi Mà Sao Còn", "Sơn Tùng M-TP · 2021")}
  ${pcard("ex.jpg", "22", "MONO · 2022")}
</div>
`, { shot: "album", song: songs[2] });

/* --------------------------------------------------------------- CHART */
const chart = () => {
  const bars = [62, 70, 66, 80, 74, 90, 86, 95, 88, 100, 92, 97];
  return shell("default", "chart", `
<div class="row between" style="margin-bottom:18px"><div class="row g16"><h1 class="h1" style="font-size:36px"><span class="grad-text">#M-Chart</span></h1><div class="play-fab" style="width:44px;height:44px">${ic("IoPlay", 20)}</div></div><div class="tabs"><span class="tab on">Việt Nam</span><span class="tab">US-UK</span><span class="tab">K-Pop</span></div></div>
<div style="display:grid;grid-template-columns:1.05fr 1fr;gap:24px">
  <div class="card" style="padding:22px;display:flex;flex-direction:column;gap:14px">
    <div class="row between"><h3 class="h3">Lượt nghe 24 giờ qua</h3><span class="badge badge-primary">Trực tiếp</span></div>
    <svg viewBox="0 0 600 260" style="width:100%;height:290px">
      <defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8B5CF6" stop-opacity=".35"/><stop offset="1" stop-color="#8B5CF6" stop-opacity="0"/></linearGradient></defs>
      ${[50, 110, 170, 230].map((y) => `<line x1="0" x2="600" y1="${y}" y2="${y}" stroke="#2E2A40" stroke-dasharray="4 6"/>`).join("")}
      <path d="M0 150 C60 130 90 170 150 120 S260 60 320 90 420 140 480 70 560 50 600 40 L600 260 L0 260Z" fill="url(#ga)"/>
      <path d="M0 150 C60 130 90 170 150 120 S260 60 320 90 420 140 480 70 560 50 600 40" fill="none" stroke="#8B5CF6" stroke-width="3"/>
      <path d="M0 190 C80 180 120 200 180 170 S300 150 360 160 460 120 520 130 580 110 600 105" fill="none" stroke="#EC4899" stroke-width="3"/>
      <path d="M0 215 C70 210 140 225 210 205 S330 200 400 190 500 185 600 175" fill="none" stroke="#F59E0B" stroke-width="3"/>
      <circle cx="480" cy="70" r="6" fill="#8B5CF6" stroke="#fff" stroke-width="2"/>
    </svg>
    <div class="row g20 xs"><span class="row g6"><i style="width:10px;height:10px;border-radius:3px;background:#8B5CF6"></i>Lạc Trôi</span><span class="row g6"><i style="width:10px;height:10px;border-radius:3px;background:#EC4899"></i>Có Chàng Trai Viết Lên Cây</span><span class="row g6"><i style="width:10px;height:10px;border-radius:3px;background:#F59E0B"></i>Dynamite</span></div>
  </div>
  <div class="col g4">
    ${[songs[0], songs[2], songs[3], songs[6], songs[4], songs[7]].map((s, i) => `<div class="srow ${i === 0 ? "playing" : ""}" style="grid-template-columns:44px 44px 1fr 44px 60px;height:62px">
      <div class="rank ${i < 3 ? "r" + (i + 1) : ""}">${i + 1}</div><img src="${img(s.c)}"><div class="f1"><div class="tt ell" style="font-weight:600">${s.t}</div><div class="ell muted xs" style="margin-top:3px">${s.a}</div></div>
      <div class="xs" style="text-align:center;color:${i % 3 === 1 ? "#FB7185" : "#4ADE80"}">${ic(i % 3 === 1 ? "IoCaretDown" : "IoCaretUp", 12)}${[2, 1, 3, 0, 4, 2][i] || "–"}</div><div class="muted sm" style="text-align:right">${[42, 31, 18, 12, 9, 7][i]}%</div></div>`).join("")}
  </div>
</div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:22px">
${[["Việt Nam",[songs[0],songs[2],songs[6]]],["US-UK",[songs[5],{t:"Alone",a:"Alan Walker",c:"national/alone.jpg",d:"2:41"},{t:"Stay",a:"The Kid LAROI, Justin Bieber",c:"national/stay.jpg",d:"2:21"}]],["K-Pop",[songs[3],songs[4],{t:"Butter",a:"BTS",c:"national/nvbts.jpg",d:"2:44"}]]].map(([n,l])=>`<div class="card" style="padding:16px 16px 10px"><div class="row between" style="margin-bottom:6px"><h3 class="h3">${n}</h3><span class="xs muted">Tuần 51</span></div>${l.map((s,i)=>`<div class="row g12" style="height:46px"><span class="rank ${"r"+(i+1)}" style="font-size:18px;width:18px">${i+1}</span><img src="${img(s.c)}" style="width:36px;height:36px;border-radius:8px"><div class="f1"><div class="sm ell" style="font-weight:600">${s.t}</div><div class="xs muted ell">${s.a}</div></div><span class="xs muted">${s.d}</span></div>`).join("")}</div>`).join("")}
</div>`, { shot: "chart", song: songs[0] });
};

/* ---------------------------------------------------------- NOW PLAYING */
const nowplaying = () => shell("default", "home", homeContent(), {
  shot: "nowplaying", song: songs[2], player: { lyrics: true, queue: true, hover: true },
  overlay: `
  <div style="position:absolute;left:0;right:360px;top:0;bottom:84px;overflow:hidden;background:var(--bg)">
    <img src="${img("phan-manh-quynh/cctvlc.jpg")}" style="position:absolute;inset:-40px;width:calc(100% + 80px);height:calc(100% + 80px);filter:blur(70px) saturate(1.3);opacity:.7">
    <div style="position:absolute;inset:0;background:rgba(10,8,16,.6)"></div>
    <div style="position:absolute;top:24px;right:28px;left:28px" class="row between"><div class="tabs" style="background:rgba(255,255,255,.06)"><span class="tab">Danh sách phát</span><span class="tab on">Lời bài hát</span><span class="tab">Bình luận</span></div><div class="navbtn" style="background:rgba(255,255,255,.08);color:#fff">${ic("IoChevronDown", 20)}</div></div>
    <div style="position:absolute;inset:100px 64px 40px;display:grid;grid-template-columns:340px 1fr;gap:64px;align-items:center">
      <div class="col g16"><img src="${img("phan-manh-quynh/cctvlc.jpg")}" style="width:340px;height:340px;border-radius:24px;box-shadow:0 30px 80px rgba(0,0,0,.6)"><div><div style="font-size:24px;font-weight:800">Có Chàng Trai Viết Lên Cây</div><div class="muted" style="margin-top:4px">Phan Mạnh Quỳnh</div></div></div>
      <div class="col g20" style="font-size:28px;font-weight:700;line-height:1.35">
        <span style="opacity:.3">Dòng lời đã hát qua hiện mờ dần</span>
        <span style="opacity:.45">Câu trước vẫn còn nhìn thấy</span>
        <span class="grad-text" style="font-size:32px">Dòng đang hát được tô màu</span>
        <span style="opacity:.6">Câu tiếp theo sáng dần lên</span>
        <span style="opacity:.35">Rồi đến những câu sau nữa</span>
        <span style="opacity:.2">Lời bài hát chạy theo nhạc</span>
      </div>
    </div>
  </div>
  <aside style="position:absolute;right:0;top:0;bottom:84px;width:360px;background:var(--elev);border-left:1px solid var(--border);padding:20px;display:flex;flex-direction:column;gap:8px">
    <div class="row between" style="margin-bottom:6px"><h3 class="h3" style="font-size:18px">Danh sách chờ</h3><div class="row g8 muted">${ic("IoTimerOutline", 20)}${ic("IoEllipsisHorizontal", 20)}</div></div>
    <div class="cap">Đang phát</div>
    <div class="srow playing" style="grid-template-columns:44px 1fr 20px;padding:0 8px"><img src="${img(songs[2].c)}"><div class="f1"><div class="tt ell" style="font-weight:600">${songs[2].t}</div><div class="xs muted">${songs[2].a}</div></div>${eq()}</div>
    <div class="cap" style="margin-top:10px">Tiếp theo</div>
    ${[songs[7], songs[0], songs[5], songs[8], songs[9]].map((s, i) => `<div class="srow ${i === 1 ? "hover" : ""}" style="grid-template-columns:44px 1fr 20px;padding:0 8px"><img src="${img(s.c)}"><div class="f1"><div class="ell" style="font-weight:600">${s.t}</div><div class="xs muted">${s.a}</div></div><span class="muted">${i === 1 ? ic("IoReorderTwo", 18) : ""}</span></div>`).join("")}
  </aside>`,
});

/* --------------------------------------------------------------- MODALS */
const modals = () => `<div class="shot desk t-default" data-shot="modals">
  <div style="position:absolute;inset:0;opacity:.9">${shell("default", "home", homeContent(), { shot: "_bg", song: songs[1] }).replace('data-shot="_bg"', "")}</div>
  <div class="scrim"></div>
  <div style="position:absolute;inset:48px;display:grid;grid-template-columns:440px 1fr 360px;gap:32px;align-items:start">
    <div class="modal col g16">
      <div class="row between"><h2 class="h2">Tạo playlist mới</h2><span class="btn btn-ghost btn-icon btn-sm">${ic("IoClose", 20)}</span></div>
      <div class="row g16"><div style="width:120px;height:120px;border-radius:16px;background:var(--surface-2);border:1.5px dashed var(--border);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--muted)" class="xs">${ic("IoImageOutline", 26)}Ảnh bìa</div>
        <div class="col g12 f1"><div class="field"><span class="label">Tên playlist</span><div class="input focus">Chill cuối tuần</div></div><div class="row between"><span class="sm">Công khai</span><span class="toggle on"></span></div></div></div>
      <div class="field"><span class="label">Mô tả</span><div class="input textarea">Những bài hát nhẹ nhàng cho sáng thứ Bảy…</div></div>
      <div class="row g12" style="justify-content:flex-end"><button class="btn btn-outline">Huỷ</button><button class="btn btn-primary">Tạo playlist</button></div>
    </div>
    <div class="col g24">
      <div class="popover" style="padding:8px;width:520px">
        <div class="search" style="background:var(--surface);border-color:var(--primary);margin:6px 6px 10px">${ic("IoSearch", 18)}<span style="color:var(--text)">lạc trôi</span></div>
        <div class="cap" style="padding:6px 12px">Kết quả hàng đầu</div>
        <div class="srow hover" style="grid-template-columns:52px 1fr auto;height:68px"><img src="${img(songs[0].c)}" style="width:52px;height:52px"><div><div style="font-weight:700">Lạc Trôi</div><div class="xs muted">Bài hát · Sơn Tùng M-TP</div></div><div class="play-fab" style="width:36px;height:36px">${ic("IoPlay", 16)}</div></div>
        <div class="cap" style="padding:10px 12px 6px">Gợi ý</div>
        ${["lạc trôi remix", "lạc trôi lofi", "sơn tùng m-tp"].map((q) => `<div class="row g12 sm" style="padding:9px 12px;color:var(--muted)">${ic("IoSearch", 16)}<span style="color:var(--text)">${q}</span></div>`).join("")}
      </div>
      <div class="popover" style="padding:20px;width:520px">
        <div class="row between" style="margin-bottom:14px"><h3 class="h3" style="font-size:18px">Chọn giao diện</h3><span class="muted">${ic("IoClose", 20)}</span></div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px">
          ${[["default", "Tím đêm"], ["theme_1", "Than chì"], ["theme_2", "Ban ngày"], ["theme_3", "Đại dương"], ["theme_4", "Hoa hồng"]].map(([k, n], i) => `<div class="col g6 t-${k}" style="align-items:center"><div style="width:100%;aspect-ratio:3/4;border-radius:12px;background:var(--bg);border:${i === 0 ? "2px solid #8B5CF6" : "1px solid var(--border)"};padding:8px;display:flex;flex-direction:column;gap:5px;position:relative"><div style="height:8px;width:60%;border-radius:4px;background:var(--surface-2)"></div><div style="flex:1;border-radius:6px;background:var(--surface)"></div><div style="height:10px;border-radius:4px;background:linear-gradient(90deg,var(--primary),var(--primary-2))"></div>${i === 0 ? `<span style="position:absolute;top:-8px;right:-8px;width:22px;height:22px;border-radius:50%;background:#8B5CF6;color:#fff;display:flex;align-items:center;justify-content:center">${ic("IoCheckmark", 14)}</span>` : ""}</div><span class="xs" style="color:#F5F3FF;font-weight:${i === 0 ? 700 : 500}">${n}</span></div>`).join("")}
        </div>
      </div>
    </div>
    <div class="popover" style="padding:8px">
      <div class="row between" style="padding:10px 12px"><h3 class="h3" style="font-size:18px">Thông báo</h3><span class="xs" style="color:var(--primary);font-weight:600">Đánh dấu đã đọc</span></div>
      ${[["phan-manh-quynh/triki.jpg", "Album mới: <b>Tri Kỷ</b>", "Phan Mạnh Quỳnh vừa phát hành", "2 phút", 1], ["national/dynamite.jpg", "Bài hát mới: <b>Dynamite</b>", "Đã được thêm vào K-Pop Bùng Nổ", "1 giờ", 1], ["son-tung-mtp/mnmba.jpg", "<b>Một Năm Mới Bình An</b>", "Gợi ý dành cho bạn", "Hôm qua", 1], ["national/alone.jpg", "Playlist <b>US-UK Hits</b>", "Có 3 bài hát mới", "2 ngày", 0]].map(([c, t, s, tm, unread]) => `<div class="row g12" style="padding:10px 12px;border-radius:12px;${unread ? "background:color-mix(in srgb,var(--primary) 8%,transparent)" : ""}"><img src="${img(c)}" style="width:44px;height:44px;border-radius:10px"><div class="f1"><div class="sm">${t}</div><div class="xs muted" style="margin-top:2px">${s} · ${tm}</div></div>${unread ? '<i style="width:8px;height:8px;border-radius:50%;background:var(--primary)"></i>' : ""}</div>`).join("")}
    </div>
  </div>
</div>`;

/* --------------------------------------------------------------- LOGIN */
const login = () => `<div class="shot desk t-default" data-shot="login">
  <div style="display:grid;grid-template-columns:1.1fr 1fr;height:100%">
    <div style="position:relative;overflow:hidden">
      <img src="${img("bg-login-page.jpg")}" style="position:absolute;inset:0;width:100%;height:100%">
      <div style="position:absolute;inset:0;background:linear-gradient(160deg,rgba(139,92,246,.55),rgba(13,11,20,.92) 70%)"></div>
      <div style="position:absolute;left:56px;top:48px" class="logo"><div class="mk grad">${ic("IoMusicalNotes", 18)}</div><span style="color:#fff">Music.</span></div>
      <div style="position:absolute;left:56px;right:56px;bottom:64px;color:#fff" class="col g16">
        <h1 class="h1" style="font-size:48px">Nghe nhạc theo<br>cách của bạn.</h1>
        <p style="color:rgba(255,255,255,.75);font-size:16px;max-width:440px;line-height:1.6">Hàng triệu bài hát, bảng xếp hạng cập nhật mỗi ngày và playlist được chọn riêng cho bạn.</p>
        <div class="row g8" style="margin-top:8px">${["son-tung-mtp/lt.jpg", "national/dynamite.jpg", "phan-manh-quynh/cctvlc.jpg", "national/golden-hour.jpg", "national/love-sick-girls.jpg"].map((c) => `<img src="${img(c)}" style="width:64px;height:64px;border-radius:12px;border:2px solid rgba(255,255,255,.2)">`).join("")}</div>
      </div>
    </div>
    <div style="display:flex;align-items:center;justify-content:center;background:var(--bg)">
      <div class="col g20" style="width:400px">
        <div><h1 class="h1" style="font-size:32px">Đăng nhập</h1><p class="muted" style="margin-top:8px">Chào mừng trở lại! Đăng nhập để tiếp tục nghe nhạc.</p></div>
        <div class="row g12"><button class="btn btn-secondary f1 btn-lg" style="justify-content:center"><img src="../../../src/assets/icons/icons8-google.svg" style="width:20px;height:20px"> Google</button><button class="btn btn-secondary f1 btn-lg" style="justify-content:center"><img src="../../../src/assets/icons/icons8-facebook.svg" style="width:20px;height:20px"> Facebook</button></div>
        <div class="row g12 xs muted"><span class="f1" style="height:1px;background:var(--border)"></span>hoặc dùng email<span class="f1" style="height:1px;background:var(--border)"></span></div>
        <div class="field"><span class="label">Email</span><div class="input focus">${ic("IoMailOutline", 18)}<span>ban@example.com</span></div></div>
        <div class="field"><span class="label">Mật khẩu</span><div class="input error">${ic("IoLockClosedOutline", 18)}<span class="f1">••••••</span>${ic("IoEyeOutline", 18)}</div><span class="err">Mật khẩu phải có ít nhất 8 ký tự</span></div>
        <div class="row between sm"><div class="row g8"><span class="check on">${ic("IoCheckmark", 14)}</span>Ghi nhớ đăng nhập</div><span style="color:var(--primary);font-weight:600">Quên mật khẩu?</span></div>
        <button class="btn btn-primary btn-lg" style="justify-content:center">Đăng nhập</button>
        <p class="sm muted" style="text-align:center">Chưa có tài khoản? <b style="color:var(--text)">Đăng ký ngay</b></p>
      </div>
    </div>
  </div>
</div>`;

/* ----------------------------------------------------------- DASHBOARD */
const dashSide = (active) => `<aside class="side">
  <div class="logo"><div class="mk grad">${ic("IoMusicalNotes", 18)}</div><span>Music<span class="muted" style="font-weight:600;font-size:13px;margin-left:6px">Admin</span></span></div>
  ${[["dash", "MdOutlineDashboard", "Tổng quan"], ["song", "IoMusicalNotesOutline", "Bài hát"], ["album", "IoDiscOutline", "Album"], ["artist", "IoMicOutline", "Nghệ sĩ"], ["pl", "RiPlayList2Line", "Playlist"], ["user", "IoPeopleOutline", "Cộng tác viên"]].map(([k, i, l]) => `<div class="nav ${k === active ? "on" : ""}">${ic(i, 20)}<span>${l}</span></div>`).join("")}
  <div class="f1"></div><div class="nav">${ic("IoLogOutOutline", 20)}<span>Đăng xuất</span></div>
</aside>`;
const dashTop = (crumb) => `<div class="top" style="border-bottom:1px solid var(--border)"><span class="muted sm">${crumb}</span><div class="f1"></div><div class="icon-btn">${ic("IoColorPaletteOutline", 20)}</div><div class="icon-btn">${ic("IoNotificationsOutline", 20)}<span class="dot">2</span></div><div class="row g10"><img class="avatar" src="${img("avatar.png")}" style="width:36px;height:36px"><div><div class="sm" style="font-weight:600">Admin</div><div class="xs muted">Quản trị viên</div></div></div></div>`;

const dashList = () => `<div class="shot desk t-default" data-shot="dash-list"><div class="app noplayer">${dashSide("song")}<main class="main">${dashTop("Quản lý  /  <b style='color:var(--text)'>Bài hát</b>")}<div class="content" style="padding-top:28px">
  <div class="row between" style="margin-bottom:20px"><div><h1 class="h1" style="font-size:28px">Danh sách bài hát</h1><p class="muted sm" style="margin-top:6px">1.248 bài hát trong hệ thống</p></div><button class="btn btn-primary">${ic("IoAdd", 18)} Thêm bài hát</button></div>
  <div class="row g12" style="margin-bottom:16px"><div class="search" style="width:360px;background:var(--surface);border-color:var(--border)">${ic("IoSearch", 18)} Tìm kiếm bài hát…</div><div class="input" style="width:180px;justify-content:space-between;color:var(--text);background:var(--surface)">Tất cả thể loại ${ic("IoChevronDown", 16)}</div><div class="input" style="width:160px;justify-content:space-between;color:var(--text);background:var(--surface)">Mới nhất ${ic("IoChevronDown", 16)}</div></div>
  <div class="card" style="overflow:hidden">
    <table class="tbl"><thead><tr><th style="width:40px"><span class="check"></span></th><th>Bài hát</th><th>Nghệ sĩ</th><th>Thể loại</th><th>Thời lượng</th><th>Lượt nghe</th><th>Trạng thái</th><th style="text-align:right">Thao tác</th></tr></thead><tbody>
    ${songs.slice(0, 7).map((s, i) => `<tr class="${i === 2 ? "hover" : ""}"><td><span class="check ${i === 2 ? "on" : ""}">${i === 2 ? ic("IoCheckmark", 14) : ""}</span></td><td><div class="row g12"><img src="${img(s.c)}" style="width:40px;height:40px;border-radius:8px"><b style="font-weight:600">${s.t}</b></div></td><td class="muted">${s.a}</td><td><span class="badge">${["V-POP", "V-POP", "BALLAD", "K-POP", "K-POP", "US-UK", "V-POP"][i]}</span></td><td class="muted">${s.d}</td><td class="muted">${["1,2 Tr", "980 N", "2,4 Tr", "3,1 Tr", "1,7 Tr", "860 N", "1,1 Tr"][i]}</td><td>${i === 5 ? '<span class="badge badge-danger">Ẩn</span>' : '<span class="badge badge-success">Hiển thị</span>'}</td><td><div class="row g4" style="justify-content:flex-end;color:var(--muted)"><span class="btn btn-ghost btn-icon btn-sm">${ic("IoCreateOutline", 18)}</span><span class="btn btn-ghost btn-icon btn-sm" style="color:#FB7185">${ic("IoTrashOutline", 18)}</span></div></td></tr>`).join("")}
    </tbody></table>
    <div class="row between" style="padding:14px 16px"><span class="sm muted">Hiển thị 1–7 trên 1.248</span><div class="pager"><span class="pg">${ic("IoChevronBack", 16)}</span><span class="pg on">1</span><span class="pg">2</span><span class="pg">3</span><span class="pg" style="border:none">…</span><span class="pg">179</span><span class="pg">${ic("IoChevronForward", 16)}</span></div></div>
  </div>
</div></main></div></div>`;

const dashForm = () => `<div class="shot desk t-default" data-shot="dash-form"><div class="app noplayer">${dashSide("song")}<main class="main">${dashTop("Quản lý  /  Bài hát  /  <b style='color:var(--text)'>Thêm mới</b>")}<div class="content" style="padding-top:28px">
  <div class="row between" style="margin-bottom:20px"><h1 class="h1" style="font-size:28px">Thêm bài hát</h1><div class="row g12"><button class="btn btn-outline">Huỷ</button><button class="btn btn-primary">${ic("IoCheckmark", 18)} Lưu bài hát</button></div></div>
  <div style="display:grid;grid-template-columns:320px 1fr;gap:24px">
    <div class="col g16">
      <div class="card" style="padding:18px" ><div class="label" style="margin-bottom:10px">Ảnh bìa</div><div style="position:relative;border-radius:14px;overflow:hidden;aspect-ratio:1"><img src="${img(songs[7].c)}" style="width:100%;height:100%"><div style="position:absolute;right:10px;bottom:10px" class="btn btn-sm" ><span style="background:rgba(0,0,0,.6);color:#fff;padding:6px 12px;border-radius:999px" class="row g6">${ic("IoCameraOutline", 14)} Đổi ảnh</span></div></div></div>
      <div class="card" style="padding:18px"><div class="label" style="margin-bottom:10px">File nhạc (.mp3)</div><div class="row g12" style="padding:12px;border-radius:12px;background:var(--surface-2)"><div style="width:40px;height:40px;border-radius:10px" class="grad row" ><span style="margin:auto;color:#fff">${ic("IoMusicalNote", 18)}</span></div><div class="f1"><div class="sm ell" style="font-weight:600">Tri Kỷ.mp3</div><div class="progress hover" style="margin-top:8px"><i style="width:72%"></i></div></div><span class="xs muted">72%</span></div></div>
    </div>
    <div class="card" style="padding:24px;display:grid;grid-template-columns:1fr 1fr;gap:18px 20px;align-content:start">
      <div class="field" style="grid-column:1/-1"><span class="label">Tên bài hát *</span><div class="input" style="color:var(--text)">Tri Kỷ</div></div>
      <div class="field"><span class="label">Nghệ sĩ *</span><div class="input" style="flex-wrap:wrap;gap:6px;height:auto;min-height:44px;padding:6px 10px"><span class="badge badge-primary">Phan Mạnh Quỳnh ${ic("IoClose", 12)}</span><span class="muted sm">Thêm nghệ sĩ…</span></div></div>
      <div class="field"><span class="label">Thể loại *</span><div class="input" style="flex-wrap:wrap;gap:6px;height:auto;min-height:44px;padding:6px 10px"><span class="badge badge-primary">Ballad ${ic("IoClose", 12)}</span><span class="badge badge-primary">V-Pop ${ic("IoClose", 12)}</span></div></div>
      <div class="field"><span class="label">Album</span><div class="input" style="justify-content:space-between;color:var(--text)">Tri Kỷ (Single) ${ic("IoChevronDown", 16)}</div></div>
      <div class="field"><span class="label">Ngày phát hành</span><div class="input" style="justify-content:space-between;color:var(--text)">20/12/2026 ${ic("IoCalendarOutline", 16)}</div></div>
      <div class="field" style="grid-column:1/-1"><span class="label">Lời bài hát</span>
        <div style="border:1px solid var(--border);border-radius:12px;overflow:hidden"><div class="row g16 muted" style="padding:10px 14px;background:var(--surface-2);border-bottom:1px solid var(--border)"><b>B</b><i>I</i><u>U</u>${ic("IoListOutline", 18)}${ic("IoLinkOutline", 18)}</div><div style="padding:14px;font-size:14px;line-height:1.7;height:150px;background:var(--surface-2)">Gặp nhau khi đất trời chuyển mùa<br>Cơn mưa ngang qua phố, lòng ai cũng thế<br>Tri kỷ ơi, ta ngồi lại đây…</div></div></div>
    </div>
  </div>
</div></main></div></div>`;

/* --------------------------------------------------------------- MOBILE */
const mobile = () => `<div class="shot board" data-shot="mobile" style="background:#1d1d21;display:flex;gap:56px;justify-content:center;align-items:center;padding:28px">
  <div class="phone t-default">
    <div class="status"><span>9:41</span><span class="row g4">${ic("IoCellular", 14)}${ic("IoWifi", 14)}${ic("IoBatteryFull", 18)}</span></div>
    <div style="padding:6px 18px" class="col g16">
      <div class="row between"><div><div class="xs muted">Chào buổi tối,</div><div style="font-size:22px;font-weight:800">Bạn ơi 👋</div></div><div class="row g8"><div class="icon-btn">${ic("IoNotificationsOutline", 20)}<span class="dot">3</span></div><img class="avatar" src="${img("avatar.png")}" style="width:40px;height:40px"></div></div>
      <div class="row g8" style="overflow:hidden"><span class="chip on">Tất cả</span><span class="chip">V-Pop</span><span class="chip">K-Pop</span><span class="chip">US-UK</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${[songs[0], songs[2], songs[3], songs[5]].map((s) => `<div class="row g8" style="background:var(--surface);border-radius:10px;overflow:hidden;height:52px"><img src="${img(s.c)}" style="width:52px;height:52px"><span class="xs ell" style="font-weight:600;padding-right:6px">${s.t}</span></div>`).join("")}</div>
      <h2 class="h2" style="font-size:18px">Gợi ý dành cho bạn</h2>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">${pcard("top-100-young.jpg", "Top 100 V-Pop", "Nghe nhiều nhất")}${pcard("national/nvbts.jpg", "K-Pop Bùng Nổ", "BTS, BLACKPINK…")}</div>
    </div>
    <div class="miniplayer"><img src="${img(songs[1].c)}"><div class="f1"><div class="sm ell" style="font-weight:600">${songs[1].t}</div><div class="xs muted">${songs[1].a}</div></div><span style="color:var(--primary)">${ic("IoHeart", 22)}</span>${ic("IoPause", 26)}<div class="bar"><i></i></div></div>
    <div class="tabbar">${[["IoHome", "Trang chủ", 1], ["IoSearch", "Tìm kiếm"], ["IoStatsChart", "#M-Chart"], ["IoLibrary", "Thư viện"]].map(([i, l, on]) => `<div class="ti ${on ? "on" : ""}">${ic(i, 22)}<span>${l}</span></div>`).join("")}</div>
  </div>
  <div class="phone t-default" style="background:linear-gradient(180deg,#3b2a5c,#0D0B14 60%)">
    <div class="status"><span>9:41</span><span class="row g4">${ic("IoCellular", 14)}${ic("IoWifi", 14)}${ic("IoBatteryFull", 18)}</span></div>
    <div style="padding:8px 26px" class="col g24">
      <div class="row between">${ic("IoChevronDown", 24)}<div style="text-align:center"><div class="cap">Đang phát từ</div><div class="sm" style="font-weight:600">Mắt Biếc OST</div></div>${ic("IoEllipsisHorizontal", 24)}</div>
      <img src="${img(songs[2].c)}" style="width:338px;height:338px;border-radius:20px;box-shadow:0 24px 60px rgba(0,0,0,.6);margin-top:12px">
      <div class="row between"><div class="f1"><div style="font-size:21px;font-weight:800" class="ell">Có Chàng Trai Viết Lên Cây</div><div class="muted">Phan Mạnh Quỳnh</div></div><span style="color:var(--primary)">${ic("IoHeart", 26)}</span></div>
      <div class="col g8"><div class="progress hover"><i style="width:38%"></i><span class="knob" style="left:38%"></span></div><div class="row between xs muted"><span>1:54</span><span>5:01</span></div></div>
      <div class="row between" style="padding:0 6px"><span style="color:var(--primary)">${ic("IoShuffle", 24)}</span>${ic("IoPlaySkipBack", 30)}<div style="width:68px;height:68px;border-radius:50%;background:#fff;color:#0D0B14;display:flex;align-items:center;justify-content:center">${ic("IoPause", 30)}</div>${ic("IoPlaySkipForward", 30)}<span class="muted">${ic("IoRepeat", 24)}</span></div>
      <div class="row between muted" style="padding:0 6px">${ic("MdLyrics", 22)}${ic("IoShareSocialOutline", 22)}${ic("IoListOutline", 22)}</div>
    </div>
  </div>
  <div class="phone t-default">
    <div class="status"><span>9:41</span><span class="row g4">${ic("IoCellular", 14)}${ic("IoWifi", 14)}${ic("IoBatteryFull", 18)}</span></div>
    <div style="padding:6px 18px" class="col g12">
      <div class="row g10"><span>${ic("IoChevronBack", 22)}</span><h2 class="h2" style="font-size:20px"><span class="grad-text">#M-Chart</span></h2></div>
      <div class="tabs" style="width:100%"><span class="tab on f1" style="justify-content:center">Việt Nam</span><span class="tab f1" style="justify-content:center">US-UK</span><span class="tab f1" style="justify-content:center">K-Pop</span></div>
      ${songs.slice(0, 8).map((s, i) => `<div class="srow ${i === 0 ? "playing" : ""}" style="grid-template-columns:30px 44px 1fr 20px;height:58px;padding:0 6px;gap:10px"><div class="rank ${i < 3 ? "r" + (i + 1) : ""}" style="font-size:22px">${i + 1}</div><img src="${img(s.c)}"><div class="f1"><div class="tt ell" style="font-weight:600;font-size:14px">${s.t}</div><div class="xs muted ell">${s.a}</div></div><span class="muted">${ic("IoEllipsisVertical", 18)}</span></div>`).join("")}
    </div>
    <div class="tabbar">${[["IoHome", "Trang chủ"], ["IoSearch", "Tìm kiếm"], ["IoStatsChart", "#M-Chart", 1], ["IoLibrary", "Thư viện"]].map(([i, l, on]) => `<div class="ti ${on ? "on" : ""}">${ic(i, 22)}<span>${l}</span></div>`).join("")}</div>
  </div>
</div>`;

/* ---------------------------------------------------------------- PAGE */
const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Music — mockups</title><style>${css}</style></head><body>
${tokens()}
${themes()}
${components()}
${cards()}
${home("default", "home")}
${home("theme_2", "home-light")}
${home("theme_4", "home-rose")}
${nowplaying()}
${album()}
${chart()}
${modals()}
${login()}
${dashList()}
${dashForm()}
${mobile()}
</body></html>`;

const out = path.join(__dirname, "mockups.html");
fs.writeFileSync(out, html);
console.log("Wrote", out);
