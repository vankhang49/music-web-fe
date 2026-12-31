/* Mockup hướng D — "Thẻ mềm" (Soft Cut).
 * Ngôn ngữ: khung ảnh khoét góc, nền kem, MỘT màu nhấn, nhãn viên thuốc, số liệu chữ to, kính mờ.
 * Chạy:  node docs/design/mockups/build-d.js && node docs/design/mockups/render-d.js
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
  lt: { t: "Lạc Trôi", a: "Sơn Tùng M-TP", c: "son-tung-mtp/lt.jpg", d: "3:52", n: "12,4 Tr" },
  cctv: { t: "Có Chàng Trai Viết Lên Cây", a: "Phan Mạnh Quỳnh", c: "phan-manh-quynh/cctvlc.jpg", d: "5:01", n: "9,8 Tr" },
  dyn: { t: "Dynamite", a: "BTS", c: "national/dynamite.jpg", d: "3:19", n: "8,1 Tr" },
  htca: { t: "Hãy Trao Cho Anh", a: "Sơn Tùng M-TP, Snoop Dogg", c: "son-tung-mtp/htca.jpg", d: "4:05", n: "7,3 Tr" },
  lsg: { t: "Lovesick Girls", a: "BLACKPINK", c: "national/love-sick-girls.jpg", d: "3:14", n: "6,6 Tr" },
  tk: { t: "Tri Kỷ", a: "Phan Mạnh Quỳnh", c: "phan-manh-quynh/triki.jpg", d: "4:47", n: "5,2 Tr" },
  gh: { t: "Golden Hour", a: "JVKE", c: "national/golden-hour.jpg", d: "3:29", n: "4,9 Tr" },
  ex: { t: "Em Xinh", a: "MONO", c: "ex.jpg", d: "3:01", n: "4,1 Tr" },
  nd: { t: "Ngày Đầu Sau Chia Tay", a: "Đức Phúc", c: "ndsct.jpg", d: "4:12", n: "3,7 Tr" },
  stay: { t: "Stay", a: "The Kid LAROI, Justin Bieber", c: "national/stay.jpg", d: "2:21", n: "3,5 Tr" },
  alone: { t: "Alone", a: "Alan Walker", c: "national/alone.jpg", d: "2:41", n: "3,1 Tr" },
  nnca: { t: "Nơi Này Có Anh", a: "Sơn Tùng M-TP", c: "son-tung-mtp/nnca.jpg", d: "4:20", n: "6,0 Tr" },
  ctcht: { t: "Chúng Ta Của Hiện Tại", a: "Sơn Tùng M-TP", c: "son-tung-mtp/ctcht.jpg", d: "5:01", n: "5,5 Tr" },
  mrmsc: { t: "Muộn Rồi Mà Sao Còn", a: "Sơn Tùng M-TP", c: "son-tung-mtp/mrmsc.png", d: "4:35", n: "5,0 Tr" },
  ctktvn: { t: "Chạy Ngay Đi", a: "Sơn Tùng M-TP", c: "son-tung-mtp/ctktvn.jpg", d: "4:08", n: "4,4 Tr" },
};

const ACCENTS = [
  { key: "default", name: "Hồng", acc: "#FF2E93" },
  { key: "theme_1", name: "Xanh điện", acc: "#3D5AFE" },
  { key: "theme_2", name: "Cam", acc: "#FF6A1A" },
  { key: "theme_3", name: "Lục", acc: "#14A86B" },
  { key: "theme_4", name: "Tím", acc: "#7B4DFF" },
];

const css = `
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700;800;900&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{background:#2a2a2e;font-family:'Be Vietnam Pro','Segoe UI',sans-serif;padding:40px;display:flex;flex-direction:column;gap:40px;align-items:flex-start}
img{display:block;object-fit:cover}
.ic{display:inline-flex;align-items:center;justify-content:center;line-height:0}
.shot{position:relative;overflow:hidden;flex:none;width:1440px;height:900px}
.row{display:flex;align-items:center}.col{display:flex;flex-direction:column}
.between{justify-content:space-between}.f1{flex:1;min-width:0}
.ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.D{--bg:#F4F1EC;--card:#FFFFFF;--soft:#EAE5DE;--ink:#1B1A1C;--muted:#7A746C;--line:#E2DCD3;--acc:#FF2E93;--on:#FFFFFF;--glass:rgba(255,255,255,.55);
   color:var(--ink)}
.D.dark{--bg:#17161A;--card:#222025;--soft:#2C2A31;--ink:#F4F1EC;--muted:#9C96A0;--line:#312E36;--glass:rgba(30,28,34,.55)}
.D .backdrop{position:absolute;inset:-60px;background-size:cover;background-position:center;filter:blur(60px) saturate(1.2);transform:scale(1.1)}
.D .backdrop::after{content:"";position:absolute;inset:0;background:rgba(255,248,240,.35)}
.D.dark .backdrop::after{background:rgba(10,8,12,.55)}
.D .panel{position:absolute;inset:28px;background:var(--bg);border-radius:44px;box-shadow:0 30px 80px rgba(40,20,10,.25);padding:20px;display:flex;gap:20px}
.num{font-weight:900;letter-spacing:-.06em;line-height:.85}
.lbl{font-size:12px;font-weight:600;color:var(--muted)}
.pill{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 16px;border-radius:999px;border:1.5px solid var(--ink);font-size:13px;font-weight:600;white-space:nowrap;color:var(--ink)}
.pill.soft{border-color:transparent;background:var(--soft)}
.pill.fill{border-color:var(--ink);background:var(--ink);color:var(--bg)}
.pill.acc{border-color:var(--acc);background:var(--acc);color:var(--on)}
.pill.sm{height:28px;padding:0 12px;font-size:12px}
.btn-acc{display:flex;align-items:center;justify-content:center;border-radius:50%;background:var(--acc);color:var(--on);box-shadow:0 10px 24px color-mix(in srgb,var(--acc) 45%,transparent)}
.btn-soft{display:flex;align-items:center;justify-content:center;border-radius:50%;background:var(--soft);color:var(--ink)}
.card{background:var(--card);border-radius:30px}
.glass{background:var(--glass);backdrop-filter:blur(18px) saturate(1.3);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.45)}
.D.dark .glass{border-color:rgba(255,255,255,.08)}
.D.dark .glass[style*="1B1A1C"]{background:rgba(255,255,255,.6);border-color:rgba(255,255,255,.45)}
.rail{width:76px;flex:none;display:flex;flex-direction:column;align-items:center;gap:16px}
.logo{width:56px;height:56px;border-radius:20px;background:var(--ink);color:var(--bg);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:24px;letter-spacing:-.06em}
.logo i{font-style:normal;color:var(--acc)}
.railbox{background:var(--soft);border-radius:999px;padding:10px 0;width:60px;display:flex;flex-direction:column;align-items:center;gap:6px}
.railbox .it{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--muted);position:relative}
.railbox .it.on{background:var(--card);color:var(--acc);box-shadow:0 4px 14px rgba(0,0,0,.08)}
.cut{position:relative;overflow:hidden;border-radius:36px}
.cut>img.bg{position:absolute;inset:0;width:100%;height:100%}
.nb{position:absolute;background:var(--bg);z-index:2}
.nc{position:absolute;z-index:2}
.search{height:48px;border-radius:999px;background:var(--card);display:flex;align-items:center;gap:10px;padding:0 18px;color:var(--muted);font-size:14px}
.bar{height:6px;border-radius:99px;background:var(--soft);position:relative}
.bar>i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:var(--acc)}
.bar>b{position:absolute;top:50%;width:16px;height:16px;border-radius:50%;background:var(--card);border:4px solid var(--acc);transform:translate(-50%,-50%)}
.cover{border-radius:22px}
.h2{font-size:22px;font-weight:800;letter-spacing:-.02em}
`;

/* ---- Khung ảnh khoét góc ----
 * cut(src, {tl,tr,bl,br}, style) — mỗi góc {w,h,r,html}: khối nền cắn vào ảnh, có 2 góc lõm bo r. */
