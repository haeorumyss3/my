(() => {
"use strict";

// ═════════ 설정 ═════════
const CFG = window.MATJUL_CONFIG || {};
const HAS_KAKAO = !!CFG.kakaoJsKey;
const HAS_SB = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
const DEFAULT_LOC = { lat: 37.5446, lng: 127.0557, label: "성수동" };

// ═════════ 예시 데이터 (키가 없을 때) ═════════
// x, y: 성수동 기준점(700, 450)에서의 위치(m)
const SAMPLE_RAW = [
  [1, "성수 손칼국수", "칼국수", 620, 380, ["rain","cold","lunch"]],
  [2, "뚝섬 돼지국밥", "국밥", 840, 520, ["cold","lunch","late"]],
  [3, "연무장 화덕피자", "피자", 520, 300, ["sunny","dinner"]],
  [4, "숲길 브런치", "브런치", 980, 700, ["sunny","morning","cafe"]],
  [5, "공장골목 함흥냉면", "냉면", 700, 250, ["hot","lunch"]],
  [6, "우동 연구소", "우동", 430, 520, ["rain","lunch"]],
  [7, "할매 빈대떡", "전·막걸리", 900, 330, ["rain","late","dinner"]],
  [8, "옥상 바베큐", "고기", 300, 250, ["sunny","dinner"]],
  [9, "아침 순두부", "찌개", 760, 600, ["cold","morning","lunch"]],
  [10, "아틀리에 파스타", "파스타", 560, 560, ["sunny","dinner"]],
  [11, "골목 짬뽕반점", "짬뽕", 820, 380, ["rain","cold","lunch"]],
  [12, "새벽 라멘", "라멘", 1100, 400, ["cold","late"]],
  [13, "콩국수 명가", "콩국수", 450, 700, ["hot","lunch"]],
  [14, "바다 횟집", "회", 1200, 650, ["hot","dinner"]],
  [15, "베이글 공방", "베이글", 640, 520, ["morning","cafe"]],
  [16, "곱창 골목집", "곱창", 1000, 200, ["late","dinner","cold"]],
  [17, "포 쌀국수", "쌀국수", 250, 600, ["rain","lunch"]],
  [18, "빙수 다방", "디저트", 1150, 780, ["hot","cafe"]],
];
const GLYPH = { 1: "칼", 2: "국", 3: "피", 4: "브", 5: "냉", 6: "우", 7: "전", 8: "고", 9: "두", 10: "파", 11: "짬", 12: "라", 13: "콩", 14: "회", 15: "베", 16: "곱", 17: "포", 18: "빙" };
const SAMPLE = SAMPLE_RAW.map(([n, name, cat, x, y, tags]) => ({
  id: "s" + n, name, cat, g: GLYPH[n], tags, sample: true,
  lat: DEFAULT_LOC.lat - (y - 450) / 111000,
  lng: DEFAULT_LOC.lng + (x - 700) / 88200,
}));
const s = arr => arr.map(n => "s" + n);
const SIM_USERS = [
  { id: "sim1", name: "면요리탐험가", bio: "칼국수·라멘·쌀국수는 다 가봄", list: s([12, 1, 6, 17, 11, 5, 13, 10]) },
  { id: "sim2", name: "국물러버", bio: "뜨끈한 국물이면 줄 서도 OK", list: s([2, 1, 9, 11, 12, 7, 17]) },
  { id: "sim3", name: "성수직장인", bio: "점심 한 시간의 승부사", list: s([5, 1, 11, 9, 13, 6, 15, 2]) },
  { id: "sim4", name: "야식장인", bio: "밤 10시 이후가 본게임", list: s([16, 7, 12, 2, 14, 8]) },
  { id: "sim5", name: "브런치메이트", bio: "주말 오전엔 브런치", list: s([4, 15, 3, 10, 18, 8]) },
  { id: "sim6", name: "달달구리", bio: "디저트 배는 따로 있어요", list: s([18, 15, 4, 3, 13, 10]) },
];
const SAMPLE_LIST = s([1, 11, 3, 15]);

// 카카오 카테고리 → 상황 태그
const TAG_RULES = [
  [/칼국수|수제비|국수|우동/, ["rain", "cold", "lunch"]],
  [/국밥|해장국|설렁탕|곰탕|감자탕|순대/, ["cold", "late", "lunch"]],
  [/찌개|전골|순두부|부대/, ["cold", "lunch"]],
  [/냉면|막국수|콩국수|소바/, ["hot", "lunch"]],
  [/중식|중국|짬뽕|짜장/, ["rain", "cold", "lunch"]],
  [/라멘|라면/, ["cold", "late"]],
  [/쌀국수|베트남|태국|아시아/, ["rain", "lunch"]],
  [/분식|떡볶이|김밥/, ["rain", "lunch"]],
  [/회|횟집|해물|생선|초밥|일식/, ["hot", "dinner"]],
  [/육류|고기|삼겹|갈비|곱창|막창|닭갈비/, ["dinner", "late"]],
  [/치킨|호프|술집|포차|이자카야|요리주점|전|막걸리/, ["late", "rain", "dinner"]],
  [/양식|피자|파스타|스테이크|이탈리/, ["sunny", "dinner"]],
  [/브런치|베이커리|베이글|샌드위치|토스트/, ["morning", "cafe", "sunny"]],
  [/카페|디저트|빙수|아이스크림|도넛|케이크/, ["cafe", "hot"]],
];
function tagsFor(path) {
  const t = new Set();
  TAG_RULES.forEach(([re, tags]) => { if (re.test(path)) tags.forEach(x => t.add(x)); });
  if (!t.size) ["lunch", "dinner"].forEach(x => t.add(x));
  return [...t];
}
function placeFrom(id, name, catPath, lat, lng, url, addr) {
  const cat = (catPath || "음식점").split(">").map(x => x.trim()).filter(Boolean).pop() || "음식점";
  return { id, name, cat, catPath: catPath || cat, g: cat[0], tags: tagsFor(catPath || cat), lat: +lat, lng: +lng, url, addr };
}

const WEATHER = {
  sunny: { label: "맑음", line: "날씨 좋은 날엔 <em>테라스 자리</em>가 있는 곳 어때요?" },
  rain:  { label: "비",   line: "비 오는 날, <em>뜨끈한 국물과 전</em>이 생각나요" },
  cold:  { label: "쌀쌀", line: "쌀쌀한 날엔 <em>속 데우는 한 그릇</em>" },
  hot:   { label: "더움", line: "더운 날엔 <em>시원한 면과 디저트</em>" },
};
const SLOT_LABEL = { morning: "아침", lunch: "점심", cafe: "오후", dinner: "저녁", late: "심야" };

// ═════════ 상태 ═════════
const KEY = "matjul.v2";
let S = { list: null, sample: [], weather: null, radius: 500, cache: {} }; // 이 브라우저에 저장
try { const saved = JSON.parse(localStorage.getItem(KEY) || "null"); if (saved) S = { ...S, ...saved }; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

const ST = {
  loc: { ...DEFAULT_LOC, real: false },
  places: new Map(),
  others: HAS_SB ? [] : SIM_USERS,
  me: null,               // { id, email, nickname, bio }
  follows: new Set(),
  weatherAuto: null,      // { kind, temp }
  conn: { map: HAS_KAKAO ? "loading" : "demo", weather: "loading", server: HAS_SB ? "loading" : "demo" },
  sb: null,
  kakao: false,
};
if (!HAS_KAKAO) SAMPLE.forEach(p => ST.places.set(p.id, p));
Object.values(S.cache).forEach(p => { if (!ST.places.has(p.id)) ST.places.set(p.id, p); });
if (S.list === null) { S.list = HAS_KAKAO ? [] : SAMPLE_LIST.slice(); S.sample = HAS_KAKAO ? [] : SAMPLE_LIST.slice(); }

let C = null;        // 진행 중인 비교 { id, lo, hi, steps, max }
let lastDone = null; // { id, rank }

// ═════════ 유틸 ═════════
const $ = q => document.querySelector(q);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const P = id => ST.places.get(id);
const myList = () => S.list.filter(id => ST.places.has(id));
function dist(p) {
  const R = 6371000, toR = d => d * Math.PI / 180;
  const dLat = toR(p.lat - ST.loc.lat), dLng = toR(p.lng - ST.loc.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toR(ST.loc.lat)) * Math.cos(toR(p.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}
const fmtDist = m => m < 1000 ? m + "m" : (m / 1000).toFixed(1) + "km";
const walk = m => Math.max(1, Math.round(m / 70)) + "분";
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }
function loadScript(src) {
  return new Promise((ok, fail) => { const el = document.createElement("script"); el.src = src; el.onload = ok; el.onerror = fail; document.head.appendChild(el); });
}
function remember(id) { const p = P(id); if (p) { S.cache[id] = p; } }

// ═════════ 계산 ═════════
function allLists() {
  const lists = ST.others.map(u => u.list);
  lists.push(myList());
  return lists;
}
function globalStats() {
  const w = {}, n = {};
  allLists().forEach(L => {
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      w[L[i]] = (w[L[i]] || 0) + 1; n[L[i]] = (n[L[i]] || 0) + 1; n[L[j]] = (n[L[j]] || 0) + 1;
    }
  });
  const games = id => n[id] || 0;
  const score = id => ((w[id] || 0) + 2) / (games(id) + 4); // 비교가 적으면 50% 쪽으로
  const order = [...ST.places.keys()].sort((a, b) => score(b) - score(a) || dist(P(a)) - dist(P(b)));
  const rank = {}; order.forEach((id, i) => rank[id] = i + 1);
  return { games, score, rank };
}
function timeSlot() {
  const h = new Date().getHours();
  if (h >= 6 && h < 11) return "morning";
  if (h >= 11 && h < 15) return "lunch";
  if (h >= 15 && h < 17) return "cafe";
  if (h >= 17 && h < 22) return "dinner";
  return "late";
}
function guessWeather() {
  const m = new Date().getMonth() + 1;
  if (m >= 6 && m <= 8) return "hot";
  if (m >= 11 || m <= 2) return "cold";
  return "sunny";
}
const weatherNow = () => S.weather || ST.weatherAuto?.kind || guessWeather();
function similarity(a, b) {
  const common = a.filter(id => b.includes(id));
  if (common.length < 2) return { common: common.length, match: null };
  let agree = 0, total = 0;
  for (let i = 0; i < common.length; i++) for (let j = i + 1; j < common.length; j++) {
    total++;
    if ((a.indexOf(common[i]) < a.indexOf(common[j])) === (b.indexOf(common[i]) < b.indexOf(common[j]))) agree++;
  }
  return { common: common.length, match: agree / total };
}

// ═════════ 외부 연동: 위치 · 날씨 · 카카오 · Supabase ═════════
function locate() {
  return new Promise(ok => {
    if (!navigator.geolocation) return ok(false);
    navigator.geolocation.getCurrentPosition(
      pos => { ST.loc = { lat: pos.coords.latitude, lng: pos.coords.longitude, label: "현재 위치", real: true }; ok(true); },
      () => ok(false), { timeout: 8000, maximumAge: 300000 });
  });
}

async function loadWeather() {
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${ST.loc.lat}&longitude=${ST.loc.lng}&current=temperature_2m,precipitation,weather_code&timezone=Asia%2FSeoul`;
    const r = await fetch(u); if (!r.ok) throw new Error(r.status);
    const c = (await r.json()).current;
    const code = c.weather_code, temp = Math.round(c.temperature_2m);
    const wet = c.precipitation > 0 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
    const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
    const kind = snow ? "cold" : wet ? "rain" : temp <= 10 ? "cold" : temp >= 27 ? "hot" : "sunny";
    ST.weatherAuto = { kind, temp, desc: snow ? "눈" : wet ? "비" : null };
    ST.conn.weather = "ok";
  } catch (e) { ST.conn.weather = "error"; }
}

async function loadKakao() {
  try {
    await loadScript(`https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(CFG.kakaoJsKey)}&libraries=services&autoload=false`);
    await new Promise(ok => window.kakao.maps.load(ok));
    ST.kakao = true; ST.conn.map = "ok";
  } catch (e) { ST.conn.map = "error"; return; }
  const found = await Promise.all([kakaoCategory("FD6", 3), kakaoCategory("CE7", 1)]);
  found.flat().forEach(d => addKakaoPlace(d));
}
function addKakaoPlace(d) {
  const p = placeFrom("k" + d.id, d.place_name, d.category_name, d.y, d.x, d.place_url, d.road_address_name || d.address_name);
  ST.places.set(p.id, p);
  return p;
}
function kakaoCategory(code, pages) {
  return new Promise(ok => {
    const ps = new kakao.maps.services.Places(), out = [];
    ps.categorySearch(code, (data, status, pg) => {
      if (status === kakao.maps.services.Status.OK) {
        out.push(...data);
        if (pg.hasNextPage && pg.current < pages) return pg.nextPage();
      }
      ok(out);
    }, { location: new kakao.maps.LatLng(ST.loc.lat, ST.loc.lng), radius: 1000, sort: kakao.maps.services.SortBy.DISTANCE });
  });
}
function kakaoKeyword(q) {
  return new Promise(ok => {
    new kakao.maps.services.Places().keywordSearch(q, (data, status) => ok(status === kakao.maps.services.Status.OK ? data : []),
      { location: new kakao.maps.LatLng(ST.loc.lat, ST.loc.lng), radius: 20000, category_group_code: "FD6" });
  });
}

async function initServer() {
  try {
    await loadScript(SUPABASE_JS);
    ST.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
  } catch (e) { ST.conn.server = "error"; ST.others = SIM_USERS; render(); return; }
  let lastUser;
  ST.sb.auth.onAuthStateChange((_ev, session) => {
    const uid = session?.user?.id || null;
    if (uid === lastUser && ST.conn.server !== "loading") return;
    lastUser = uid;
    setTimeout(() => onSession(session), 0); // 콜백 안에서 바로 쿼리하면 잠금에 걸릴 수 있어 한 박자 뒤에
  });
}
async function onSession(session) {
  const sb = ST.sb;
  try {
    if (session?.user) {
      const u = session.user;
      let { data: prof } = await sb.from("profiles").select("id,nickname,bio").eq("id", u.id).maybeSingle();
      if (!prof) {
        prof = { id: u.id, nickname: (u.email || "user").split("@")[0].slice(0, 20), bio: "" };
        const { error } = await sb.from("profiles").insert(prof); if (error) throw error;
      }
      ST.me = { id: u.id, email: u.email, nickname: prof.nickname, bio: prof.bio || "" };
    } else { ST.me = null; ST.follows = new Set(); }
    await loadServer();
    ST.conn.server = "ok";
  } catch (e) { console.error(e); ST.conn.server = "error"; toast("서버에 연결하지 못했어요. 설정을 확인해 주세요."); }
  render();
}
async function loadServer() {
  const sb = ST.sb;
  const [pr, rk, pl] = await Promise.all([
    sb.from("profiles").select("id,nickname,bio"),
    sb.from("rankings").select("user_id,place_id,position").order("position"),
    sb.from("places").select("id,name,category,lat,lng,url,address"),
  ]);
  for (const r of [pr, rk, pl]) if (r.error) throw r.error;
  pl.data.forEach(row => { if (!ST.places.has(row.id) || ST.places.get(row.id).sample) ST.places.set(row.id, placeFrom(row.id, row.name, row.category, row.lat, row.lng, row.url, row.address)); });
  if (!HAS_KAKAO) SAMPLE.forEach(p => ST.places.set(p.id, p)); // 지도 키 없이 서버만 쓸 때도 예시 식당 사용
  const lists = {};
  rk.data.forEach(r => (lists[r.user_id] = lists[r.user_id] || []).push(r.place_id));
  ST.others = pr.data.filter(p => !ST.me || p.id !== ST.me.id)
    .map(p => ({ id: p.id, name: p.nickname, bio: p.bio || "", list: lists[p.id] || [] }));
  if (ST.me) {
    const serverList = lists[ST.me.id] || [];
    const localOwn = S.list.filter(id => !S.sample.includes(id) && ST.places.has(id));
    if (!serverList.length && localOwn.length) { S.list = localOwn; S.sample = []; await syncList(); toast("이 브라우저의 순위를 계정에 옮겼어요."); }
    else { S.list = serverList; S.sample = []; }
    save();
    const f = await sb.from("follows").select("followee").eq("follower", ST.me.id);
    ST.follows = new Set((f.data || []).map(r => r.followee));
  }
}
async function syncList() {
  if (!ST.sb || !ST.me) return;
  const sb = ST.sb, ids = myList();
  try {
    const rows = ids.map(P).map(p => ({ id: p.id, name: p.name, category: p.catPath || p.cat, lat: p.lat, lng: p.lng, url: p.url || null, address: p.addr || null }));
    if (rows.length) { const r = await sb.from("places").upsert(rows); if (r.error) throw r.error; }
    if (ids.length) {
      const r1 = await sb.from("rankings").upsert(ids.map((id, i) => ({ user_id: ST.me.id, place_id: id, position: i + 1 })));
      if (r1.error) throw r1.error;
      const r2 = await sb.from("rankings").delete().eq("user_id", ST.me.id).not("place_id", "in", `(${ids.map(i => `"${i}"`).join(",")})`);
      if (r2.error) throw r2.error;
    } else {
      const r = await sb.from("rankings").delete().eq("user_id", ST.me.id); if (r.error) throw r.error;
    }
  } catch (e) { console.error(e); toast("순위를 서버에 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
function listChanged() { save(); syncList(); }

// ═════════ 화면 조각 ═════════
function rankBadge(n) { return `<span class="rank ${n === 1 ? "r1" : ""}">${n}</span>`; }
function row(p, left, right, extra = "") {
  return `<button class="row" data-open="${esc(p.id)}">${left}
    <span class="row-main"><h3>${esc(p.name)}${extra}</h3><span class="row-meta">${esc(p.cat)} · ${fmtDist(dist(p))}</span></span>
    <span class="row-side">${right}</span></button>`;
}
function glyph(p) { return `<span class="rank">${esc(p.g)}</span>`; }

function svgMap(top) {
  const toXY = p => [700 + (p.lng - ST.loc.lng) * 88200, 450 - (p.lat - ST.loc.lat) * 111000];
  const roads = ["M0 450 H1400", "M700 0 V900", "M0 160 L1400 260", "M260 0 L380 900", "M1040 0 L960 900", "M0 700 L1400 620"];
  const pins = [...ST.places.values()].map(p => {
    const [x, y] = toXY(p); if (x < 0 || x > 1400 || y < 0 || y > 900) return "";
    const i = top.indexOf(p.id), isTop = i >= 0;
    return `<g data-open="${esc(p.id)}" style="cursor:pointer">
      <circle cx="${x}" cy="${y}" r="${isTop ? 30 : 16}" fill="${isTop ? "var(--accent)" : "var(--surface)"}" stroke="${isTop ? "var(--surface)" : "var(--muted)"}" stroke-width="4"/>
      ${isTop ? `<text x="${x}" y="${y + 10}" text-anchor="middle" font-size="28" fill="var(--accent-ink)">${i + 1}</text>` : ""}
      <title>${esc(p.name)}</title></g>`;
  }).join("");
  return `<div class="map"><svg viewBox="0 0 1400 900" role="img" aria-label="내 주변 식당 지도 (예시)">
    <rect width="1400" height="900" fill="var(--map-ground)"/>
    <path d="M0 830 C300 800 600 860 900 820 S1300 790 1400 810 V900 H0Z" fill="var(--map-water)"/>
    ${roads.map(d => `<path d="${d}" stroke="var(--map-road)" stroke-width="18" fill="none"/>`).join("")}
    <circle cx="700" cy="450" r="${S.radius}" fill="var(--accent)" fill-opacity=".08" stroke="var(--accent)" stroke-width="3" stroke-dasharray="12 10"/>
    ${pins}
    <circle cx="700" cy="450" r="14" fill="var(--gold)" stroke="var(--surface)" stroke-width="5"/>
    <text x="700" y="424" text-anchor="middle" font-size="26" fill="var(--ink)">나</text>
    <text x="1380" y="880" text-anchor="end" font-size="22" fill="var(--muted)">예시 지도 · 카카오 키를 넣으면 실제 지도</text>
  </svg></div>`;
}
function drawKakaoMap(top) {
  const el = $("#kmap"); if (!el || !ST.kakao) return;
  const css = getComputedStyle(document.documentElement), accent = css.getPropertyValue("--accent").trim();
  const center = new kakao.maps.LatLng(ST.loc.lat, ST.loc.lng);
  const map = new kakao.maps.Map(el, { center, level: S.radius <= 300 ? 3 : S.radius <= 500 ? 4 : 5 });
  new kakao.maps.Circle({ map, center, radius: S.radius, strokeWeight: 2, strokeColor: accent, strokeOpacity: .9, strokeStyle: "dash", fillColor: accent, fillOpacity: .08 });
  const pin = (p, cls, label, z) => {
    const b = document.createElement("button");
    b.className = "pin " + cls; b.textContent = label; b.title = p.name || "";
    if (p.id) b.onclick = () => openPlace(p.id);
    new kakao.maps.CustomOverlay({ map, position: new kakao.maps.LatLng(p.lat, p.lng), content: b, zIndex: z });
  };
  [...ST.places.values()].filter(p => dist(p) <= S.radius * 1.5 && !top.includes(p.id)).forEach(p => pin(p, "", "", 1));
  top.forEach((id, i) => pin(P(id), "top", String(i + 1), 3));
  pin({ lat: ST.loc.lat, lng: ST.loc.lng, name: "나" }, "me", "", 2);
}

// ── 홈
function viewHome() {
  const G = globalStats();
  const near = [...ST.places.values()].filter(p => dist(p) <= S.radius)
    .sort((a, b) => G.score(b.id) - G.score(a.id) || dist(a) - dist(b));
  const top3 = near.slice(0, 3);
  const slot = timeSlot(), wk = weatherNow(), W = WEATHER[wk], A = ST.weatherAuto;
  const situ = [...ST.places.values()].filter(p => p.tags.includes(wk) && dist(p) <= 1500)
    .sort((a, b) => (b.tags.includes(slot) - a.tags.includes(slot)) || (G.score(b.id) - G.score(a.id)) || dist(a) - dist(b))
    .slice(0, 3);
  const weatherTitle = A && !S.weather ? `${A.temp}°C ${A.desc || W.label}` : W.label;
  const winText = p => G.games(p.id) ? `<b class="num">${Math.round(G.score(p.id) * 100)}%</b>비교 승률` : `<b>${walk(dist(p))}</b>아직 비교 전`;

  return { html: `
  <section>
    <div><div class="eyebrow">근처 3대장</div><h2>반경 ${fmtDist(S.radius)} 안에서 비교로 뽑힌 곳</h2></div>
    <div class="chips" role="group" aria-label="반경">
      ${[300, 500, 1000].map(m => `<button class="chip" data-radius="${m}" aria-pressed="${S.radius === m}">${fmtDist(m)}</button>`).join("")}
    </div>
    ${ST.kakao ? `<div class="map"><div class="kmap" id="kmap"></div></div>` : svgMap(top3.map(p => p.id))}
    <div class="list">
      ${top3.length ? top3.map((p, i) => row(p, rankBadge(i + 1), winText(p))).join("")
        : `<p class="row sub">${ST.conn.map === "loading" ? "주변 식당을 불러오는 중이에요…" : "이 반경엔 식당이 없어요. 범위를 넓혀 보세요."}</p>`}
    </div>
  </section>

  <section>
    <div><div class="eyebrow">상황 맞춤</div><h2>지금은 ${SLOT_LABEL[slot]}, 날씨는 ${weatherTitle}</h2></div>
    <div class="situ">
      <div class="situ-line">${W.line}</div>
      <div class="chips" role="group" aria-label="날씨">
        ${A ? `<button class="chip" data-weather="auto" aria-pressed="${!S.weather}">자동</button>` : ""}
        ${Object.entries(WEATHER).map(([k, v]) => `<button class="chip" data-weather="${k}" aria-pressed="${S.weather === k || (!S.weather && !A && wk === k)}">${v.label}</button>`).join("")}
      </div>
      <p class="note">${A ? "실시간 날씨를 반영했어요. 다른 날씨로 바꿔 볼 수도 있어요." : "실시간 날씨를 못 불러와서 직접 고를 수 있어요."} 시간대는 기기 시계를 따라요.</p>
    </div>
    <div class="list">
      ${situ.length ? situ.map(p => row(p, glyph(p), `<b>${walk(dist(p))}</b>${p.tags.includes(slot) ? SLOT_LABEL[slot] + " 추천" : "걸어서"}`)).join("")
        : `<p class="row sub">이 날씨에 맞는 주변 식당을 찾지 못했어요.</p>`}
    </div>
  </section>`, after: () => drawKakaoMap(top3.map(p => p.id)) };
}

// ── 비교하기
function viewCompare() {
  if (C) {
    const list = myList();
    const target = P(C.id), mid = Math.floor((C.lo + C.hi) / 2), other = P(list[mid]);
    const card = (p, isNew) => `<button class="vs-card ${isNew ? "target" : ""}" data-pick="${isNew ? "new" : "old"}">
        <span class="dish">${esc(p.g)}</span><h3>${esc(p.name)}</h3><span class="sub">${esc(p.cat)} · ${isNew ? "새로 추가" : "내 " + (list.indexOf(p.id) + 1) + "위"}</span></button>`;
    return `<section>
      <div class="progress" aria-label="비교 ${C.steps + 1}번째, 최대 ${C.max}번">
        ${Array.from({ length: C.max }, (_, i) => `<i class="${i <= C.steps ? "on" : ""}"></i>`).join("")}</div>
      <div class="vs-q">어느 쪽이 더 좋았나요?</div>
      <div class="vs">${card(target, true)}${card(other, false)}<span class="vs-badge">VS</span></div>
      <div class="actions">
        <button class="btn ghost" data-pick="same">비슷해요</button>
        <button class="btn link" data-cancel>그만두기</button>
      </div>
      <p class="sub" style="text-align:center">별점 대신 내 리스트 속 다른 곳과 맞붙여서 자리를 찾아요.</p>
    </section>`;
  }
  const done = lastDone && P(lastDone.id) ? `<div class="done-card">
      <span class="sub">${esc(P(lastDone.id).name)}</span>
      <span class="done-rank">${lastDone.rank}위</span>
      <p>내 순위 ${myList().length}곳 중 ${lastDone.rank}번째 자리에 들어갔어요.</p>
      <div class="actions"><a class="btn small" href="#mine">내 순위 보기</a></div>
    </div>` : "";
  const maxSteps = Math.ceil(Math.log2(myList().length + 1));
  return { html: `<section>
    ${done}
    <div><div class="eyebrow">비교 랭킹</div><h2>다녀온 곳을 내 순위에 넣어 보세요</h2></div>
    <p class="sub">별점을 매기는 대신 이미 넣은 곳과 둘씩 비교해요. 지금 리스트라면 최대 <b class="num">${maxSteps}</b>번만 고르면 자리가 정해져요.</p>
    <input class="search" id="search" type="search" placeholder="${ST.kakao ? "식당 이름으로 찾기 (카카오 검색)" : "식당 이름이나 메뉴로 찾기"}" autocomplete="off">
    <div class="list" id="pick-list"></div>
  </section>`, after: () => { $("#pick-list").innerHTML = pickListHTML(""); } };
}
function pickListHTML(q, extra = []) {
  q = (q || "").trim();
  const seen = new Set();
  const items = [...extra, ...[...ST.places.values()]
      .filter(p => !q || p.name.includes(q) || p.cat.includes(q))
      .sort((a, b) => dist(a) - dist(b))]
    .filter(p => !S.list.includes(p.id) && !seen.has(p.id) && seen.add(p.id))
    .slice(0, 40);
  if (!items.length) return `<p class="row sub">${q ? "찾는 곳이 없어요. 다른 이름으로 검색해 보세요." : ST.conn.map === "loading" ? "주변 식당을 불러오는 중이에요…" : "주변 식당을 모두 순위에 넣었어요!"}</p>`;
  return items.map(p => `<button class="row" data-start="${esc(p.id)}">${glyph(p)}
    <span class="row-main"><h3>${esc(p.name)}</h3><span class="row-meta">${esc(p.cat)} · ${fmtDist(dist(p))}</span></span>
    <span class="row-side"><b>+ 추가</b></span></button>`).join("");
}
let searchT;
function onSearch(q) {
  $("#pick-list").innerHTML = pickListHTML(q);
  clearTimeout(searchT);
  if (!ST.kakao || q.trim().length < 2) return;
  searchT = setTimeout(async () => {
    const found = (await kakaoKeyword(q.trim())).map(addKakaoPlace);
    const box = $("#search"); if (box && box.value === q) $("#pick-list").innerHTML = pickListHTML(q, found);
  }, 350);
}
function startCompare(id) {
  lastDone = null; remember(id);
  S.list = myList();
  if (!S.list.length) { S.list = [id]; listChanged(); lastDone = { id, rank: 1 }; return; }
  C = { id, lo: 0, hi: S.list.length, steps: 0, max: Math.ceil(Math.log2(S.list.length + 1)) };
}
function pick(choice) {
  const mid = Math.floor((C.lo + C.hi) / 2);
  if (choice === "old") C.lo = mid + 1; else C.hi = mid;
  C.steps++;
  if (C.lo >= C.hi) {
    S.list.splice(C.lo, 0, C.id); listChanged();
    lastDone = { id: C.id, rank: C.lo + 1 }; C = null;
  }
}

// ── 내 순위
function viewMine() {
  const G = globalStats(), list = myList();
  const hasSample = list.some(id => S.sample.includes(id));
  const where = ST.me ? `<span class="ok">계정에 저장 중</span> · 다른 기기에서도 보여요`
    : HAS_SB ? `이 브라우저에만 저장돼요. <button class="btn link" data-profile>로그인</button>하면 계정에 저장돼요.`
    : "이 브라우저에만 저장돼요.";
  return `<section>
    <div><div class="eyebrow">내 순위</div><h2>${ST.me ? esc(ST.me.nickname) + "님이" : "내가"} 줄 세운 맛집 ${list.length}곳</h2></div>
    <p class="note">${where}</p>
    ${hasSample ? `<div class="banner"><span>‘예시’ 표시는 처음 보여드리는 샘플이에요.</span><button class="btn small" data-clear-sample>예시 비우기</button></div>` : ""}
    <div class="list">
      ${list.length ? list.map((id, i) => row(P(id), rankBadge(i + 1),
        G.games(id) ? `<b class="num">${G.rank[id]}위</b>종합` : `<b>–</b>종합`,
        S.sample.includes(id) ? `<span class="tag">예시</span>` : "")).join("")
        : `<p class="row sub">아직 비어 있어요. 비교하기에서 첫 맛집을 넣어 보세요.</p>`}
    </div>
    <a class="btn" href="#compare" style="text-align:center;text-decoration:none">+ 다녀온 곳 추가</a>
    <p class="note">오른쪽 숫자는 모든 사용자의 비교를 합친 종합 순위예요. 순서를 바꾸려면 식당을 눌러 빼고 다시 비교하세요.</p>
  </section>`;
}

// ── 취향
function viewTaste() {
  const mine = myList();
  const people = ST.others.filter(u => u.list.length).map(u => ({ ...u, ...similarity(mine, u.list) }))
    .sort((a, b) => (b.match ?? -1) - (a.match ?? -1) || b.common - a.common);
  const recScore = {}, recWhy = {}, best = {};
  people.filter(p => p.match !== null && p.match >= 0.5).forEach(p => {
    p.list.forEach((id, i) => {
      if (S.list.includes(id) || !ST.places.has(id)) return;
      const sc = p.match * (1 - i / p.list.length);
      if (sc > (best[id] || 0)) { best[id] = sc; recWhy[id] = `${esc(p.name)}님의 ${i + 1}위`; }
      recScore[id] = (recScore[id] || 0) + sc;
    });
  });
  const recs = Object.keys(recScore).sort((a, b) => recScore[b] - recScore[a]).slice(0, 4);
  const demo = !HAS_SB || ST.conn.server === "error";

  return `<section>
    <div><div class="eyebrow">닮은 취향</div><h2>내 순위와 순서가 비슷한 사람들</h2></div>
    <p class="sub">둘 다 가본 곳끼리 누가 더 위에 있는지 비교해, 순서가 같은 비율을 일치도로 보여줘요.</p>
    <div class="people">
      ${people.length ? people.map(p => `<button class="person" data-user="${esc(p.id)}" style="text-align:left">
        <span class="avatar">${esc(p.name[0] || "?")}</span>
        <span style="min-width:0"><h3>${esc(p.name)}${ST.follows.has(p.id) ? `<span class="pill">팔로잉</span>` : ""}</h3><span class="row-meta">${esc(p.bio) || `순위 ${p.list.length}곳`}</span></span>
        <span class="match">${p.match === null ? `<b>–</b><span>공통 ${p.common}곳</span>` : `<b class="num">${Math.round(p.match * 100)}%</b><span>공통 ${p.common}곳</span>`}</span>
        <span class="meter"><i style="width:${p.match === null ? 0 : Math.round(p.match * 100)}%"></i></span>
      </button>`).join("") : `<p class="sub">아직 순위를 올린 다른 사용자가 없어요. 친구에게 주소를 공유해 보세요.</p>`}
    </div>
  </section>
  <section>
    <div><div class="eyebrow">발견</div><h2>취향 맞는 사람들이 높게 둔 곳</h2></div>
    <div class="list">
      ${recs.length ? recs.map(id => row(P(id), glyph(P(id)), `<b>${recWhy[id]}</b>추천`)).join("")
        : `<p class="row sub">공통으로 가본 곳이 2곳 이상이고 순서가 비슷한 사람이 생기면 추천이 나타나요.</p>`}
    </div>
    ${demo ? `<p class="note">예시 사용자 6명의 가상 데이터예요.</p>` : ""}
  </section>`;
}

// ═════════ 시트 ═════════
function sheet(html, label) {
  $("#scrim").innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
  $("#scrim").hidden = false;
}
function closeSheet() { $("#scrim").hidden = true; $("#scrim").innerHTML = ""; }

function openPlace(id) {
  const p = P(id), G = globalStats(), mine = myList().indexOf(id);
  const fans = ST.others.filter(u => u.list[0] === id).map(u => esc(u.name));
  sheet(`<div class="sheet-head"><span class="dish">${esc(p.g)}</span>
      <div style="min-width:0"><h2>${esc(p.name)}</h2><p class="sub">${esc(p.cat)} · ${fmtDist(dist(p))} · 걸어서 ${walk(dist(p))}</p>
      ${p.addr ? `<p class="sub">${esc(p.addr)}</p>` : ""}</div></div>
    <div class="stats">
      <div class="stat"><span>종합 순위</span><b class="num">${G.games(id) ? G.rank[id] + "위" : "–"}</b></div>
      <div class="stat"><span>비교 승률</span><b class="num">${G.games(id) ? Math.round(G.score(id) * 100) + "%" : "–"}</b></div>
      <div class="stat"><span>비교 횟수</span><b class="num">${G.games(id)}회</b></div>
    </div>
    ${fans.length ? `<p class="sub">${fans.join(", ")}님의 1위</p>` : ""}
    ${p.url ? `<a class="btn link" href="${esc(p.url)}" target="_blank" rel="noopener">카카오맵에서 보기 ↗</a>` : ""}
    <div class="actions" style="justify-content:stretch">
      ${mine >= 0
        ? `<button class="btn ghost" style="flex:1" data-remove="${esc(id)}">내 순위에서 빼기 (지금 ${mine + 1}위)</button>`
        : `<button class="btn" style="flex:1" data-start="${esc(id)}">비교해서 내 순위에 넣기</button>`}
      <button class="btn ghost" data-close>닫기</button>
    </div>`, p.name);
}

function openUser(uid) {
  const u = ST.others.find(x => x.id === uid); if (!u) return;
  const sim = similarity(myList(), u.list), following = ST.follows.has(uid);
  const canFollow = ST.sb && ST.me && !uid.startsWith("sim");
  sheet(`<div class="sheet-head"><span class="avatar" style="width:64px;height:64px;font-size:26px">${esc(u.name[0] || "?")}</span>
      <div style="min-width:0"><h2>${esc(u.name)}</h2><p class="sub">${esc(u.bio)}</p>
      <p class="sub">취향 일치 ${sim.match === null ? "–" : Math.round(sim.match * 100) + "%"} · 공통 ${sim.common}곳</p></div></div>
    <div class="list">${u.list.filter(id => ST.places.has(id)).slice(0, 10).map((id, i) => row(P(id), rankBadge(i + 1),
      myList().includes(id) ? `<b>내 ${myList().indexOf(id) + 1}위</b>` : `<b>안 가봄</b>`)).join("")}</div>
    <div class="actions" style="justify-content:stretch">
      ${canFollow ? `<button class="btn ${following ? "ghost" : ""}" style="flex:1" data-follow="${esc(uid)}">${following ? "팔로잉 취소" : "팔로우"}</button>`
        : ST.sb && !ST.me ? `<button class="btn" style="flex:1" data-profile>로그인하고 팔로우</button>` : ""}
      <button class="btn ghost" data-close>닫기</button>
    </div>`, u.name);
}

function openProfile() {
  const st = k => ({ ok: `<span class="ok">연결됨</span>`, demo: `<span class="off">예시 데이터</span>`, loading: `<span class="off">불러오는 중</span>`, error: `<span class="off">연결 실패</span>` }[ST.conn[k]]);
  const status = `<div class="status">
      <div><span>지도 · 식당 (카카오)</span>${st("map")}</div>
      <div><span>날씨 (Open-Meteo)</span>${st("weather")}</div>
      <div><span>계정 · 서버 (Supabase)</span>${st("server")}</div>
      <div><span>위치</span>${ST.loc.real ? `<span class="ok">현재 위치</span>` : `<span class="off">성수동 기준</span>`}</div>
    </div>`;
  let body;
  if (!ST.sb) {
    body = `<h2>내 계정</h2><p class="sub">아직 서버가 연결되지 않았어요. config.js에 Supabase 주소와 anon 키를 넣으면 로그인, 순위 공유, 팔로우가 켜져요.</p>`;
  } else if (!ST.me) {
    body = `<h2>로그인</h2><p class="sub">이메일로 로그인 링크를 보내드려요. 비밀번호는 필요 없어요.</p>
      <form id="login-form" style="display:grid;gap:10px">
        <label class="field">이메일<input id="login-email" type="email" required autocomplete="email" placeholder="you@example.com"></label>
        <button class="btn" type="submit">로그인 링크 받기</button>
      </form>`;
  } else {
    body = `<h2>내 계정</h2><p class="sub">${esc(ST.me.email)}</p>
      <form id="profile-form" style="display:grid;gap:10px">
        <label class="field">닉네임<input id="pf-nick" maxlength="20" required value="${esc(ST.me.nickname)}"></label>
        <label class="field">한 줄 소개<input id="pf-bio" maxlength="60" value="${esc(ST.me.bio)}" placeholder="예: 국물 요리라면 어디든"></label>
        <button class="btn" type="submit">저장</button>
      </form>
      <button class="btn ghost" data-logout>로그아웃</button>`;
  }
  sheet(`${body}${status}<button class="btn ghost" data-close>닫기</button>`, "내 계정");
}

// ═════════ 라우팅 · 이벤트 ═════════
const VIEWS = { home: viewHome, compare: viewCompare, mine: viewMine, taste: viewTaste };
const current = () => { const h = location.hash.slice(1); return VIEWS[h] ? h : "home"; };
function render() {
  const v = current(), out = VIEWS[v]();
  const view = typeof out === "string" ? { html: out } : out;
  $("#view").innerHTML = view.html;
  view.after && view.after();
  document.querySelectorAll(".tabs a").forEach(a => a.dataset.tab === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  $("#loc").textContent = ST.loc.real ? "현재 위치" : HAS_KAKAO ? "성수동 · 위치 꺼짐" : "성수동 · 예시";
  const mb = $("#me-btn");
  mb.textContent = ST.me ? (ST.me.nickname[0] || "나") : "?";
  mb.classList.toggle("on", !!ST.me);
}
function go(view) { if (current() === view) render(); else location.hash = view; window.scrollTo(0, 0); }

document.addEventListener("click", async e => {
  const t = e.target.closest("[data-open],[data-radius],[data-weather],[data-start],[data-pick],[data-cancel],[data-remove],[data-close],[data-clear-sample],[data-user],[data-follow],[data-profile],[data-logout]");
  if (!t) { if (e.target.id === "scrim") closeSheet(); return; }
  const d = t.dataset;
  if (d.radius) { S.radius = +d.radius; save(); render(); }
  else if (d.weather) { S.weather = d.weather === "auto" ? null : d.weather; save(); render(); }
  else if (d.open) openPlace(d.open);
  else if (d.user) openUser(d.user);
  else if (d.start) { closeSheet(); startCompare(d.start); go("compare"); }
  else if (d.pick) { pick(d.pick); render(); }
  else if ("cancel" in d) { C = null; render(); }
  else if (d.remove) { S.list = myList().filter(id => id !== d.remove); listChanged(); closeSheet(); lastDone = null; render(); }
  else if ("close" in d) closeSheet();
  else if ("clearSample" in d) { S.list = myList().filter(id => !S.sample.includes(id)); S.sample = []; listChanged(); render(); }
  else if ("profile" in d) openProfile();
  else if ("logout" in d) { await ST.sb.auth.signOut(); closeSheet(); toast("로그아웃했어요."); }
  else if (d.follow) {
    const uid = d.follow, on = ST.follows.has(uid);
    const r = on ? await ST.sb.from("follows").delete().eq("follower", ST.me.id).eq("followee", uid)
                 : await ST.sb.from("follows").insert({ follower: ST.me.id, followee: uid });
    if (r.error) { toast("팔로우를 바꾸지 못했어요."); return; }
    on ? ST.follows.delete(uid) : ST.follows.add(uid);
    openUser(uid); render();
  }
});
document.addEventListener("submit", async e => {
  e.preventDefault();
  if (e.target.id === "login-form") {
    const email = $("#login-email").value.trim();
    const { error } = await ST.sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    toast(error ? "메일을 보내지 못했어요: " + error.message : "메일함에서 로그인 링크를 눌러 주세요.");
    if (!error) closeSheet();
  } else if (e.target.id === "profile-form") {
    const nickname = $("#pf-nick").value.trim(), bio = $("#pf-bio").value.trim();
    const { error } = await ST.sb.from("profiles").update({ nickname, bio }).eq("id", ST.me.id);
    if (error) { toast(error.code === "23505" ? "이미 쓰는 닉네임이에요." : "저장하지 못했어요."); return; }
    Object.assign(ST.me, { nickname, bio }); closeSheet(); toast("저장했어요."); render();
  }
});
document.addEventListener("input", e => { if (e.target.id === "search") onSearch(e.target.value); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
window.addEventListener("hashchange", () => { closeSheet(); render(); });

// ═════════ 시작 ═════════
render();
(async () => {
  if (HAS_SB) initServer();
  if (HAS_KAKAO) { await locate(); render(); }
  await Promise.all([loadWeather(), HAS_KAKAO ? loadKakao() : null]);
  render();
})();
})();
