/* Peacetar Pink Studio v10.0.0
 * 100% Static & Free on GitHub Pages — Zero server/hosting cost.
 */
(function () {
  'use strict';
  const VERSION = '10.0.0';
  const KEYS = {
    events: 'pp_events_v1',
    reports: 'pp_reports_v1',
    news: 'pp_news_v1',
    tracks: 'pp_tracks_v1',
    player: 'pp_player_v1'
  };
  const GAMES = { climb: 'ปีนฟ้าไปหาต้าร์', fighter: 'ต่อสู้กับต้าร์จัง' };
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const safeHref = value => {
    try {
      const u = new URL(String(value || ''), location.href);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch (_) { return ''; }
  };
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (_) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; } };
  const state = { currentPanel: 'overview', lastHealth: null };

  function logEvent(type, detail = {}) {
    const rows = read(KEYS.events, []);
    rows.push({ type, detail, at: new Date().toISOString(), version: VERSION });
    write(KEYS.events, rows.slice(-500));
  }
  function localReport(report) {
    const rows = read(KEYS.reports, []);
    rows.unshift(report);
    write(KEYS.reports, rows.slice(0, 300));
  }
  function getReports() { return read(KEYS.reports, []); }
  function getNews() { return read(KEYS.news, []); }
  function getTracks() {
    return read(KEYS.tracks, [
      { title: 'ผีเสื้อตัวอ้วน', artist: 'Peacetar Pink', url: '', date: '', status: 'released' },
      { title: 'ยาย', artist: 'Peacetar Pink', url: '', date: '', status: 'released' },
      { title: 'วิง', artist: 'Peacetar Pink', url: '', date: '', status: 'released' },
      { title: 'ต่อให้พยายามสักแค่ไหน', artist: 'Peacetar Pink', url: '', date: '', status: 'released' }
    ]);
  }
  function getCoinCount() { try { const n = Number(localStorage.getItem('ptcoins') || 0); return Number.isFinite(n) ? n : 0; } catch (_) { return 0; } }
  function getPlayer() { let pn = 'ผู้เล่น'; try { pn = localStorage.getItem('ptpname') || 'ผู้เล่น'; } catch (_) {} return read(KEYS.player, { name: pn, avatar: '🌸' }); }

  function recordGameOpen(key) {
    logEvent('game_open', { game: key });
    const player = getPlayer();
    player.games = player.games || {};
    player.games[key] = (player.games[key] || 0) + 1;
    player.lastGame = key;
    player.lastSeen = new Date().toISOString();
    write(KEYS.player, player);
  }

  function healthCheck() {
    const checks = [];
    const add = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });
    add('หน้าแอปหลัก', !!document.querySelector('.wrap'), 'ตรวจ DOM ของหน้าแอป');
    add('1. ปีนฟ้าไปหาต้าร์', !!(window.GAME_META && window.GAME_META.climb), 'พร้อมโหลดจาก ./games/climb.html');
    add('2. ต่อสู้กับต้าร์จัง', !!(window.GAME_META && window.GAME_META.fighter), 'พร้อมโหลดจาก ./games/fighter.html');
    add('Local Storage', (() => { try { localStorage.setItem('__pp_test', '1'); localStorage.removeItem('__pp_test'); return true; } catch (_) { return false; } })(), 'ทดสอบอ่านและเขียนข้อมูลในอุปกรณ์นี้');
    add('Service Worker', 'serviceWorker' in navigator, 'รองรับการติดตั้งและแคช PWA ฟรีในเบราว์เซอร์นี้');
    add('พื้นที่จัดเก็บ', !!navigator.storage, 'ตรวจความพร้อมของ Storage API');
    const result = { at: new Date().toISOString(), checks, passed: checks.filter(x => x.ok).length, total: checks.length };
    state.lastHealth = result;
    logEvent('health_check', { passed: result.passed, total: result.total });
    return result;
  }

  function renderHealth() {
    const h = healthCheck();
    return `<div class="pp-health-summary"><b>${h.passed}/${h.total}</b><span>รายการตรวจผ่านบนอุปกรณ์นี้</span></div><div class="pp-checks">${h.checks.map(c => `<div class="pp-check"><span class="pp-dot ${c.ok ? 'ok' : 'bad'}"></span><div><b>${esc(c.name)}</b><small>${esc(c.detail)}</small></div><strong>${c.ok ? 'พร้อม' : 'ต้องตรวจสอบ'}</strong></div>`).join('')}</div><p class="pp-muted">ผลนี้เป็นการตรวจเบื้องต้นของหน้าเว็บ ทำงานแบบฟรี 100% บน GitHub Pages ไม่ต้องเช่าเซิร์ฟเวอร์</p>`;
  }

  function downloadFile(name, content, type = 'application/json') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function dashboardStats() {
    const events = read(KEYS.events, []);
    const reports = getReports();
    const player = getPlayer();
    const launches = events.filter(x => x.type === 'game_open');
    return { launches: launches.length, reports: reports.length, coins: getCoinCount(), games: Object.keys(player.games || {}).length, news: getNews().length };
  }

  function openModal(id) { const el = document.getElementById(id); if (el) el.classList.add('open'); }
  function closeModal(id) { const el = document.getElementById(id); if (el) el.classList.remove('open'); }

  function injectUI() {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = './pt_studio.css';
    document.head.appendChild(style);
    const ui = document.createElement('div');
    ui.innerHTML = `
      <button class="pp-float-studio" id="ppStudioOpen" type="button">✦ Artist Studio</button>
      <div class="pp-overlay" id="ppReportModal" role="dialog" aria-modal="true" aria-labelledby="ppReportTitle"><div class="pp-dialog"><button class="pp-x" data-close="ppReportModal">×</button><div class="pp-kicker">PEACETAR PINK SUPPORT</div><h2 id="ppReportTitle">บันทึกปัญหาการใช้งาน</h2><p class="pp-muted">บันทึกปัญหาไว้ในเครื่องนี้และส่งออกเป็นไฟล์ได้ฟรี (ไม่ต้องใช้เซิร์ฟเวอร์)</p><form id="ppReportForm"><label>พบปัญหาในส่วนไหน<select name="game"><option value="app">หน้าแอปหลัก</option><option value="climb">1. ปีนฟ้าไปหาต้าร์</option><option value="fighter">2. ต่อสู้กับต้าร์จัง</option><option value="music">เพลง / ข่าวสาร</option></select></label><label>ประเภทปัญหา<select name="category"><option>เกมค้างหรือเปิดไม่ได้</option><option>ภาพหรือเสียงผิดปกติ</option><option>เหรียญหรือเซฟมีปัญหา</option><option>ปุ่มกดไม่ได้</option><option>ออนไลน์ไม่ได้</option><option>ข้อเสนอแนะ</option><option>อื่น ๆ</option></select></label><label>อธิบายสิ่งที่เกิดขึ้น<textarea name="message" required minlength="8" maxlength="1500" placeholder="เกิดอะไรขึ้น และก่อนเกิดปัญหากำลังทำอะไรอยู่..."></textarea></label><label class="pp-checkline"><input name="consent" type="checkbox"> แนบข้อมูลขนาดจอและเวอร์ชันแอปเพื่อช่วยตรวจสอบ</label><button class="pp-primary" type="submit">บันทึกรายงาน</button><div class="pp-form-status" id="ppReportStatus" aria-live="polite"></div></form></div></div>
      <div class="pp-overlay" id="ppStudioModal" role="dialog" aria-modal="true" aria-labelledby="ppStudioTitle"><div class="pp-studio"><div class="pp-studio-head"><div><div class="pp-kicker">CREATOR CONTROL CENTER</div><h2 id="ppStudioTitle">Peacetar Pink Studio</h2><p class="pp-muted">ศูนย์ควบคุมและตรวจสอบแอป (โหมดฟรีในอุปกรณ์)</p></div><button class="pp-x" data-close="ppStudioModal">×</button></div><div class="pp-local-warning" id="ppStorageNotice">ทำงานฟรี 100% บน GitHub Pages — ข้อมูลทั้งหมดเก็บในเครื่องนี้ ไม่มีค่าเซิร์ฟเวอร์</div><div class="pp-tabs"><button data-panel="overview" class="active">ภาพรวม</button><button data-panel="health">ตรวจระบบ</button><button data-panel="reports">รายงานบัค</button><button data-panel="content">เพลงและข่าว</button><button data-panel="players">ผู้เล่น</button><button data-panel="settings">ตั้งค่า</button></div><div id="ppStudioContent"></div></div></div>
      <div class="pp-overlay" id="ppPlayerModal" role="dialog" aria-modal="true"><div class="pp-dialog"><button class="pp-x" data-close="ppPlayerModal">×</button><div class="pp-kicker">PLAYER PROFILE</div><h2>โปรไฟล์จักรวาล</h2><div id="ppPlayerContent"></div></div></div>`;
    document.body.appendChild(ui);
    if (new URLSearchParams(location.search).get('studio') !== '1') $('#ppStudioOpen').hidden = true;
    const installTab = $('#tabInstall');
    if (installTab) {
      const supCard = document.createElement('div');
      supCard.className = 'card';
      supCard.style.marginTop = '12px';
      supCard.innerHTML = '<div class="badge">ช่วยเหลือและแจ้งบัค</div><h2>🐞 แจ้งปัญหาการใช้งาน</h2><p>หากพบปัญหาเกมค้าง ปุ่มกดไม่ได้ หรือมีข้อเสนอแนะ สามารถบันทึกไว้ที่นี่</p><button class="playBtn" id="ppReportOpen" type="button" style="background:rgba(255,255,255,.1);border:1.5px solid rgba(240,109,168,.55);box-shadow:none">🐞 เปิดหน้าต่างแจ้งปัญหา</button>';
      installTab.appendChild(supCard);
    }
    const rBtn = $('#ppReportOpen');
    if (rBtn) rBtn.addEventListener('click', () => openModal('ppReportModal'));
    $('#ppStudioOpen').addEventListener('click', () => { renderStudio(); openModal('ppStudioModal'); });
    $$('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
    $$('.pp-overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); }));
    $('#ppReportForm').addEventListener('submit', submitReport);
    $$('.pp-tabs button').forEach(b => b.addEventListener('click', () => { state.currentPanel = b.dataset.panel; renderStudio(); }));
  }

  function submitReport(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const report = {
      id: 'PP-' + Date.now().toString(36).toUpperCase(),
      game: String(fd.get('game')),
      category: String(fd.get('category')),
      message: String(fd.get('message')).trim(),
      device: fd.get('consent') ? { platform: navigator.platform, language: navigator.language, screen: `${screen.width}x${screen.height}`, online: navigator.onLine } : null,
      at: new Date().toISOString(),
      status: 'บันทึกแล้ว'
    };
    if (report.message.length < 8) return;
    localReport(report);
    logEvent('bug_report', { game: report.game, category: report.category });
    $('#ppReportStatus').textContent = 'บันทึกรายงานไว้ในอุปกรณ์นี้เรียบร้อยแล้ว';
    form.reset();
  }

  function renderOverview() {
    const s = dashboardStats();
    const events = read(KEYS.events, []);
    return `<div class="pp-stat-grid"><div class="pp-stat"><b>${s.launches}</b><span>จำนวนครั้งที่เปิดเกมในเครื่องนี้</span></div><div class="pp-stat"><b>${s.reports}</b><span>รายงานที่เก็บในเครื่อง</span></div><div class="pp-stat"><b>${s.coins}</b><span>เหรียญในเครื่องนี้</span></div><div class="pp-stat"><b>${s.games}/2</b><span>เกมที่เคยเปิดในเครื่องนี้</span></div></div><div class="pp-section"><h3>กิจกรรมล่าสุด</h3>${events.length ? events.slice(-8).reverse().map(x => `<div class="pp-row"><span>${esc(x.type === 'game_open' ? 'เปิดเกม ' + (GAMES[x.detail.game] || x.detail.game) : x.type === 'bug_report' ? 'บันทึกรายงานบัค' : x.type === 'health_check' ? 'ตรวจสุขภาพแอป' : x.type)}</span><small>${new Date(x.at).toLocaleString('th-TH')}</small></div>`).join('') : '<p class="pp-muted">ยังไม่มีกิจกรรมในเครื่องนี้</p>'}</div><div class="pp-section"><h3>เช็กลิสต์ก่อนอัปโหลดฟรี</h3><ul class="pp-todo"><li>อัปโหลดไฟล์ขึ้น GitHub Pages (ฟรี 0 บาท)</li><li>ทดสอบเกมทั้ง 2 เกมบน iPhone และ Android</li><li>ทดสอบสร้างรหัสเซฟและโหลดรหัสเซฟก่อนเผยแพร่</li></ul></div><button class="pp-secondary" id="ppExportAll">ส่งออกข้อมูลแอป (สำรอง)</button>`;
  }

  function renderReports() {
    const rows = getReports();
    return `<div class="pp-toolbar"><h3>รายงานบัคในเครื่องนี้ (${rows.length})</h3><button class="pp-secondary" id="ppExportReports">ส่งออก JSON</button></div>${rows.length ? rows.map(r => `<article class="pp-report"><div class="pp-report-top"><b>${esc(r.id)} · ${esc(GAMES[r.game] || r.game)}</b><span>${esc(r.status || 'บันทึกแล้ว')}</span></div><small>${esc(r.category)} · ${new Date(r.at).toLocaleString('th-TH')}</small><p>${esc(r.message)}</p></article>`).join('') : '<p class="pp-muted">ยังไม่มีรายงานบัคในเครื่องนี้</p>'}`;
  }

  function renderContent() {
    const tracks = getTracks();
    const news = getNews();
    return `<div class="pp-section"><h3>จัดการผลงานเพลง (ในเครื่องนี้)</h3><form id="ppTrackForm" class="pp-editor"><input name="title" required placeholder="ชื่อเพลง"><input name="url" type="url" placeholder="ลิงก์เพลง / MV (ไม่บังคับ)"><input name="date" type="date"><select name="status"><option value="released">ปล่อยแล้ว</option><option value="upcoming">กำลังจะปล่อย</option></select><button class="pp-primary">เพิ่มเพลง</button></form>${tracks.map((t, i) => `<div class="pp-row"><span><b>${esc(t.title)}</b><small>${esc(t.status === 'upcoming' ? 'กำลังจะปล่อย' : 'เผยแพร่แล้ว')} ${t.date ? ' · ' + esc(t.date) : ''}</small></span><button class="pp-danger" data-track-delete="${i}">ลบ</button></div>`).join('')}</div><div class="pp-section"><h3>ประกาศข่าว (ในเครื่องนี้)</h3><form id="ppNewsForm" class="pp-editor"><input name="title" required placeholder="หัวข้อข่าว"><textarea name="body" required placeholder="รายละเอียดข่าว"></textarea><input name="url" type="url" placeholder="ลิงก์เพิ่มเติม (ไม่บังคับ)"><button class="pp-primary">เพิ่มข่าว</button></form>${news.map((n, i) => `<div class="pp-row"><span><b>${esc(n.title)}</b><small>${new Date(n.at).toLocaleString('th-TH')}</small></span><button class="pp-danger" data-news-delete="${i}">ลบ</button></div>`).join('')}</div>`;
  }

  function renderPlayers() {
    const p = getPlayer();
    const games = p.games || {};
    return `<div class="pp-profile"><div class="pp-avatar">${esc(p.avatar || '🌸')}</div><div><h3>${esc(p.name || 'ผู้เล่น')}</h3><small>โปรไฟล์ในอุปกรณ์นี้</small></div></div><div class="pp-stat-grid"><div class="pp-stat"><b>${getCoinCount()}</b><span>เหรียญ</span></div><div class="pp-stat"><b>${Object.values(games).reduce((a, b) => a + b, 0)}</b><span>ครั้งที่เปิดเกม</span></div></div><form id="ppPlayerForm" class="pp-editor"><label>ชื่อที่แสดง<input name="name" maxlength="28" value="${esc(p.name || 'ผู้เล่น')}"></label><label>สัญลักษณ์ประจำตัว<input name="avatar" maxlength="4" value="${esc(p.avatar || '🌸')}"></label><button class="pp-primary">บันทึกโปรไฟล์</button></form><div class="pp-section"><h3>เกมที่เคยเปิด</h3>${Object.keys(GAMES).map(k => `<div class="pp-row"><span>${esc(GAMES[k])}</span><b>${games[k] || 0} ครั้ง</b></div>`).join('')}</div>`;
  }

  function renderSettings() {
    return `<div class="pp-section"><h3>โหมดทำงาน</h3><p class="pp-muted">แอปทำงานแบบ Static + PWA ฟรี 100% บน GitHub Pages โดยไม่มีการเชื่อมต่อเซิร์ฟเวอร์เสียเงิน</p></div><div class="pp-section"><h3>ข้อมูลและความเป็นส่วนตัว</h3><button class="pp-secondary" id="ppExportAll2">สำรองข้อมูลทั้งหมด</button><button class="pp-danger" id="ppClearLocal">ล้างข้อมูลสถิติ/ข่าว/รายงานในเครื่องนี้</button><p class="pp-muted">ไม่ลบเซฟเกม เหรียญ หรือตัวละครของเกมเดิม</p></div><div class="pp-section"><h3>เวอร์ชัน</h3><p>Studio ${VERSION} · GitHub Pages Static/PWA (Zero Cost)</p></div>`;
  }

  function renderStudio() {
    const content = $('#ppStudioContent');
    if (!content) return;
    $$('.pp-tabs button').forEach(b => b.classList.toggle('active', b.dataset.panel === state.currentPanel));
    const renderers = { overview: renderOverview, health: renderHealth, reports: renderReports, content: renderContent, players: renderPlayers, settings: renderSettings };
    content.innerHTML = (renderers[state.currentPanel] || renderOverview)();
    const exp = $('#ppExportAll') || $('#ppExportAll2');
    if (exp) exp.onclick = exportAll;
    const er = $('#ppExportReports');
    if (er) er.onclick = () => downloadFile('peacetar-bug-reports.json', JSON.stringify(getReports(), null, 2));
    const tf = $('#ppTrackForm');
    if (tf) tf.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(tf);
      const item = { title: String(f.get('title')).trim(), url: safeHref(f.get('url')), date: String(f.get('date') || ''), status: String(f.get('status')) };
      const a = getTracks();
      a.push(item);
      write(KEYS.tracks, a);
      renderStudio();
      renderPublicContent();
    };
    const nf = $('#ppNewsForm');
    if (nf) nf.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(nf);
      const n = { title: String(f.get('title')).trim(), body: String(f.get('body')).trim(), url: safeHref(f.get('url') || ''), at: new Date().toISOString() };
      const a = getNews();
      a.unshift(n);
      write(KEYS.news, a);
      renderStudio();
      renderPublicContent();
    };
    $$('[data-track-delete]').forEach(b => b.onclick = () => { const a = getTracks(); a.splice(Number(b.dataset.trackDelete), 1); write(KEYS.tracks, a); renderStudio(); renderPublicContent(); });
    $$('[data-news-delete]').forEach(b => b.onclick = () => { const a = getNews(); a.splice(Number(b.dataset.newsDelete), 1); write(KEYS.news, a); renderStudio(); renderPublicContent(); });
    const pf = $('#ppPlayerForm');
    if (pf) pf.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(pf);
      const p = getPlayer();
      p.name = String(f.get('name') || 'ผู้เล่น').trim().slice(0, 28) || 'ผู้เล่น';
      p.avatar = String(f.get('avatar') || '🌸').slice(0, 4);
      write(KEYS.player, p);
      renderStudio();
    };
    const cl = $('#ppClearLocal');
    if (cl) cl.onclick = () => {
      if (confirm('ล้างเฉพาะข่าว รายงาน และสถิติของ Studio ในเครื่องนี้?')) {
        [KEYS.events, KEYS.reports, KEYS.news, KEYS.tracks, KEYS.player].forEach(k => localStorage.removeItem(k));
        renderStudio();
        renderPublicContent();
      }
    };
  }

  function exportAll() {
    const data = { exportedAt: new Date().toISOString(), version: VERSION, events: read(KEYS.events, []), reports: getReports(), news: getNews(), tracks: getTracks(), player: getPlayer(), health: state.lastHealth };
    downloadFile('peacetar-pink-studio-backup.json', JSON.stringify(data, null, 2));
  }

  function renderPublicContent() {
    const pane = $('#tabMusic');
    if (!pane) return;
    let area = $('#ppPublicUpdates');
    if (!area) { area = document.createElement('div'); area.id = 'ppPublicUpdates'; area.className = 'pp-public'; pane.appendChild(area); }
    const news = getNews();
    const tracks = getTracks();
    area.innerHTML = `<section class="pp-public-section"><div class="pp-kicker">LATEST RELEASES</div><h2>🎧 ผลงานเพลง</h2><div class="pp-public-grid">${tracks.map(t => `<article class="pp-public-card"><b>${esc(t.title)}</b><small>${esc(t.status === 'upcoming' ? 'เร็ว ๆ นี้' : 'Peacetar Pink')}</small>${safeHref(t.url) ? `<a href="${esc(safeHref(t.url))}" target="_blank" rel="noopener noreferrer">เปิดฟัง / รับชม ↗</a>` : ''}</article>`).join('')}</div></section><section class="pp-public-section"><div class="pp-kicker">ARTIST NEWS</div><h2>📣 ข่าวสารล่าสุด</h2>${news.length ? news.map(n => `<article class="pp-public-news"><b>${esc(n.title)}</b><small>${new Date(n.at).toLocaleDateString('th-TH')}</small><p>${esc(n.body)}</p>${safeHref(n.url) ? `<a href="${esc(safeHref(n.url))}" target="_blank" rel="noopener noreferrer">อ่านเพิ่มเติม ↗</a>` : ''}</article>`).join('') : '<p class="pp-muted">ยังไม่มีประกาศใหม่</p>'}</section><section class="pp-public-section"><div class="pp-kicker">UNIVERSE</div><h2>🌌 Peacetar Pink Universe</h2><p>เล่นเกมทั้ง 2 เกมเพื่อสะสมเหรียญและสถิติในอุปกรณ์ของคุณ</p><button class="pp-secondary" id="ppOpenPlayer">ดูโปรไฟล์ผู้เล่น</button></section>`;
    $('#ppOpenPlayer').onclick = () => { renderPlayerCard(); openModal('ppPlayerModal'); };
  }

  function renderPlayerCard() {
    const p = getPlayer();
    const g = p.games || {};
    $('#ppPlayerContent').innerHTML = `<div class="pp-profile"><div class="pp-avatar">${esc(p.avatar || '🌸')}</div><div><h3>${esc(p.name || 'ผู้เล่น')}</h3><small>Peacetar Pink Universe</small></div></div><div class="pp-stat-grid"><div class="pp-stat"><b>${getCoinCount()}</b><span>เหรียญ</span></div><div class="pp-stat"><b>${Object.values(g).reduce((a, b) => a + b, 0)}</b><span>เปิดเกมทั้งหมด</span></div></div>${Object.keys(GAMES).map(k => `<div class="pp-row"><span>${esc(GAMES[k])}</span><b>${g[k] || 0} ครั้ง</b></div>`).join('')}`;
  }

  function hookGameLaunch() {
    if (typeof window.openGame === 'function' && !window.openGame.__ppWrapped) {
      const original = window.openGame;
      const wrapped = function (key) { recordGameOpen(key); return original.apply(this, arguments); };
      wrapped.__ppWrapped = true;
      window.openGame = wrapped;
    }
    const frame = $('#gameFrame');
    if (frame) { frame.addEventListener('load', () => logEvent('game_frame_loaded', {})); }
  }

  function setupMessageGuard() {
    const frame = $('#gameFrame');
    if (!frame) return;
    window.addEventListener('message', e => {
      if (e.source !== frame.contentWindow) { e.stopImmediatePropagation(); return; }
      if (e.origin !== location.origin) { e.stopImmediatePropagation(); return; }
      const d = e.data;
      if (!d || typeof d !== 'object' || !['closeGame', 'coinsUpdated', 'switchGame'].includes(d.type)) { e.stopImmediatePropagation(); return; }
      if (d.type === 'switchGame' && (typeof d.game !== 'string' || !Object.prototype.hasOwnProperty.call(GAMES, d.game))) { e.stopImmediatePropagation(); return; }
    }, true);
  }

  function addUniverseCard() {
    const pane = $('#tabGames');
    if (!pane) return;
    const card = document.createElement('section');
    card.className = 'pp-universe-card';
    card.innerHTML = `<div><div class="pp-kicker">ONE ARTIST · TWO GAMES</div><b>🌌 Peacetar Pink Universe</b><p>ทุกเกม เพลง และเรื่องราวอยู่ในแอปเดียว (ฟรี 100%)</p></div><button id="ppUniverseProfile">โปรไฟล์ของฉัน</button>`;
    pane.insertBefore(card, pane.firstChild);
    $('#ppUniverseProfile').onclick = () => { renderPlayerCard(); openModal('ppPlayerModal'); };
  }

  function init() {
    injectUI();
    addUniverseCard();
    renderPublicContent();
    hookGameLaunch();
    setupMessageGuard();
    try { const name = localStorage.getItem('ptpname'); if (name && !localStorage.getItem(KEYS.player)) write(KEYS.player, { name, avatar: '🌸', games: {} }); } catch (_) {}
    logEvent('app_open', { version: VERSION });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