const NB = (pos, w, h, r, html) => {
  const [v, hz] = [pos[0] === "t" ? "top" : "bottom", pos[1] === "l" ? "left" : "right"];
  const inner = { tl: "border-bottom-right-radius", tr: "border-bottom-left-radius", bl: "border-top-right-radius", br: "border-top-left-radius" }[pos];
  /* góc lõm: phần được tô nằm phía ngoài (sát mép ảnh) */
  const at = { tl: "100% 100%", tr: "0% 100%", bl: "100% 0%", br: "0% 0%" }[pos];
  const g = `background:radial-gradient(circle at ${at},transparent ${r - 0.5}px,var(--bg) ${r}px)`;
  return `<div class="nb" style="${v}:0;${hz}:0;width:${w}px;height:${h}px;${inner}:${r}px">${html || ""}</div>
  <div class="nc" style="${v}:0;${hz}:${w}px;width:${r}px;height:${r}px;${g}"></div>
  <div class="nc" style="${v}:${h}px;${hz}:0;width:${r}px;height:${r}px;${g}"></div>`;
};
const cut = (src, n, style, extra = "") =>
  `<div class="cut" style="${style}"><img class="bg" src="${img(src)}" style="${n.pos || ""}">${["tl", "tr", "bl", "br"].filter((k) => n[k]).map((k) => NB(k, n[k].w, n[k].h, n[k].r || 30, n[k].html)).join("")}${extra}</div>`;

const rail = (active = 0) => `<div class="rail">
  <div class="logo">m<i>.</i></div>
  <div class="railbox" style="margin-top:8px">${["IoHome", "IoCompassOutline", "IoStatsChart", "IoPersonOutline", "IoHeartOutline", "IoAlbumsOutline"].map((n, i) => `<div class="it ${i === active ? "on" : ""}">${ic(n, 20)}</div>`).join("")}</div>
  <div class="f1"></div>
  <div class="railbox" style="padding:8px 0"><div class="it">${ic("IoMoonOutline", 19)}</div><div class="it">${ic("IoSettingsOutline", 19)}</div></div>
  <div style="width:52px;height:52px;border-radius:50%;background:var(--soft);display:flex;align-items:center;justify-content:center;color:var(--muted)">${ic("IoPerson", 22)}</div>
</div>`;

const songRow = (s, i, opts = {}) => `<div class="row" style="gap:12px;height:${opts.h || 56}px">
  ${opts.rank ? `<div class="num" style="width:34px;font-size:22px;color:${i === 0 ? "var(--acc)" : "var(--muted)"}">${String(i + 1).padStart(2, "0")}</div>` : ""}
  <img class="cover" src="${img(s.c)}" style="width:${opts.cs || 46}px;height:${opts.cs || 46}px;border-radius:14px">
  <div class="f1"><div class="ell" style="font-weight:700;font-size:14px">${s.t}</div><div class="ell lbl" style="font-weight:500">${s.a}</div></div>
  <div class="lbl">${s.d}</div>
</div>`;

