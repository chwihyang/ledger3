/* 우리집 가계부: 로그인 + 가계부 암호(기기 안 암호화) + 동기화 */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const okCfg = c => c && typeof c === 'object' && c.apiKey && c.projectId && !/여기|YOUR/i.test(c.apiKey);
  let cfg = okCfg(window.FB_CONFIG) ? window.FB_CONFIG : null;
  if (!cfg) { try { const t = JSON.parse(localStorage.getItem('fbcfg') || 'null'); if (okCfg(t)) cfg = t; } catch (e) {} }
  const TE = new TextEncoder(), TD = new TextDecoder();
  const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const ITER = 310000, CHECK = 'ledger3-ok';
  async function deriveKey(pass, salt) { const base = await crypto.subtle.importKey('raw', TE.encode(pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function enc(key, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, TE.encode(JSON.stringify(obj))); return { e: 1, iv: b64(iv), c: b64(c) }; }
  async function dec(key, d) { if (!d || d.e !== 1) return d; const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, key, unb64(d.c)); return JSON.parse(TD.decode(p)); }
  /* 기기에 키 보관 (내보낼 수 없는 키, IndexedDB) */
  const idb = () => new Promise((res, rej) => { const r = indexedDB.open('ledger3-key', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function keyGet(uid) { try { const db = await idb(); return await new Promise(res => { const q = db.transaction('k').objectStore('k').get(uid); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch (e) { return null; } }
  async function keyPut(uid, k) { try { const db = await idb(); await new Promise(res => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').put(k, uid); t.oncomplete = res; t.onerror = res; }); } catch (e) {} }
  async function keyDel(uid) { try { const db = await idb(); await new Promise(res => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').delete(uid); t.oncomplete = res; t.onerror = res; }); } catch (e) {} }
  /* 화면 */
  const IN = 'width:100%;font-size:16px;padding:10px 12px;border:1px solid #d7dade;border-radius:6px;margin:4px 0 12px;background:transparent;color:inherit';
  const LB = 'font-size:12px;color:#8a8f98;font-weight:600';
  const BTN = 'flex:1;height:44px;border:0;border-radius:6px;background:#111214;color:#fff;font-weight:700;cursor:pointer';
  const BTN2 = 'flex:1;height:44px;border:1px solid #d7dade;border-radius:6px;background:transparent;font-weight:700;cursor:pointer;color:inherit';
  function overlay(html) {
    let o = $('fbov'); if (!o) { o = document.createElement('div'); o.id = 'fbov'; o.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--bg,#eef0f3);display:grid;place-items:center;padding:20px;overflow:auto;color:var(--ink,#16171a)'; document.body.appendChild(o); }
    o.innerHTML = `<div style="width:100%;max-width:420px;background:var(--card,#fff);border:1px solid #e3e5e9;border-radius:10px;padding:24px">${html}</div>`; o.style.display = 'grid';
  }
  const hide = () => { const o = $('fbov'); if (o) o.style.display = 'none'; };
  const ERR = { 'auth/invalid-email': '이메일 형식이 맞지 않습니다', 'auth/missing-password': '비밀번호를 넣어 주세요', 'auth/weak-password': '비밀번호는 6자 이상이어야 합니다', 'auth/email-already-in-use': '이미 가입된 이메일입니다. 로그인을 눌러 주세요', 'auth/invalid-credential': '이메일이나 비밀번호가 맞지 않습니다', 'auth/wrong-password': '비밀번호가 맞지 않습니다', 'auth/user-not-found': '가입되지 않은 이메일입니다. 처음이면 가입을 눌러 주세요', 'auth/network-request-failed': '인터넷 연결을 확인해 주세요', 'auth/too-many-requests': '시도가 많아 잠시 막혔습니다. 조금 뒤 다시 해 주세요', 'auth/operation-not-allowed': 'Firebase에서 이메일 로그인이 켜져 있지 않습니다 (안내 4단계)' };
  function loginForm(auth) {
    overlay(`<div style="font-size:12px;color:#8a8f98">우리집 가계부 · 1/2</div><div style="font-size:24px;font-weight:800;letter-spacing:-.04em;margin:4px 0 16px">로그인</div>
    <label style="${LB}">이메일</label><input id="fbe" type="email" autocomplete="username" style="${IN}">
    <label style="${LB}">비밀번호 (6자 이상)</label><input id="fbp" type="password" autocomplete="current-password" style="${IN};margin-bottom:8px">
    <div id="fbm" style="font-size:13px;color:#b42318;min-height:20px"></div>
    <div style="display:flex;gap:8px;margin-top:8px"><button id="fbup" style="${BTN2}">처음이면 가입</button><button id="fbin" style="${BTN}">로그인</button></div>
    <div style="font-size:12px;color:#8a8f98;margin-top:14px;line-height:1.5">로그인 다음에 '가계부 암호'를 한 번 더 넣습니다. 기록은 그 암호로 잠근 뒤 저장됩니다.</div>`);
    const go = async up => { const e = $('fbe').value.trim(), p = $('fbp').value; $('fbm').textContent = '확인 중…'; try { if (up) await auth.createUserWithEmailAndPassword(e, p); else await auth.signInWithEmailAndPassword(e, p); } catch (er) { $('fbm').textContent = ERR[er.code] || ('로그인하지 못했습니다 (' + (er.code || er.message) + ')'); } };
    $('fbin').onclick = () => go(false); $('fbup').onclick = () => go(true); $('fbp').onkeydown = ev => { if (ev.key === 'Enter') go(false); };
  }
  function setupForm() {
    overlay(`<div style="font-size:24px;font-weight:800;letter-spacing:-.04em;margin-bottom:10px">처음 설정</div><div style="font-size:13px;line-height:1.6;color:#5b5f66">GitHub의 <b>config.js</b>에 Firebase 설정을 넣으면 이 화면은 나오지 않습니다(안내 5단계). 급하면 Firebase 화면의 <b>firebaseConfig</b> 내용을 아래에 붙여넣어도 됩니다. 이 기기에만 저장됩니다.</div>
    <textarea id="fbcf" rows="8" style="width:100%;margin-top:10px;font:13px monospace;padding:10px;border:1px solid #d7dade;border-radius:6px;background:transparent;color:inherit" placeholder='apiKey: "...", authDomain: "...", projectId: "..."'></textarea><div id="fbm" style="font-size:13px;color:#b42318;min-height:20px"></div>
    <button id="fbsv" style="${BTN};width:100%;margin-top:6px">저장하고 시작</button>`);
    $('fbsv').onclick = () => { const t = $('fbcf').value, o = {}; for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) { const m = new RegExp(k + '\\s*["\']?\\s*:\\s*["\']([^"\']+)["\']').exec(t); if (m) o[k] = m[1]; } if (!okCfg(o)) { $('fbm').textContent = 'apiKey와 projectId를 찾지 못했습니다'; return; } localStorage.setItem('fbcfg', JSON.stringify(o)); location.reload(); };
  }
  function passForm(isNew, onOk, auth) {
    overlay(`<div style="font-size:12px;color:#8a8f98">우리집 가계부 · 2/2</div><div style="font-size:24px;font-weight:800;letter-spacing:-.04em;margin:4px 0 10px">${isNew ? '가계부 암호 만들기' : '가계부 암호'}</div>
    <div style="font-size:13px;line-height:1.6;color:#5b5f66;margin-bottom:12px">${isNew ? '기록을 잠그는 암호입니다. 로그인 비밀번호와 <b>다르게</b>, 8자 이상으로 정해 주세요.<br><b style="color:#b42318">이 암호를 잊으면 Claude도 구글도 기록을 되살릴 수 없습니다.</b> 종이나 비밀번호 관리 앱에 적어 두고, 백업 파일도 가끔 받아 두세요.' : '이 기기에서 처음 열면 한 번만 넣습니다. 다른 기기에서 만든 가계부 암호와 같아야 합니다.'}</div>
    <label style="${LB}">가계부 암호</label><input id="kp1" type="password" autocomplete="new-password" style="${IN}">
    ${isNew ? `<label style="${LB}">한 번 더</label><input id="kp2" type="password" autocomplete="new-password" style="${IN}">` : ''}
    <div id="fbm" style="font-size:13px;color:#b42318;min-height:20px"></div>
    <div style="display:flex;gap:8px;margin-top:8px"><button id="kout" style="${BTN2}">로그아웃</button><button id="kok" style="${BTN}">${isNew ? '만들기' : '열기'}</button></div>`);
    $('kout').onclick = () => auth.signOut();
    const go = async () => { const p = $('kp1').value; if (isNew) { if (p.length < 8) { $('fbm').textContent = '8자 이상으로 정해 주세요'; return; } if (p !== $('kp2').value) { $('fbm').textContent = '두 번 넣은 암호가 다릅니다'; return; } } $('fbm').style.color = '#5b5f66'; $('fbm').textContent = '확인 중… (몇 초 걸립니다)'; try { await onOk(p); } catch (er) { $('fbm').style.color = '#b42318'; $('fbm').textContent = er && er.msg ? er.msg : '가계부 암호가 맞지 않습니다'; } };
    $('kok').onclick = go; $('kp1').onkeydown = ev => { if (ev.key === 'Enter' && !isNew) go(); };
  }
  /* 암호화 어댑터: 앱에는 평문, 서버에는 암호문 */
  function adapter(fs, uid, keyRef) {
    const base = fs.collection('users').doc(uid), ref = p => { const [c, id] = p.split('/'); return base.collection(c).doc(id); };
    const wrapDoc = async s => { const raw = s.exists ? s.data() : null, data = raw ? await dec(keyRef.k, raw) : null; return { id: s.id, exists: s.exists, metadata: s.metadata, data: () => data }; };
    const wrapCol = async q => { const docs = await Promise.all(q.docs.map(wrapDoc)), byId = {}; docs.forEach(d => byId[d.id] = d); const ch = q.docChanges ? q.docChanges().map(c => ({ type: c.type, doc: byId[c.doc.id] || { id: c.doc.id, data: () => null } })) : []; return { docs, metadata: q.metadata, docChanges: () => ch }; };
    const serial = f => { let p = Promise.resolve(); return x => { p = p.then(() => f(x)).catch(() => {}); }; };
    return {
      live: true, encrypted: true,
      doc: p => { const r = ref(p); return { get: async () => wrapDoc(await r.get()), set: async v => r.set(await enc(keyRef.k, v)), delete: () => r.delete(), onSnapshot: (f, e) => r.onSnapshot(serial(async s => f(await wrapDoc(s))), e) }; },
      collection: c => { const r = base.collection(c); return { get: async () => wrapCol(await r.get()), onSnapshot: (f, e) => r.onSnapshot(serial(async q => f(await wrapCol(q))), e) }; }
    };
  }
  window.FBDB = {
    user: null, encrypted: true,
    ready: () => new Promise(res => {
      if (!cfg || !window.firebase || !window.crypto || !crypto.subtle) { setupForm(); return; }
      try { firebase.initializeApp(cfg); } catch (e) {}
      const auth = firebase.auth(), fs = firebase.firestore(); window.FBDB._auth = auth; window.FBDB._fs = fs;
      fs.enablePersistence({ synchronizeTabs: true }).catch(() => {}).finally(() => {
        let done = false;
        auth.onAuthStateChanged(async u => {
          if (!u) { loginForm(auth); return; }
          window.FBDB.user = u; const metaRef = fs.collection('users').doc(u.uid).collection('meta').doc('key'), keyRef = {};
          const finish = k => { keyRef.k = k; window.FBDB._keyRef = keyRef; window.FBDB._meta = metaRef; hide(); if (!done) { done = true; res(adapter(fs, u.uid, keyRef)); } };
          let meta; try { meta = await metaRef.get(); } catch (e) { overlay('<div style="font-size:15px;line-height:1.6">인터넷에 연결된 상태에서 처음 한 번 열어 주세요.</div>'); return; }
          if (!meta.exists) { passForm(true, async p => { const salt = crypto.getRandomValues(new Uint8Array(16)), k = await deriveKey(p, salt); await metaRef.set({ salt: b64(salt), iter: ITER, check: await enc(k, CHECK) }); await keyPut(u.uid, k); finish(k); }, auth); return; }
          const m = meta.data(), saved = await keyGet(u.uid);
          if (saved) { try { if (await dec(saved, m.check) === CHECK) { finish(saved); return; } } catch (e) {} }
          passForm(false, async p => { const k = await deriveKey(p, unb64(m.salt)); let ok = false; try { ok = (await dec(k, m.check)) === CHECK; } catch (e) {} if (!ok) throw { msg: '가계부 암호가 맞지 않습니다' }; await keyPut(u.uid, k); finish(k); }, auth);
        });
      });
    }),
    signOut: async () => { const u = window.FBDB.user; if (u) await keyDel(u.uid); await firebase.auth().signOut(); location.reload(); },
    /* 가계부 암호 바꾸기: 모든 문서를 새 암호로 다시 잠금 */
    changePass: async (oldP, newP) => {
      const u = window.FBDB.user, fs = window.FBDB._fs, metaRef = window.FBDB._meta, kr = window.FBDB._keyRef;
      const m = (await metaRef.get()).data(), oldK = await deriveKey(oldP, unb64(m.salt)); let ok = false; try { ok = (await dec(oldK, m.check)) === CHECK; } catch (e) {} if (!ok) throw { msg: '지금 가계부 암호가 맞지 않습니다' };
      const salt = crypto.getRandomValues(new Uint8Array(16)), newK = await deriveKey(newP, salt), base = fs.collection('users').doc(u.uid);
      for (const c of ['hh', 'mon', 'inbox', 'roc', 'ron', 'rog']) { const q = await base.collection(c).get(); for (const d of q.docs) { const plain = await dec(oldK, d.data()); await d.ref.set(await enc(newK, plain)); } }
      await metaRef.set({ salt: b64(salt), iter: ITER, check: await enc(newK, CHECK) }); await keyPut(u.uid, newK); kr.k = newK;
    }
  };
})();
