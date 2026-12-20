(function () {
  'use strict';

  var GAME_META = {
    climb: { title: 'ปีนฟ้าไปหาต้าร์ (10 ด่าน)', src: './climb.html' },
    fighter: { title: 'ต่อสู้กับพีสต้าพิ้ง', src: './fighter.html' },
    heaven: { title: 'ทางขึ้นสวรรค์ 3 มิติ', src: './heaven.html' }
  };
  window.GAME_META = GAME_META;

  var activeGameKey = null;
  var gameLoadTimer = null;
  var isOpeningGame = false;
  var pushedGameHistory = false;
  var deferredPrompt = null;

  function playSplashChime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var c = new AC();
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(523.25, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(783.99, c.currentTime + 0.14);
      g.gain.setValueAtTime(0.12, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.28);
      o.connect(g);
      g.connect(c.destination);
      o.start();
      o.stop(c.currentTime + 0.3);
    } catch (_) {}
  }

  function closeSplash() {
    var sp = document.getElementById('ptSplash');
    if (sp && !sp.classList.contains('hide')) {
      playSplashChime();
      sp.classList.add('hide');
      setTimeout(function () {
        if (sp) sp.style.display = 'none';
      }, 750);
    }
  }

  function refreshCoins() {
    var el = document.getElementById('hubCoins');
    if (el) {
      try { el.textContent = localStorage.getItem('ptcoins') || '0'; } catch (_) {}
    }
    var bh = document.getElementById('statBestH');
    if (bh) {
      try { bh.textContent = localStorage.getItem('ptbest') || '0'; } catch (_) {}
    }
    var bt = document.getElementById('statBestT');
    if (bt) {
      try {
        var sec = parseInt(localStorage.getItem('ptbesttime') || '0', 10) || 0;
        bt.textContent = sec > 0 ? (Math.floor(sec / 60) + ':' + ((sec % 60) < 10 ? '0' : '') + (sec % 60)) : '-';
      } catch (_) {}
    }
    var cb = document.getElementById('continueBtn');
    if (cb) {
      try {
        var lg = localStorage.getItem('ptlastgame');
        if (lg && Object.prototype.hasOwnProperty.call(GAME_META, lg)) {
          cb.style.display = 'inline-block';
          cb.textContent = '▶ เล่นต่อ: ' + GAME_META[lg].title;
          cb.onclick = function () { openGame(lg); };
        } else {
          cb.style.display = 'none';
        }
      } catch (_) {}
    }
  }

  function isAllowedSaveKey(k) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') return false;
    return /^pt(?:best|besttime|coins|unlock|char|mute|hoodie|eqhoodie|outfits|eqoutfit|hats|glasses|shoes|skins|eqhat|eqglass|eqshoe|shoecol|eqskin|charlv|charxp|wep|multi|buffs|quests|questday|runsave|achstats|achclaimed|pname|streak|streakday|lastgame|_voice_[a-z0-9_-]{1,32})$/.test(String(k));
  }

  function hasBadPrototypeKeys(obj) {
    if (!obj || typeof obj !== 'object') return false;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return true;
      if (typeof obj[k] === 'object' && obj[k] !== null && hasBadPrototypeKeys(obj[k])) return true;
    }
    return false;
  }

  function validateSaveEntry(k, val) {
    if (typeof val !== 'string' || val.length > 50000) return false;

    var intBounds = {
      ptcoins: [0, 10000000],
      ptbest: [0, 1000000],
      ptbesttime: [0, 86400],
      ptchar: [0, 50],
      ptstreak: [0, 3650],
      pteqhat: [-1, 50],
      pteqglass: [-1, 50],
      pteqshoe: [-1, 50],
      pteqskin: [-1, 50],
      pteqhoodie: [-1, 50],
      pteqoutfit: [-1, 50]
    };
    if (Object.prototype.hasOwnProperty.call(intBounds, k)) {
      if (!/^-?\d+$/.test(val.trim())) return false;
      var num = Number(val.trim());
      return Number.isSafeInteger(num) && num >= intBounds[k][0] && num <= intBounds[k][1];
    }

    if (k === 'ptmute') {
      return val === '0' || val === '1' || val === 'true' || val === 'false';
    }
    if (k === 'ptlastgame') {
      return Object.prototype.hasOwnProperty.call(GAME_META, val);
    }
    if (k === 'ptpname') {
      return val.length <= 32 && !/[\x00-\x1F\x7F]/.test(val);
    }
    if (k === 'ptstreakday' || k === 'ptquestday' || k === 'ptshoecol') {
      return val.length <= 40 && !/[\x00-\x1F\x7F]/.test(val);
    }
    if (k.indexOf('pt_voice_') === 0) {
      return val.indexOf('data:audio/') === 0 || val.length <= 45000;
    }

    var jsonKeys = [
      'ptunlock', 'ptoutfits', 'pthats', 'ptglasses', 'ptshoes', 'ptskins',
      'pthoodie', 'ptcharlv', 'ptcharxp', 'ptwep', 'ptmulti', 'ptbuffs',
      'ptquests', 'ptrunsave', 'ptachstats', 'ptachclaimed'
    ];
    if (jsonKeys.indexOf(k) !== -1) {
      try {
        var parsed = JSON.parse(val);
        if (parsed === null || typeof parsed !== 'object') return false;
        if (hasBadPrototypeKeys(parsed)) return false;
        return true;
      } catch (_) {
        return false;
      }
    }

    return false;
  }

  function openSave() {
    var modal = document.getElementById('saveModal');
    var msg = document.getElementById('saveMsg');
    if (modal) modal.style.display = 'flex';
    if (msg) msg.textContent = '';
  }

  function makeSave() {
    try {
      var o = {};
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (isAllowedSaveKey(k)) {
          o[k] = localStorage.getItem(k);
        }
      }
      var jsonStr = JSON.stringify(o);
      var bytes = new TextEncoder().encode(jsonStr);
      var bin = '';
      for (var j = 0; j < bytes.length; j++) bin += String.fromCharCode(bytes[j]);
      var code = 'PTSAVE1:' + btoa(bin);
      var box = document.getElementById('saveBox');
      box.value = code;
      box.select();
      var ok = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(function () {});
        ok = true;
      } else {
        try { ok = document.execCommand('copy'); } catch (_) {}
      }
      var msg = document.getElementById('saveMsg');
      msg.style.color = '#a7f3d0';
      msg.textContent = ok
        ? '✅ สร้างรหัสเซฟเกมแล้วและคัดลอกให้แล้ว'
        : '✅ สร้างรหัสแล้ว กดค้างที่ช่องแล้วคัดลอกเอง';
    } catch (_) {
      var errMsg = document.getElementById('saveMsg');
      errMsg.style.color = '#fca5a5';
      errMsg.textContent = '❌ สร้างรหัสไม่สำเร็จ';
    }
  }

  function decodeSavePayload(raw) {
    var bin = atob(raw);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function applySave() {
    var sv = document.getElementById('saveBox').value.trim();
    var msg = document.getElementById('saveMsg');
    try {
      if (sv.indexOf('PTSAVE1:') !== 0 || sv.length > 200000) throw new Error('รูปแบบรหัสไม่ถูกต้อง');
      var decoded = decodeSavePayload(sv.slice(8));
      var o = JSON.parse(decoded);
      if (!o || typeof o !== 'object' || Array.isArray(o) || hasBadPrototypeKeys(o)) {
        throw new Error('ข้อมูลเซฟไม่ถูกต้อง');
      }
      var keys = Object.keys(o);
      if (keys.length === 0 || keys.length > 80) throw new Error('จำนวนข้อมูลเซฟไม่ถูกต้อง');
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!isAllowedSaveKey(k) || !validateSaveEntry(k, o[k])) {
          throw new Error('พบข้อมูลที่ไม่ถูกต้องหรือเกินช่วงที่อนุญาต (' + k + ')');
        }
      }

      var curCoins = parseInt(localStorage.getItem('ptcoins') || '0', 10) || 0;
      var curBest = parseInt(localStorage.getItem('ptbest') || '0', 10) || 0;
      if (curCoins > 0 || curBest > 0) {
        if (!confirm('เครื่องนี้มีข้อมูลเซฟอยู่แล้ว (เหรียญ ' + curCoins + ', สูงสุด ' + curBest + ' ม.) ต้องการเขียนทับด้วยรหัสเซฟนี้หรือไม่?')) {
          msg.style.color = '#fde047';
          msg.textContent = 'ยกเลิกการโหลดเซฟ ข้อมูลเดิมยังคงอยู่';
          return;
        }
      }

      var backup = {};
      keys.forEach(function (key) { backup[key] = localStorage.getItem(key); });
      try {
        keys.forEach(function (key) { localStorage.setItem(key, o[key]); });
      } catch (writeError) {
        keys.forEach(function (key) {
          if (backup[key] === null) localStorage.removeItem(key);
          else localStorage.setItem(key, backup[key]);
        });
        throw writeError;
      }
      msg.style.color = '#a7f3d0';
      msg.textContent = '✅ โหลดเซฟเกมสำเร็จ! เปิดเกมได้เลย';
      refreshCoins();
    } catch (err) {
      msg.style.color = '#fca5a5';
      msg.textContent = '❌ ' + (err && err.message ? err.message : 'รหัสไม่ถูกต้องหรือมีข้อมูลที่ไม่อนุญาต');
    }
  }

  function resetSave() {
    if (!confirm('แน่ใจหรือไม่ว่าต้องการลบเซฟเกมและเหรียญทั้งหมด? ข้อมูลที่ลบแล้วจะกู้คืนไม่ได้')) return;
    try {
      var toDel = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (isAllowedSaveKey(k)) toDel.push(k);
      }
      toDel.forEach(function (k) { localStorage.removeItem(k); });
      refreshCoins();
      var msg = document.getElementById('saveMsg');
      if (msg) {
        msg.style.color = '#fde047';
        msg.textContent = '🗑️ รีเซ็ตข้อมูลเซฟเกมเรียบร้อยแล้ว';
      }
    } catch (_) {}
  }

  function openGame(key) {
    var meta = Object.prototype.hasOwnProperty.call(GAME_META, key) ? GAME_META[key] : null;
    if (!meta || isOpeningGame) return;
    isOpeningGame = true;
    activeGameKey = key;
    try { localStorage.setItem('ptlastgame', key); } catch (_) {}

    var modal = document.getElementById('gameModal');
    var frame = document.getElementById('gameFrame');
    var loading = document.getElementById('gameLoading');
    var loadMsg = document.getElementById('gameLoadMsg');
    var retryBtn = document.getElementById('gameRetryBtn');
    var titleBar = document.getElementById('gameTitleBar');

    if (titleBar) titleBar.textContent = meta.title;
    if (loadMsg) loadMsg.textContent = 'กำลังโหลด ' + meta.title + '...';
    if (retryBtn) {
      retryBtn.style.display = 'none';
      retryBtn.onclick = function () {
        isOpeningGame = false;
        openGame(key);
      };
    }
    if (loading) loading.style.display = 'flex';
    modal.style.display = 'flex';

    if (!pushedGameHistory) {
      try {
        history.pushState({ ppGame: key }, '');
        pushedGameHistory = true;
      } catch (_) {}
    }

    clearTimeout(gameLoadTimer);
    gameLoadTimer = setTimeout(function () {
      isOpeningGame = false;
      if (loading && loading.style.display !== 'none') {
        if (loadMsg) loadMsg.textContent = 'โหลดเกมไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่';
        if (retryBtn) retryBtn.style.display = 'inline-block';
      }
    }, 12000);

    frame.onload = function () {
      clearTimeout(gameLoadTimer);
      isOpeningGame = false;
      if (loading) loading.style.display = 'none';
    };
    frame.onerror = function () {
      clearTimeout(gameLoadTimer);
      isOpeningGame = false;
      if (loadMsg) loadMsg.textContent = 'ไม่พบไฟล์เกม (' + meta.title + ')';
      if (retryBtn) retryBtn.style.display = 'inline-block';
    };

    frame.removeAttribute('srcdoc');
    frame.src = meta.src;
  }
  window.openGame = openGame;

  function closeGame(fromPopstate) {
    clearTimeout(gameLoadTimer);
    isOpeningGame = false;
    activeGameKey = null;
    var frame = document.getElementById('gameFrame');
    if (frame) {
      frame.onload = null;
      frame.onerror = null;
      frame.removeAttribute('srcdoc');
      frame.src = 'about:blank';
    }
    var loading = document.getElementById('gameLoading');
    if (loading) loading.style.display = 'none';
    var modal = document.getElementById('gameModal');
    if (modal) modal.style.display = 'none';
    if (!fromPopstate && pushedGameHistory) {
      pushedGameHistory = false;
      try { history.back(); } catch (_) {}
    } else if (fromPopstate) {
      pushedGameHistory = false;
    }
    refreshCoins();
  }
  window.closeGame = closeGame;

  function switchTab(tabId, btn) {
    document.querySelectorAll('.tabPane').forEach(function (el) { el.classList.remove('active'); });
    document.querySelectorAll('.navBtn').forEach(function (el) { el.classList.remove('active'); });
    var pane = document.getElementById(tabId);
    if (pane) pane.classList.add('active');
    if (btn) btn.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function triggerInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
    } else {
      var installTabBtn = document.querySelector('.navBtn[data-tab="tabInstall"]');
      switchTab('tabInstall', installTabBtn);
    }
  }

  function bindUI() {
    var sp = document.getElementById('ptSplash');
    if (sp) {
      sp.addEventListener('click', closeSplash);
      sp.addEventListener('touchend', function (e) { e.preventDefault(); closeSplash(); }, { passive: false });
    }
    window.addEventListener('keydown', function onSpKey(e) {
      var spEl = document.getElementById('ptSplash');
      if (spEl && !spEl.classList.contains('hide') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        closeSplash();
        window.removeEventListener('keydown', onSpKey);
      }
    });

    var openSaveBtn = document.getElementById('openSaveBtn');
    if (openSaveBtn) openSaveBtn.addEventListener('click', openSave);

    var makeSaveBtn = document.getElementById('makeSaveBtn');
    if (makeSaveBtn) makeSaveBtn.addEventListener('click', makeSave);

    var applySaveBtn = document.getElementById('applySaveBtn');
    if (applySaveBtn) applySaveBtn.addEventListener('click', applySave);

    var closeSaveBtn = document.getElementById('closeSaveBtn');
    if (closeSaveBtn) {
      closeSaveBtn.addEventListener('click', function () {
        document.getElementById('saveModal').style.display = 'none';
      });
    }

    var resetSaveBtn = document.getElementById('resetSaveBtn');
    if (resetSaveBtn) resetSaveBtn.addEventListener('click', resetSave);

    document.querySelectorAll('[data-open-game]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openGame(btn.getAttribute('data-open-game'));
      });
    });

    document.querySelectorAll('[data-close-game]').forEach(function (btn) {
      btn.addEventListener('click', function () { closeGame(false); });
    });

    document.querySelectorAll('.navBtn[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'), btn);
      });
    });

    var androidInstallBtn = document.getElementById('androidInstallBtn');
    if (androidInstallBtn) androidInstallBtn.addEventListener('click', triggerInstall);

    var swReloadBtn = document.getElementById('swReloadBtn');
    if (swReloadBtn) swReloadBtn.addEventListener('click', function () { location.reload(); });
  }

  window.addEventListener('popstate', function () {
    var modal = document.getElementById('gameModal');
    if (modal && modal.style.display === 'flex') {
      closeGame(true);
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && activeGameKey) {
      var frame = document.getElementById('gameFrame');
      try {
        if (frame && frame.contentWindow) {
          frame.contentWindow.postMessage({ type: 'pauseGame' }, window.location.origin);
        }
      } catch (_) {}
    }
  });

  window.addEventListener('message', function (e) {
    var frame = document.getElementById('gameFrame');
    if (!frame || e.source !== frame.contentWindow) return;
    if (e.origin !== window.location.origin) return;
    if (!e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'closeGame') {
      closeGame(false);
    } else if (e.data.type === 'coinsUpdated') {
      refreshCoins();
    } else if (e.data.type === 'switchGame' && typeof e.data.game === 'string' && Object.prototype.hasOwnProperty.call(GAME_META, e.data.game)) {
      isOpeningGame = false;
      openGame(e.data.game);
    }
  });

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var b = document.getElementById('androidInstallBtn');
    if (b) b.style.display = 'block';
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').then(function (reg) {
      reg.addEventListener('updatefound', function () {
        var nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', function () {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            var bar = document.getElementById('swUpdateBar');
            if (bar) bar.style.display = 'flex';
          }
        });
      });
    }).catch(function () {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      bindUI();
      refreshCoins();
    });
  } else {
    bindUI();
    refreshCoins();
  }
})();