const miniPlayer = (s, w) => `<div class="card col" style="padding:18px;gap:14px;${w ? "width:" + w + "px" : ""}">
  <div class="row between"><span class="lbl">ĐANG PHÁT</span><span class="row" style="gap:6px;color:var(--muted)">${ic("IoEllipsisHorizontal", 18)}</span></div>
  <div class="row" style="gap:14px">
    <img src="${img(s.c)}" style="width:92px;height:92px;border-radius:22px;box-shadow:0 10px 24px rgba(0,0,0,.15)">
    <div class="f1"><div class="ell" style="font-weight:800;font-size:18px;letter-spacing:-.02em">${s.t}</div><div class="lbl ell" style="margin-top:4px">${s.a}</div>
      <div class="row" style="gap:6px;margin-top:10px"><span class="pill sm soft">${ic("IoHeart", 13)} Đã thích</span></div></div>
  </div>
  <div class="bar"><i style="width:38%"></i><b style="left:38%"></b></div>
  <div class="row between lbl"><span>1:28</span><span>${s.d}</span></div>
  <div class="row between" style="padding:0 6px">
    <span style="color:var(--muted)">${ic("IoShuffle", 20)}</span>
    <div class="btn-soft" style="width:46px;height:46px">${ic("IoPlaySkipBack", 18)}</div>
    <div class="btn-acc" style="width:64px;height:64px">${ic("IoPause", 26)}</div>
    <div class="btn-soft" style="width:46px;height:46px">${ic("IoPlaySkipForward", 18)}</div>
    <span style="color:var(--muted)">${ic("IoRepeat", 20)}</span>
  </div>
</div>`;

/* ================= TRANG CHỦ ================= */
const home = (shot, dark) => `<div class="shot D ${dark ? "dark" : ""}" data-shot="${shot}">
<div class="backdrop" style="background-image:url('${img("bg-st.jpg")}')"></div>
<div class="panel">
  ${rail(0)}
  <div class="col f1" style="gap:18px;min-width:0">
    <div class="row" style="gap:14px;height:52px">
      <div class="col"><span class="lbl">Chiều thứ Bảy</span><span style="font-size:24px;font-weight:800;letter-spacing:-.03em">Nghe gì hôm nay?</span></div>
      <div class="f1"></div>
      <div class="search" style="width:340px">${ic("IoSearch", 18)} Bài hát, nghệ sĩ, album…</div>
      <div class="btn-soft" style="width:48px;height:48px;background:var(--card)">${ic("IoNotificationsOutline", 20)}</div>
    </div>
    ${cut("bg-st.jpg", {
      pos: "object-position:50% 32%",
      tl: { w: 250, h: 132, r: 30, html: `<div style="padding:4px 0 0 4px" class="col"><div class="row" style="gap:8px"><span class="pill sm acc">#1 tuần này</span><span class="pill sm">V-Pop</span></div><div class="row" style="gap:10px;margin-top:12px;align-items:flex-end"><span class="num" style="font-size:72px">01</span><span class="lbl" style="padding-bottom:6px;line-height:1.3">tuần 51<br>giữ hạng 3 tuần</span></div></div>` },
      br: { w: 360, h: 104, r: 30, html: `<div class="row" style="gap:12px;padding:22px 0 0 26px"><div class="btn-acc" style="width:66px;height:66px">${ic("IoPlay", 28)}</div><div class="btn-soft" style="width:52px;height:52px">${ic("IoAdd", 22)}</div><div class="btn-soft" style="width:52px;height:52px">${ic("IoShareSocialOutline", 20)}</div><div class="col" style="margin-left:6px"><span class="num" style="font-size:30px">12,4<span style="font-size:16px"> Tr</span></span><span class="lbl">lượt nghe / 7 ngày</span></div></div>` },
    }, "height:430px;flex:none", `
      <div class="glass row" style="position:absolute;right:22px;top:22px;height:40px;border-radius:999px;padding:0 16px;gap:8px;font-size:13px;font-weight:700;z-index:3;color:#1B1A1C">${ic("IoPulse", 16)} Đang thịnh hành</div>
      <div class="glass col" style="position:absolute;left:24px;bottom:24px;width:360px;padding:18px 22px;border-radius:28px;z-index:3;color:#1B1A1C">
        <span style="font-size:12px;font-weight:700;opacity:.7">BÀI HÁT</span>
        <span style="font-size:46px;font-weight:900;letter-spacing:-.05em;line-height:1">Lạc Trôi</span>
        <span style="font-size:14px;font-weight:600;margin-top:6px">Sơn Tùng M-TP · 2017 · 3:52</span>
      </div>`)}
    <div class="row between" style="margin-top:2px"><span class="h2">Mới phát hành</span><div class="row" style="gap:8px"><span class="pill sm fill">Tất cả</span><span class="pill sm soft">Việt Nam</span><span class="pill sm soft">Quốc tế</span><div class="btn-soft" style="width:32px;height:32px;margin-left:6px">${ic("IoChevronBack", 16)}</div><div class="btn-soft" style="width:32px;height:32px">${ic("IoChevronForward", 16)}</div></div></div>
    <div class="row" style="gap:16px">${[S.nnca, S.dyn, S.tk, S.gh, S.lsg].map((s, i) => `<div class="card f1" style="padding:10px;border-radius:26px">
      <div style="position:relative"><img src="${img(s.c)}" style="width:100%;height:150px;border-radius:18px">${i === 0 ? `<div class="btn-acc" style="position:absolute;right:10px;bottom:10px;width:42px;height:42px">${ic("IoPlay", 18)}</div>` : ""}</div>
      <div style="padding:10px 6px 4px"><div class="ell" style="font-weight:700;font-size:14px">${s.t}</div><div class="ell lbl" style="font-weight:500">${s.a}</div></div></div>`).join("")}</div>
  </div>
  <div class="col" style="width:350px;flex:none;gap:18px">
    ${miniPlayer(S.cctv)}
    <div class="card col f1" style="padding:18px 18px 10px">
      <div class="row between" style="margin-bottom:6px"><span class="h2" style="font-size:18px">Tiếp theo</span><span class="pill sm soft">${ic("IoInfinite", 14)} Tự phát</span></div>
      ${[S.tk, S.nd, S.ctcht, S.gh].map((s) => songRow(s, 0, { h: 58 })).join("")}
    </div>
  </div>
</div></div>`;

/* ================= TRANG NGHỆ SĨ ================= */
const artist = () => `<div class="shot D" data-shot="d-artist">
<div class="backdrop" style="background-image:url('${img("bg-st.jpg")}')"></div>
<div class="panel">
  ${rail(3)}
  ${cut("bg-st.jpg", {
    pos: "object-position:36% 50%",
    tl: { w: 210, h: 70, r: 28, html: `<div style="padding:6px 0 0 6px"><span class="pill">${ic("IoArrowBack", 15)} Trang chủ</span></div>` },
    bl: { w: 300, h: 230, r: 32, html: `<div class="col" style="padding:34px 0 0 8px"><span class="lbl">NĂM HOẠT ĐỘNG</span><div class="row" style="gap:10px;align-items:flex-end;margin-top:8px"><span class="num" style="font-size:96px">2012</span><span class="lbl" style="padding-bottom:10px">– nay</span></div><div class="row" style="gap:8px;margin-top:16px"><span class="pill sm">Ca sĩ</span><span class="pill sm">Nhạc sĩ</span><span class="pill sm">V-Pop</span></div></div>` },
    tr: { w: 96, h: 300, r: 30, html: `<div class="col" style="gap:20px;align-items:center;padding:26px 0 0 18px"><div class="col" style="align-items:center;gap:4px">${ic("IoHeart", 20)}<span style="font-weight:800;font-size:15px">4,2Tr</span></div><div class="col" style="align-items:center;gap:4px">${ic("IoMusicalNotes", 20)}<span style="font-weight:800;font-size:15px">48</span></div><div class="col" style="align-items:center;gap:4px">${ic("IoDisc", 20)}<span style="font-weight:800;font-size:15px">6</span></div></div>` },
  }, "width:720px;flex:none", `
    <div class="glass col" style="position:absolute;right:120px;bottom:28px;width:290px;padding:20px;border-radius:30px;z-index:3;color:#1B1A1C">
      <span style="font-size:12px;font-weight:700;opacity:.7">NGHỆ SĨ</span>
      <span style="font-size:40px;font-weight:900;letter-spacing:-.05em;line-height:1;margin-top:4px">Sơn Tùng<br><span style="color:var(--acc)">M-TP</span></span>
      <div class="row" style="gap:10px;margin-top:16px"><div class="btn-acc" style="width:52px;height:52px">${ic("IoPlay", 22)}</div><span class="pill" style="border-color:#1B1A1C;color:#1B1A1C">${ic("IoPersonAdd", 15)} Theo dõi</span></div>
    </div>`)}
  <div class="col f1" style="gap:18px;min-width:0">
    <div class="row" style="gap:14px"><div class="search f1">${ic("IoSearch", 18)} Tìm trong trang nghệ sĩ…</div><div class="btn-soft" style="width:48px;height:48px;background:var(--card)">${ic("IoEllipsisHorizontal", 20)}</div></div>
    <div class="row" style="gap:14px">
      <div class="card col f1" style="padding:18px"><span class="lbl">QUÊ QUÁN</span><span class="row" style="gap:6px;font-weight:800;font-size:18px;margin-top:6px">${ic("IoLocationOutline", 18)} Thái Bình</span></div>
      <div class="card col f1" style="padding:18px"><span class="lbl">NGHE THÁNG NÀY</span><span class="num" style="font-size:34px;margin-top:8px">18,6<span style="font-size:16px"> Tr</span></span></div>
      <div class="card col f1" style="padding:18px;background:var(--acc);color:var(--on)"><span class="lbl" style="color:inherit;opacity:.8">HẠNG BXH</span><span class="num" style="font-size:34px;margin-top:8px">#1</span></div>
    </div>
    <div class="card col" style="padding:18px 20px 8px">
      <div class="row between" style="margin-bottom:4px"><span class="h2" style="font-size:18px">Nổi bật</span><span class="lbl">Xem tất cả →</span></div>
      ${[S.lt, S.nnca, S.htca, S.ctcht, S.mrmsc].map((s, i) => songRow(s, i, { rank: true, h: 58 })).join("")}
    </div>
    <div class="row between"><span class="h2" style="font-size:18px">Album & MV</span><div class="row" style="gap:8px"><div class="btn-soft" style="width:32px;height:32px">${ic("IoChevronBack", 16)}</div><div class="btn-soft" style="width:32px;height:32px">${ic("IoChevronForward", 16)}</div></div></div>
    <div class="row" style="gap:14px">${[S.ctktvn, S.nnca, S.htca, S.mrmsc].map((s, i) => `<div class="f1" style="position:relative"><img src="${img(s.c)}" style="width:100%;height:112px;border-radius:22px">${i === 0 ? `<span class="glass pill sm" style="position:absolute;left:8px;bottom:8px;border:none;color:#1B1A1C">${ic("IoPlay", 12)} MV</span>` : ""}</div>`).join("")}</div>
  </div>
</div></div>`;

/* ================= ĐANG PHÁT ================= */
const nowPlaying = () => `<div class="shot D" data-shot="d-nowplaying">
<div class="backdrop" style="background-image:url('${img(S.cctv.c)}')"></div>
<div class="panel" style="padding:26px">
  ${cut(S.cctv.c, {
    tl: { w: 290, h: 64, r: 28, html: `<div style="padding:4px 0 0 4px" class="row" style="gap:8px"><span class="pill">${ic("IoChevronDown", 15)} Thu nhỏ</span></div>` },
    br: { w: 190, h: 150, r: 34, html: `<div class="row" style="gap:12px;padding:30px 0 0 30px"><div class="btn-acc" style="width:96px;height:96px">${ic("IoPause", 40)}</div></div>` },
  }, "width:600px;height:auto;flex:none", ``)}
  <div class="col f1" style="padding:8px 10px 0 18px;min-width:0">
    <div class="row" style="gap:8px"><span class="pill sm acc">Đang phát</span><span class="pill sm">Danh sách V-Pop</span><div class="f1"></div><div class="btn-soft" style="width:40px;height:40px">${ic("IoShareSocialOutline", 18)}</div><div class="btn-soft" style="width:40px;height:40px">${ic("IoEllipsisHorizontal", 18)}</div></div>
    <div style="font-size:58px;font-weight:900;letter-spacing:-.05em;line-height:1;margin-top:28px">Có Chàng Trai<br>Viết Lên Cây</div>
    <div class="row" style="gap:12px;margin-top:16px"><div style="width:40px;height:40px;border-radius:50%;background:url('${img("phan-manh-quynh/banner.jpg")}') center/cover"></div><span style="font-weight:700;font-size:16px">Phan Mạnh Quỳnh</span><span class="pill sm soft">${ic("IoPersonAdd", 12)} Theo dõi</span></div>
    <div class="row" style="gap:18px;margin-top:34px;align-items:flex-end"><span class="num" style="font-size:64px">1:54</span><span class="num" style="font-size:28px;color:var(--muted);padding-bottom:6px">/ 5:01</span></div>
    <div class="bar" style="margin-top:16px;height:8px"><i style="width:38%"></i><b style="left:38%;width:20px;height:20px"></b></div>
    <div class="row" style="gap:14px;margin-top:26px">
      <div class="btn-soft" style="width:52px;height:52px">${ic("IoShuffle", 20)}</div>
      <div class="btn-soft" style="width:60px;height:60px">${ic("IoPlaySkipBack", 22)}</div>
      <div class="btn-soft" style="width:60px;height:60px">${ic("IoPlaySkipForward", 22)}</div>
      <div class="btn-soft" style="width:52px;height:52px">${ic("IoRepeat", 20)}</div>
      <div class="f1"></div>
      <span class="pill">${ic("IoHeart", 15)} Đã thích</span><span class="pill">${ic("IoVolumeMedium", 15)} 70%</span>
    </div>
    <div class="row" style="gap:6px;margin-top:30px;background:var(--soft);padding:5px;border-radius:999px;width:max-content"><span class="pill sm fill" style="height:32px">Lời bài hát</span><span class="pill sm" style="border-color:transparent;height:32px">Tiếp theo</span><span class="pill sm" style="border-color:transparent;height:32px">Nghệ sĩ</span></div>
    <div class="card col" style="margin-top:14px;padding:18px 22px;gap:8px;flex:1">
      <span style="font-size:15px;color:var(--muted);font-weight:600">Dòng lời đã hát qua hiện mờ</span>
      <span style="font-size:22px;font-weight:800;letter-spacing:-.02em"><span style="color:var(--acc)">Dòng đang hát</span> nổi bật bằng màu nhấn</span>
      <span style="font-size:15px;color:var(--muted);font-weight:600">Câu tiếp theo chờ sẵn bên dưới</span>
    </div>
  </div>
</div></div>`;

/* ================= BXH ================= */
const chart = () => {
  const rows = [S.cctv, S.dyn, S.htca, S.lsg, S.tk, S.gh, S.ex];
  const ch = ["▲1", "▼1", "—", "▲4", "▼2", "▲1", "MỚI"];
  return `<div class="shot D" data-shot="d-chart">
<div class="backdrop" style="background-image:url('${img(S.lt.c)}')"></div>
<div class="panel">
  ${rail(2)}
  <div class="col" style="width:470px;flex:none;gap:16px">
    <div class="col" style="padding:6px 4px 0"><span class="lbl">BẢNG XẾP HẠNG · TUẦN 51</span><span class="num" style="font-size:118px;margin-top:10px">TOP<br>100<span style="color:var(--acc)">.</span></span>
      <div class="row" style="gap:8px;margin-top:18px"><span class="pill fill">V-Pop</span><span class="pill">US-UK</span><span class="pill">K-Pop</span></div></div>
    ${cut(S.lt.c, {
      tl: { w: 150, h: 120, r: 30, html: `<div class="col" style="padding:4px 0 0 6px"><span class="num" style="font-size:78px;color:var(--acc)">01</span><span class="lbl" style="margin-top:4px">▲ 2 bậc</span></div>` },
      br: { w: 92, h: 92, r: 28, html: `<div style="padding:18px 0 0 18px"><div class="btn-acc" style="width:66px;height:66px">${ic("IoPlay", 28)}</div></div>` },
    }, "flex:1", `<div class="glass col" style="position:absolute;left:18px;bottom:18px;padding:14px 18px;border-radius:24px;z-index:3;color:#1B1A1C"><span style="font-weight:900;font-size:26px;letter-spacing:-.04em">Lạc Trôi</span><span style="font-size:13px;font-weight:600">Sơn Tùng M-TP · 12,4 Tr lượt nghe</span></div>`)}
  </div>
  <div class="col f1" style="gap:10px;min-width:0">
    <div class="row" style="gap:12px;height:52px"><div class="search f1">${ic("IoSearch", 18)} Tìm trong bảng xếp hạng…</div><span class="pill soft" style="height:48px">${ic("IoCalendarOutline", 16)} Tuần 51 · 2026</span><span class="pill acc" style="height:48px">${ic("IoPlay", 15)} Phát tất cả</span></div>
    ${rows.map((s, i) => `<div class="card row" style="height:${i === 0 ? 96 : 86}px;padding:0 22px 0 18px;gap:18px;border-radius:28px">
      <span class="num" style="width:62px;font-size:44px;color:${i < 2 ? "var(--ink)" : "var(--muted)"}">${String(i + 2).padStart(2, "0")}</span>
      <img src="${img(s.c)}" style="width:58px;height:58px;border-radius:18px">
      <div class="f1"><div class="ell" style="font-weight:800;font-size:16px">${s.t}</div><div class="ell lbl" style="font-weight:500;margin-top:2px">${s.a}</div></div>
      <span class="pill sm ${ch[i] === "MỚI" ? "acc" : "soft"}" style="min-width:56px;justify-content:center;${ch[i].startsWith("▲") ? "color:#14A86B" : ch[i].startsWith("▼") ? "color:#E0574A" : ""}">${ch[i]}</span>
      <div style="width:150px" class="col"><div class="bar"><i style="width:${[86, 74, 62, 55, 48, 42, 35][i]}%"></i></div><span class="lbl" style="margin-top:6px">${s.n} lượt nghe</span></div>
      <span class="lbl" style="width:40px">${s.d}</span>
      <div class="btn-soft" style="width:44px;height:44px">${ic("IoPlay", 18)}</div>
    </div>`).join("")}
  </div>
</div></div>`;
};

/* ================= 5 MÀU NHẤN + TỐI ================= */
const themes = () => `<div class="shot" data-shot="d-themes" style="background:#E9E5DF;padding:50px 56px">
  <div style="font-size:15px;font-weight:700;color:#7A746C;letter-spacing:.12em">5 THEME = 5 MÀU NHẤN · MỖI MÀU CÓ BẢN SÁNG VÀ TỐI</div>
  <div class="row" style="gap:22px;margin-top:26px;align-items:stretch">${ACCENTS.map((a, i) => `<div class="col" style="flex:1;gap:16px">
    ${[false, true].map((dark) => `<div class="D ${dark ? "dark" : ""}" style="--acc:${a.acc};background:var(--bg);border-radius:32px;padding:16px;height:356px;position:relative">
      ${cut([S.lt.c, S.dyn.c, S.gh.c, S.lsg.c, S.tk.c][i], {
        tl: { w: 70, h: 54, r: 20, html: `<span class="num" style="font-size:40px;color:var(--acc)">0${i + 1}</span>` },
        br: { w: 70, h: 70, r: 20, html: `<div style="padding:12px 0 0 12px"><div class="btn-acc" style="width:52px;height:52px">${ic("IoPlay", 22)}</div></div>` },
      }, "height:180px;border-radius:26px")}
      <div style="font-weight:800;font-size:17px;color:var(--ink);margin-top:14px">${a.name}${dark ? " · tối" : ""}</div>
      <div class="lbl" style="margin-top:2px">${a.key} · ${a.acc}</div>
      <div class="row" style="gap:6px;margin-top:12px"><span class="pill sm acc">Đang phát</span><span class="pill sm">V-Pop</span></div>
      <div class="bar" style="margin-top:16px"><i style="width:55%"></i><b style="left:55%"></b></div>
    </div>`).join("")}
  </div>`).join("")}</div>
</div>`;

/* ================= THÀNH PHẦN ================= */
const components = () => `<div class="shot D" data-shot="d-components" style="background:var(--bg);padding:48px 56px">
  <div class="row" style="gap:40px;align-items:flex-start">
    <div class="col" style="width:520px;gap:16px">
      <span class="lbl" style="letter-spacing:.12em">KHUNG KHOÉT GÓC — THÀNH PHẦN CHỮ KÝ</span>
      <div style="position:relative">${cut("bg-st.jpg", {
        tl: { w: 190, h: 96, r: 30, html: `<div style="padding:6px"><span class="pill sm">Khối thông tin</span><div class="lbl" style="margin-top:10px;line-height:1.4">cắn vào ảnh,<br>2 góc lõm bo tròn</div></div>` },
        br: { w: 120, h: 110, r: 30, html: `<div style="padding:24px 0 0 26px"><div class="btn-acc" style="width:72px;height:72px">${ic("IoPlay", 30)}</div></div>` },
        bl: { w: 150, h: 64, r: 26, html: `<div style="padding:22px 0 0 6px" class="lbl">góc ← tùy chọn</div>` },
      }, "height:340px")}
        <div style="position:absolute;left:190px;top:0;width:30px;height:30px;border:2px dashed var(--acc);border-radius:0 0 0 0;z-index:5"></div>
        <div style="position:absolute;left:226px;top:4px;z-index:5;font-size:12px;font-weight:700;color:#fff;background:var(--acc);padding:3px 8px;border-radius:99px">góc lõm r = 30</div>
      </div>
      <div class="lbl" style="font-size:13px;line-height:1.5">Mỗi trang chỉ dùng 1–2 khung khoét. Góc lõm tạo bằng radial-gradient (không cần SVG), khối bám màu nền trang nên tự đổi theo theme sáng/tối.</div>
    </div>
    <div class="col f1" style="gap:26px">
      <div class="col" style="gap:12px"><span class="lbl" style="letter-spacing:.12em">NÚT</span>
        <div class="row" style="gap:12px"><div class="btn-acc" style="width:64px;height:64px">${ic("IoPlay", 26)}</div><div class="btn-soft" style="width:52px;height:52px">${ic("IoPlaySkipForward", 20)}</div><span class="pill acc" style="height:48px;padding:0 22px">${ic("IoPlay", 15)} Phát tất cả</span><span class="pill fill" style="height:48px;padding:0 22px">Lưu</span><span class="pill" style="height:48px;padding:0 22px">Theo dõi</span><span class="pill soft" style="height:48px;padding:0 22px">Hủy</span></div></div>
      <div class="col" style="gap:12px"><span class="lbl" style="letter-spacing:.12em">NHÃN VIÊN THUỐC</span>
        <div class="row" style="gap:8px"><span class="pill sm">V-Pop</span><span class="pill sm">Ballad</span><span class="pill sm fill">Đang chọn</span><span class="pill sm acc">#1 tuần này</span><span class="pill sm soft">${ic("IoTimeOutline", 12)} 3:52</span><span class="pill sm soft" style="color:#14A86B">▲ 2</span></div></div>
      <div class="col" style="gap:12px"><span class="lbl" style="letter-spacing:.12em">Ô NHẬP</span>
        <div class="row" style="gap:12px"><div class="search f1" style="background:var(--card)">${ic("IoSearch", 18)} Bài hát, nghệ sĩ…</div><div class="search f1" style="background:var(--card);border:2px solid var(--acc);color:var(--ink)">${ic("IoMailOutline", 18)} ban@example.com</div></div></div>
      <div class="row" style="gap:18px;align-items:flex-start">
        <div class="col" style="gap:12px;width:300px"><span class="lbl" style="letter-spacing:.12em">SỐ LIỆU CHỮ TO</span>
          <div class="card col" style="padding:20px"><span class="lbl">NGHE THÁNG NÀY</span><span class="num" style="font-size:54px;margin-top:10px">18,6<span style="font-size:20px"> Tr</span></span><span class="lbl" style="color:#14A86B;margin-top:6px">▲ 12% so với tháng trước</span></div></div>
        <div class="col f1" style="gap:12px"><span class="lbl" style="letter-spacing:.12em">TRÌNH PHÁT</span>${miniPlayer(S.gh)}</div>
      </div>
    </div>
  </div>
</div>`;

/* ================= MOBILE ================= */
const phone = (inner, dark) => `<div class="D ${dark ? "dark" : ""}" style="width:372px;height:790px;border-radius:52px;background:#111;padding:10px;box-shadow:0 30px 60px rgba(0,0,0,.4)">
  <div style="width:100%;height:100%;border-radius:44px;background:var(--bg);overflow:hidden;position:relative;color:var(--ink)">
    <div class="row between" style="height:44px;padding:0 28px;font-size:14px;font-weight:700"><span>9:41</span><span class="row" style="gap:5px">${ic("IoCellular", 14)}${ic("IoWifi", 14)}${ic("IoBatteryFull", 18)}</span></div>
    ${inner}
  </div></div>`;
const tabbar = (on) => `<div class="row" style="position:absolute;left:14px;right:14px;bottom:14px;height:64px;border-radius:999px;background:var(--ink);justify-content:space-around;padding:0 8px">${["IoHome", "IoCompassOutline", "IoStatsChart", "IoPersonOutline"].map((n, i) => `<div style="width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;${i === on ? "background:var(--acc);color:#fff" : "color:var(--bg);opacity:.7"}">${ic(n, 20)}</div>`).join("")}</div>`;
const mini = (s) => `<div class="card row" style="position:absolute;left:14px;right:14px;bottom:90px;height:64px;padding:0 8px;gap:10px;border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,.12)"><img src="${img(s.c)}" style="width:48px;height:48px;border-radius:16px"><div class="f1"><div class="ell" style="font-weight:700;font-size:14px">${s.t}</div><div class="lbl ell">${s.a}</div></div><div class="btn-acc" style="width:44px;height:44px">${ic("IoPause", 18)}</div></div>`;
const mobile = () => `<div class="shot" data-shot="d-mobile" style="background:linear-gradient(135deg,#EDE8E1,#D9D2C8);display:flex;gap:56px;justify-content:center;align-items:center">
  ${phone(`<div style="padding:6px 16px" class="col">
    <div class="row between"><div class="logo" style="width:44px;height:44px;border-radius:16px;font-size:19px">m<i>.</i></div><div class="btn-soft" style="width:44px;height:44px">${ic("IoSearch", 19)}</div></div>
    <div style="font-size:26px;font-weight:900;letter-spacing:-.04em;margin-top:14px">Nghe gì hôm nay?</div>
    <div style="margin-top:12px">${cut("bg-st.jpg", {
      pos: "object-position:36% 50%",
      tl: { w: 104, h: 72, r: 22, html: `<span class="num" style="font-size:56px">01</span>` },
      br: { w: 78, h: 78, r: 22, html: `<div style="padding:14px 0 0 14px"><div class="btn-acc" style="width:58px;height:58px">${ic("IoPlay", 24)}</div></div>` },
    }, "height:270px;border-radius:30px", `<div class="glass col" style="position:absolute;left:12px;bottom:12px;padding:10px 14px;border-radius:20px;z-index:3;color:#1B1A1C"><span style="font-weight:900;font-size:22px;letter-spacing:-.04em">Lạc Trôi</span><span style="font-size:11px;font-weight:600">Sơn Tùng M-TP</span></div>`)}</div>
    <div class="row" style="gap:6px;margin-top:14px"><span class="pill sm fill">Tất cả</span><span class="pill sm">V-Pop</span><span class="pill sm">K-Pop</span><span class="pill sm">US-UK</span></div>
    <div class="row" style="gap:10px;margin-top:14px">${[S.nnca, S.dyn, S.tk].map((s) => `<div class="f1"><img src="${img(s.c)}" style="width:100%;height:100px;border-radius:20px"><div class="ell" style="font-weight:700;font-size:12px;margin-top:6px">${s.t}</div></div>`).join("")}</div>
  </div>${mini(S.cctv)}${tabbar(0)}`)}
  ${phone(`${cut("bg-st.jpg", {
      pos: "object-position:36% 50%",
      tl: { w: 64, h: 64, r: 22, html: `<div style="padding:8px"><div class="btn-soft" style="width:44px;height:44px;background:var(--card)">${ic("IoArrowBack", 18)}</div></div>` },
      br: { w: 150, h: 112, r: 26, html: `<div class="col" style="padding:18px 0 0 20px"><span class="lbl">HOẠT ĐỘNG</span><span class="num" style="font-size:44px;margin-top:6px">2012</span></div>` },
    }, "height:380px;margin:0 12px;border-radius:34px", `<div class="glass col" style="position:absolute;left:14px;bottom:14px;padding:12px 16px;border-radius:22px;z-index:3;color:#1B1A1C"><span style="font-weight:900;font-size:24px;letter-spacing:-.04em;line-height:1">Sơn Tùng<br><span style="color:var(--acc)">M-TP</span></span></div>`)}
    <div style="padding:14px 18px" class="col">
      <div class="row" style="gap:8px"><div class="btn-acc" style="width:48px;height:48px">${ic("IoPlay", 20)}</div><span class="pill">${ic("IoPersonAdd", 14)} Theo dõi</span><span class="pill sm soft" style="margin-left:auto">${ic("IoHeart", 12)} 4,2Tr</span></div>
      <div class="h2" style="font-size:17px;margin-top:16px">Nổi bật</div>
      ${[S.lt, S.nnca, S.htca].map((s, i) => songRow(s, i, { rank: true, h: 54, cs: 40 })).join("")}
    </div>${tabbar(3)}`)}
  ${phone(`<div style="padding:4px 14px" class="col">
    <div class="row between"><div class="btn-soft" style="width:42px;height:42px">${ic("IoChevronDown", 18)}</div><span class="pill sm">Danh sách V-Pop</span><div class="btn-soft" style="width:42px;height:42px">${ic("IoEllipsisHorizontal", 18)}</div></div>
    <div style="margin-top:14px">${cut(S.cctv.c, {
      br: { w: 96, h: 96, r: 26, html: `<div style="padding:16px 0 0 16px"><div class="btn-acc" style="width:76px;height:76px">${ic("IoPause", 32)}</div></div>` },
    }, "height:330px;border-radius:32px")}</div>
    <div style="font-size:26px;font-weight:900;letter-spacing:-.04em;line-height:1.1;margin-top:16px">Có Chàng Trai<br>Viết Lên Cây</div>
    <div class="lbl" style="font-size:14px;margin-top:4px">Phan Mạnh Quỳnh</div>
    <div class="row" style="gap:10px;margin-top:16px;align-items:flex-end"><span class="num" style="font-size:38px">1:54</span><span class="lbl" style="padding-bottom:4px">/ 5:01</span></div>
    <div class="bar" style="margin-top:10px"><i style="width:38%"></i><b style="left:38%"></b></div>
    <div class="row between" style="margin-top:20px;padding:0 4px">
      <span style="color:var(--muted)">${ic("IoShuffle", 22)}</span><div class="btn-soft" style="width:54px;height:54px">${ic("IoPlaySkipBack", 20)}</div><div class="btn-soft" style="width:54px;height:54px">${ic("IoPlaySkipForward", 20)}</div><span style="color:var(--muted)">${ic("IoRepeat", 22)}</span><span class="pill sm">${ic("IoHeart", 12)} Thích</span>
    </div>
  </div>`, true)}
</div>`;

const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Music — hướng D Thẻ mềm</title><style>${css}</style></head><body>
${home("d-home", false)}
${home("d-home-dark", true)}
${artist()}
${nowPlaying()}
${chart()}
${themes()}
${components()}
${mobile()}
</body></html>`;
fs.writeFileSync(path.join(__dirname, "mockups-d.html"), html);
console.log("Wrote mockups-d.html");
