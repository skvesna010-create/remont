/* подпись заявки и капча «Я не робот» — как на domilia.ru (сервер без них помечает заявку «Бот?» и не присылает уведомление) */
window.SM = window.SM || {}; if (!window.SM.captcha) window.SM.captcha = 'ysc1_ZfWJ3VHiWg9C9ineSJ2zQg5F0SezUncxTKVlcBod7870f819';
/* dmG и dmPost — тот же код, что в domilia.ru/assets/zayavka.js */
/* живые действия и ловушка для ботов; цели phone и lead — один раз за визит */
window.dmG = window.dmG || (function(){ var H = { t0:Date.now(), n:0 };
  ['pointerdown','keydown','touchstart','wheel'].forEach(function(ev){ document.addEventListener(ev, function(e){ if (e.isTrusted) H.n++; }, { passive:true, capture:true }); });
  document.addEventListener('focusin', function(e){ var f = e.target && e.target.form; if (f && !f.dataset.t0) f.dataset.t0 = String(Date.now()); }, true);
  /* Блокируем только автоматический браузер. Быстрое заполнение не признак бота: номер подставляет сам браузер. Остальные признаки уходят на сервер, решает он и проверка «Я не робот». */
  function bot(){ return navigator.webdriver ? 'webdriver' : ''; }
  function flags(f){ var L = [], hp = f && f.querySelector('input[name=_honey], input[name=website], input[name=company_site]'), t = +(f && f.dataset.t0 || 0); if (t) H.ft = t;
    if (hp && hp.value) L.push('honey'); if (navigator.webdriver) L.push('webdriver'); if (H.n < 2) L.push('noact'); if (!t || Date.now() - t < 2500) L.push('fast'); return L; }
  function once(k){ try { if (sessionStorage.getItem('dm_g_' + k)) return false; sessionStorage.setItem('dm_g_' + k, '1'); } catch(e){} return true; }
  function ok(e){ return !!(e && e.isTrusted) && !navigator.webdriver && H.n >= 1; }
  function thanks(){ try { sessionStorage.setItem('dm_lead_ok', String(Date.now())); } catch(e){} }
  /* «8 912…», «912…» и «+7 912…» после автозаполнения — один вид; пустая строка — номер неполный */
  function phone(v){ var d = String(v || '').replace(/\D/g, ''); if (d.length === 10) d = '7' + d; if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); return /^7\d{10}$/.test(d) ? '+7 (' + d.slice(1, 4) + ') ' + d.slice(4, 7) + '-' + d.slice(7, 9) + '-' + d.slice(9) : ''; }
  /* подпись заявки для сервера (api/src/leadsig.js): FNV-1a от телефона и времени начала заполнения */
  function sign(phone){ var t = H.ft || H.t0, str = String(phone || '').replace(/\D/g, '') + '|' + t + '|dm26', h = 0x811c9dc5; for (var i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return { _t:String(t), _d:String(Date.now() - t), _n:String(H.n), _k:h.toString(36), _cap:String(window.__dmTk || '') }; }
  /* номер отправки: повтор той же формы с тем же телефоном не создаёт вторую заявку */
  function id(f, ph){ var k = String(ph).replace(/\D/g, ''), d = f ? f.dataset : {}; if (!d.lid || d.lidp !== k){ d.lid = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); d.lidp = k; } return d.lid; }
  return { bot:bot, flags:flags, once:once, ok:ok, thanks:thanks, phone:phone, sign:sign, id:id }; })();
/* Отправка в CRM. Успех — строго ответ сервера { ok:true, saved:true } после записи заявки в базу.
   Результат: { ok, review, err }: review — сохранена, но похожа на спам, конверсией не считаем; err — offline, timeout, net или код ответа. */
window.dmPost = window.dmPost || function(url, fields){
  if (!url) return Promise.resolve({ ok:false, err:'нет адреса' });
  if (navigator.onLine === false) return Promise.resolve({ ok:false, err:'offline' });
  var fd = new URLSearchParams(); Object.keys(fields).forEach(function(k){ if (fields[k] != null && fields[k] !== '') fd.append(k, fields[k]); });
  function go(left){
    var ac = window.AbortController ? new AbortController() : null, tm, late = new Promise(function(r){ tm = setTimeout(function(){ r({ ok:false, err:'timeout' }); if (ac) ac.abort(); }, 12000); });
    var req = fetch(url, { method:'POST', body:fd, keepalive:true, headers:{ 'Accept':'application/json' }, signal:ac ? ac.signal : undefined }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){
      return r.ok && j && j.ok === true && j.saved === true ? { ok:true, review:!!j.review, again:!!j.again } : { ok:false, err:r.status, msg:j && j.error }; }); }).catch(function(){ return { ok:false, err:navigator.onLine === false ? 'offline' : 'net' }; });
    return Promise.race([req, late]).then(function(r){ clearTimeout(tm);
      /* сбой связи или сервера — одна тихая попытка; номер заявки прежний, второй записи не будет */
      return !r.ok && left && (r.err === 'net' || r.err === 'timeout' || r.err >= 500) ? new Promise(function(f){ setTimeout(f, 1200); }).then(function(){ return go(left - 1); }) : r; });
  }
  return go(1); };
window.dmCap = window.dmCap || (function(){ var key = (window.SM || {}).captcha, st = 0, q = [];
  /* Яндекс SmartCaptcha, видимая: при отправке формы — окно «Я не робот». token(): null — капча не настроена, '' — окно закрыто, 'x' — скрипт не загрузился, иначе токен */
  function load(){ if (!key || st) return; st = 1;
    window.dmCapOnload = function(){ st = 2; var w = q; q = []; w.forEach(function(f){ f(); }); };
    var s = document.createElement('script'); s.src = 'https://smartcaptcha.cloud.yandex.ru/captcha.js?render=onload&onload=dmCapOnload'; s.defer = true; s.onerror = function(){ st = 3; var w = q; q = []; w.forEach(function(f){ f(); }); }; document.head.appendChild(s); }
  document.addEventListener('focusin', function(e){ if (e.target && e.target.form) load(); }, true);
  function ask(res){ var ov = document.createElement('div'), fin = false;
    ov.setAttribute('style', 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,20,30,.55);display:flex;align-items:center;justify-content:center;padding:16px');
    ov.innerHTML = '<div style="background:#fff;color:#1b1f27;border-radius:14px;padding:22px 22px 18px;max-width:360px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3);font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif"><div style="font-weight:700;font-size:17px;margin-bottom:6px">Последний шаг</div><div style="margin-bottom:14px;color:#555">Подтвердите, что вы не робот, — и заявка уйдёт.</div><div class="dm-capbox" style="min-height:100px"></div><button type="button" style="margin-top:10px;background:none;border:0;color:#777;cursor:pointer;font:inherit;padding:4px 0">Отмена</button></div>';
    document.body.appendChild(ov);
    function end(t){ if (fin) return; fin = true; try { ov.remove(); } catch(e){} res(t); }
    var cx = function(){ try { window.dmT && dmT.ev('g', 'lp_cap_cancel'); } catch(e){} end(''); };
    ov.querySelector('button').onclick = cx;
    ov.addEventListener('click', function(e){ if (e.target === ov) cx(); });
    try { window.smartCaptcha.render(ov.querySelector('.dm-capbox'), { sitekey:key, hl:'ru', callback:function(t){ setTimeout(function(){ end(t || ''); }, 300); } }); } catch(e){ end('x'); } }
  function token(){ if (!key) return Promise.resolve(null); load();
    return new Promise(function(res){ var go = function(){ if (st === 2) ask(res); else res('x'); }; if (st === 2 || st === 3) go(); else { q.push(go); setTimeout(function(){ if (st !== 2 && st !== 3){ var i = q.indexOf(go); if (i >= 0){ q.splice(i, 1); res('x'); } } }, 8000); } }); }
  return { token:token }; })();
/* Домилия — скрипт лендинга: калькулятор, заявки с защитой от ботов, цели Метрики, cookie, окно объекта. */
(function(){
  'use strict';
  var C = window.LPC || {}, Q = C.quiz || {}, A = C.antispam || {};
  var PHONE = C.phone || '', TEL = 'tel:+' + PHONE.replace(/\D/g, '');
  var T0 = Date.now(), HUMAN = false;
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function money(n){ return (Math.round(n / 1000) * 1000).toLocaleString('ru-RU'); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function ls(k, v){ try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch(e){ return null; } }

  /* признаки живого человека: движение мыши, касание, клавиши, прокрутка */
  ['pointerdown', 'touchstart', 'keydown', 'mousemove', 'scroll'].forEach(function(ev){ addEventListener(ev, function(){ HUMAN = true; }, { passive:true, once:true }); });

  /* ---------- Яндекс Метрика и цели ---------- */
  if (C.ym){
    if (!window.__ymHead) (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<e.scripts.length;j++){if(e.scripts[j].src===r)return;}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js','ym');
    var LPV = { v:C.page === 's' ? 'S главная' : C.page === 'c' ? 'C новый' : C.page === 'b' ? 'B видео' : C.page === 'main' ? 'A' : C.page === 'bath' ? 'Ванная' : C.page };
    if (window.__ymHead) ym(C.ym, 'params', { lp_variant:LPV.v }); else ym(C.ym, 'init', { clickmap:true, trackLinks:true, accurateTrackBounce:true, webvisor:true, params:{ lp_variant:LPV.v } });
    try { ym(C.ym, 'getClientID', function(id){ YMID = id || ''; try { sessionStorage.setItem('dm_ymid', YMID); } catch(e){} }); } catch(e){}
  }
  var sent = {};
  function goal(n, once){ if (once && sent[n]) return; sent[n] = 1; try { if (C.ym && window.ym) ym(C.ym, 'reachGoal', n); } catch(e){} try { TRK.ev('g', n); } catch(e){} }
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('[data-goal]'); if (a) goal(a.dataset.goal);
    /* на компьютере ссылка «позвонить» никуда не звонит — показываем номер крупно и копируем его */
    var t = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (t && !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){ var num = t.getAttribute('href').slice(4);
      try { navigator.clipboard && navigator.clipboard.writeText(num); } catch(x){}
      var old = document.getElementById('telbox'); if (old) old.remove();
      var b = document.createElement('div'); b.id = 'telbox'; b.setAttribute('style', 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;background:#16191B;color:#fff;padding:16px 22px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.3);text-align:center;font-size:15px;max-width:92vw');
      b.innerHTML = 'Позвоните нам: <b style="font-size:22px;display:block;margin:4px 0">' + esc(PHONE) + '</b><span style="opacity:.7;font-size:13px">номер скопирован' + (C.hours ? ' · ' + esc(C.hours) : '') + '</span>';
      document.body.appendChild(b); setTimeout(function(){ b.remove(); }, 9000); }
  });

  /* заявка сразу в CRM Домилия Про (адрес задаётся в админке лендинга) */
  var YMID = ''; try { YMID = sessionStorage.getItem('dm_ymid') || ''; } catch(e){}
  function toCRM(url, d, form){ if (!url) return Promise.resolve({ ok:false, err:'нет адреса' }); if (YMID) d = Object.assign({}, d, { ymid:YMID }); if (TRK.vid) d = Object.assign({}, d, { dmvid:TRK.vid }); var skip = { _subject:1, _template:1, _captcha:1, _honey:1, 'Имя':1, 'Телефон':1 }, com = [], b = { name:(d['Имя'] && d['Имя'] !== '—') ? d['Имя'] : '', phone:d['Телефон'] || '', page:location.href };
    Object.keys(d).forEach(function(k){ if (skip[k]) return; if (/^utm_|^yclid$|^ymid$|^dmvid$/.test(k)) { b[k] = d[k]; return; } if (d[k] !== '' && d[k] != null) com.push(k + ': ' + d[k]); });
    try { var u = JSON.parse(sessionStorage.getItem('dm_utm') || '{}'); Object.keys(u).forEach(function(k){ if (!b[k]) b[k] = u[k]; }); } catch(e){}
    b.comment = com.join('\n'); b._id = dmG.id(form, b.phone); b._f = dmG.flags(form).join(',');
    return dmCap.token().then(function(tk){
      if (tk === '') return 'cancel';   /* закрыли окно «Я не робот» */
      window.__dmTk = tk || ''; var sg = dmG.sign(b.phone); Object.keys(sg).forEach(function(k){ b[k] = sg[k]; });
      return dmPost(url, b); }); }

  /* метки рекламы: запоминаем на время визита и отправляем с заявкой */
  var UTM = {};
  try {
    var q = new URLSearchParams(location.search);
    ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','yclid'].forEach(function(k){ if (q.get(k)) UTM[k] = q.get(k); });
    if (Object.keys(UTM).length) sessionStorage.setItem('dm_utm', JSON.stringify(UTM)); else UTM = JSON.parse(sessionStorage.getItem('dm_utm') || '{}');
    if (!sessionStorage.getItem('dm_ref')) sessionStorage.setItem('dm_ref', document.referrer || 'прямой заход');
  } catch(e){}

  /* ---------- свой счётчик визитов (Директ Домилия → «Посетители»): источник, прокрутка, шаги квиза, заявка.
     Без телефона и имени — только действия на сайте; визит длится, пока открыта вкладка (переходит и на «Спасибо») ---------- */
  var TRK = (function(){
    var m = /^(https?:\/\/[^\/]+)\/lead\/([\w-]+)/.exec(C.crm || ''); if (!m || /[?&]notrack/.test(location.search)) return { ev:function(){}, vid:'' };
    var URL_ = m[1] + '/t/' + m[2], rnd = function(){ return (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(0, 18); };
    var V = null; try { V = JSON.parse(sessionStorage.getItem('dm_v') || 'null'); } catch(e){}
    if (!V || Date.now() - (V.ts || 0) > 30 * 60e3){ var uid = ls('dm_uid'); if (!uid){ uid = rnd(); ls('dm_uid', uid); }
      V = { vid:rnd(), uid:uid, t0:Date.now(), host:location.host, land:location.pathname.slice(0, 180), ref:document.referrer || '', utm:(function(){ var u = Object.assign({}, UTM); try { var st = new URLSearchParams(location.search).get('src'); if (st) u.src = st; } catch(e){} return u; })(), dev:/Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'm' : 'd', ev:[], dur:0 }; }
    var dirty = true, add = function(c, x){ if (V.ev.length >= 290) return; V.ev.push([Math.round((Date.now() - V.t0) / 1000), c, String(x == null ? '' : x).slice(0, 150)]); dirty = true; };
    var keep = function(){ V.ts = Date.now(); try { sessionStorage.setItem('dm_v', JSON.stringify(V)); } catch(e){} };
    var send = function(){ if (!dirty) return; dirty = false; keep(); var body = JSON.stringify(V);
      try { if (navigator.sendBeacon && navigator.sendBeacon(URL_, new Blob([body], { type:'text/plain' }))) return; } catch(e){}
      try { fetch(URL_, { method:'POST', mode:'no-cors', body:body, keepalive:true, headers:{ 'Content-Type':'text/plain' } }); } catch(e){} };
    var tm = 0, soon = function(){ clearTimeout(tm); tm = setTimeout(send, 1500); };
    add('p', location.pathname + (document.title ? '|' + document.title.slice(0, 60) : ''));
    /* активное время: считаем только пока вкладка видна и человек что-то делает */
    var act = Date.now(); ['pointerdown', 'touchstart', 'keydown', 'scroll', 'mousemove'].forEach(function(e){ addEventListener(e, function(){ act = Date.now(); }, { passive:true }); });
    setInterval(function(){ if (document.visibilityState === 'visible' && Date.now() - act < 30e3){ V.dur += 5; dirty = true; } }, 5000);
    /* прокрутка: 25/50/75/100% */
    var sm = 0; addEventListener('scroll', function(){ var h = document.documentElement.scrollHeight - innerHeight; if (h <= 0) return; var p = Math.min(100, Math.round(scrollY / h * 100)); [25, 50, 75, 100].forEach(function(x){ if (p >= x && sm < x){ sm = x; add('s', x); } }); }, { passive:true });
    /* какие блоки увидели — по заголовкам секций */
    if (window.IntersectionObserver){ var seen = {}, io = new IntersectionObserver(function(L){ L.forEach(function(e){ if (!e.isIntersecting) return; var t = (e.target.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60); if (t && !seen[t]){ seen[t] = 1; add('b', t); } io.unobserve(e.target); }); }, { threshold:.6 });
      setTimeout(function(){ $$('main h2, section h2, .sec h2, h2').slice(0, 30).forEach(function(h){ io.observe(h); }); }, 300); }
    setInterval(send, 15000);
    addEventListener('pagehide', send); document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'hidden') send(); });
    setTimeout(send, 2000);
    /* запись «как видео» (rrweb): подгружаем после загрузки страницы, поля ввода скрыты, шлём кусками раз в 5 сек */
    (function(){
      var RU = m[1] + '/r/' + m[2] + '/' + V.vid + '/', buf = [], size = 0, seq = +(V.rs || 0), stop = null;
      var flush = function(end){ if (!buf.length) return; var body = JSON.stringify(buf); buf = []; size = 0; var u = RU + (seq++); V.rs = seq; keep();
        if (end && body.length < 60000 && navigator.sendBeacon){ try { if (navigator.sendBeacon(u, new Blob([body], { type:'text/plain' }))) return; } catch(e){} }
        try { fetch(u, { method:'POST', mode:'no-cors', body:body, keepalive:body.length < 60000, headers:{ 'Content-Type':'text/plain' } }); } catch(e){} };
      var start = function(){ if (!window.rrwebRecord || stop) return;
        stop = rrwebRecord({ emit:function(e){ buf.push(e); try { size += JSON.stringify(e).length; } catch(x){ size += 500; } if (size > 400000) flush(); }, maskAllInputs:true, inlineStylesheet:true, recordCanvas:false, collectFonts:false,
          sampling:{ mousemove:80, scroll:150, input:'last', media:800 }, blockClass:'rr-block' });
        setInterval(function(){ flush(); }, 5000); addEventListener('pagehide', function(){ flush(true); }); document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'hidden') flush(true); }); };
      var load = function(){ var s = document.createElement('script'); s.src = '/rr.js?v=1'; s.async = true; s.onload = start; document.head.appendChild(s); };
      var once = function(){ if (once.d) return; once.d = 1; load(); };
      if (document.readyState === 'complete') setTimeout(once, 300); else { addEventListener('load', function(){ setTimeout(once, 300); }); setTimeout(once, 2500); }
    })();
    return { vid:V.vid, ev:function(c, x){ add(c, x); if (c !== 's' && c !== 'b') soon(); }, now:send };
  })();

  /* ---------- плашка cookie ---------- */
  var ck = $('#ck');
  if (ck && !ls('dm_ck')){ ck.hidden = false; $('#ckOk').onclick = function(){ ls('dm_ck', 1); ck.hidden = true; }; }

  /* ---------- заявка: проверки и защита от ботов ---------- */
  function phoneOk(d){
    if (!/^7[3489]\d{9}$/.test(d)) return false;
    var rest = d.slice(1);
    if (/^(\d)\1+$/.test(rest)) return false;                 /* 9999999999 */
    if (/(\d)\1{6,}/.test(rest)) return false;                /* 7 одинаковых подряд */
    if ('0123456789'.indexOf(rest.slice(3)) > -1 || '9876543210'.indexOf(rest.slice(3)) > -1) return false;
    return true;
  }
  function botLike(f){
    if (f.querySelector('[name=company_site]').value) return 'honeypot';
    if (navigator.webdriver) return 'webdriver';
    if ((Date.now() - T0) / 1000 < (+A.minSeconds || 4)) return 'fast';
    if (!HUMAN) return 'nohuman';
    return '';
  }
  function limitHit(phone){
    var log = (ls('dm_leads') || []).filter(function(x){ return Date.now() - x.t < 864e5; });
    ls('dm_leads', log);
    if (log.some(function(x){ return x.p === phone; })) return 'dup';
    if (log.length >= (+A.maxPerDay || 3)) return 'max';
    return '';
  }
  function form(btnText, lead, title, extra){
    var f = document.createElement('form'); f.className = 'lf'; f.noValidate = true;
    if (!C.to && !C.crm){
      f.innerHTML = '<p class="lf-note">Позвоните — инженер ответит на вопросы и договорится о бесплатном замере.</p><a class="btn wide" href="' + TEL + '" data-goal="lp_call">Позвонить ' + esc(PHONE) + '</a><div class="lf-alt">' + esc(C.hours || '') + '</div>';
      return f;
    }
    f.innerHTML = (lead ? '<p class="lf-note">' + esc(lead) + '</p>' : '') +
      '<input type="tel" name="phone" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" aria-label="Телефон" required>' +
      '<input type="text" name="name" autocomplete="given-name" placeholder="Имя (необязательно)" aria-label="Имя" maxlength="60">' +
      '<input type="text" name="company_site" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label class="cons"><input type="checkbox" name="consent" checked><span>Согласен на <a href="' + esc(C.consent) + '" target="_blank" rel="noopener">обработку персональных данных</a> и принимаю <a href="' + esc(C.privacy) + '" target="_blank" rel="noopener">политику конфиденциальности</a></span></label>' +
      '<button class="btn wide" type="submit">' + esc(btnText) + '</button><div class="lf-msg" role="status"></div>' +
      '<div class="lf-safe">Без спама: один звонок или сообщение с расчётом в выбранный мессенджер. Номер никому не передаём.</div>' + '<div class="lf-alt">или позвоните: <a href="' + TEL + '" data-goal="lp_call">' + esc(PHONE) + '</a></div>';
    var ph = f.phone, msg = $('.lf-msg', f), btn = $('button[type=submit]', f);
    ph.addEventListener('focus', function(){ if (!ph.value) ph.value = '+7 '; goal('lp_form_focus', true); setTimeout(function(){ try { ph.scrollIntoView({ block:'center', behavior:'smooth' }); } catch(e){} }, 300); });
    ph.addEventListener('input', function(){
      var d = ph.value.replace(/\D/g, ''); if (d[0] === '8') d = '7' + d.slice(1); if (d && d[0] !== '7') d = '7' + d; d = d.slice(0, 11);
      var r = '+7'; if (d.length > 1) r += ' (' + d.slice(1, 4); if (d.length >= 4) r += ') ' + d.slice(4, 7); if (d.length >= 7) r += '-' + d.slice(7, 9); if (d.length >= 9) r += '-' + d.slice(9, 11);
      ph.value = r; msg.textContent = '';
    });
    f.consent.addEventListener('change', function(){ if (f.consent.checked) $('.cons', f).classList.remove('need'); });
    f.addEventListener('submit', function(e){
      e.preventDefault(); if (btn.disabled) return; msg.className = 'lf-msg';
      var full = dmG.phone(ph.value); if (full) ph.value = full;   /* автозаполнение без события ввода */
      var d = ph.value.replace(/\D/g, '');
      if (d.length < 11){ msg.textContent = 'Введите номер телефона полностью.'; ph.focus(); return; }
      if (!phoneOk(d)){ msg.textContent = 'Проверьте номер — похоже, в нём ошибка.'; ph.focus(); return; }
      if (!f.consent.checked){ $('.cons', f).classList.add('need'); msg.textContent = 'Отметьте согласие на обработку данных.'; return; }
      goal('lp_form_submit');
      var bot = botLike(f);
      if (bot) goal('lp_bot');   /* подозрение на бота не выбрасываем — отмечаем в заявке, менеджер решит сам */
      var lim = limitHit(d);
      if (lim === 'dup'){ msg.className = 'lf-msg ok'; msg.textContent = 'Мы уже получили вашу заявку — инженер скоро перезвонит.'; return; }
      if (lim === 'max'){ msg.innerHTML = 'Слишком много заявок с этого устройства. Позвоните нам: <a href="' + TEL + '">' + esc(PHONE) + '</a>'; return; }
      msg.className = 'lf-msg wait'; msg.textContent = 'Отправляем…'; btn.disabled = true;
      var ref = ''; try { ref = sessionStorage.getItem('dm_ref') || ''; } catch(e2){}
      var data = Object.assign({ _subject:'Заявка с remont.domilia.ru — ' + title, _template:'table', _captcha:'false', _honey:'',
        'Заявка':title, 'Телефон':ph.value, 'Имя':f.name.value.trim() || '—', 'Страница':location.href, 'Откуда пришёл':ref,
        'Время на сайте':Math.round((Date.now() - T0) / 1000) + ' сек' }, bot ? { 'Проверка':'возможно бот (' + ({ honeypot:'заполнено скрытое поле', webdriver:'автоматический браузер', fast:'слишком быстро', nohuman:'нет движений' })[bot] + ')' } : {}, extra ? extra() : {}, UTM);
      var crm = toCRM(C.crm, data, f);
      var mail = C.to ? Promise.race([fetch('https://formsubmit.co/ajax/' + encodeURIComponent(C.to), { method:'POST', headers:{ 'Content-Type':'application/json', 'Accept':'application/json' }, body:JSON.stringify(data), keepalive:true }).then(function(r){ return r.json(); }).catch(function(){ return {}; }), new Promise(function(res){ setTimeout(function(){ res({}); }, 10000); })]) : Promise.resolve({});
      /* CRM приняла — сразу благодарим; почта (запасной канал) досылается в фоне */
      crm.then(function(okC){ if (okC === 'cancel'){ btn.disabled = false; msg.className = 'lf-msg'; msg.textContent = 'Подтвердите, что вы не робот, — и заявка уйдёт.'; throw 'cancel'; } return okC.ok ? { j:{ success:'true' }, okC:true, review:okC.review, again:okC.again } : mail.then(function(j){ return { j:j, okC:false, err:okC.err }; }); })
        .then(function(x){ var j = x.j;
          if (String(j.success) !== 'true' && !x.okC){ try { console.warn('FormSubmit:', j.message); } catch(e4){} throw { err:x.err, message:(j && j.message) || 'нет ответа' }; }
          /* одна заявка — одна цель: lead — в CRM и без признаков спама, lead_mail — приняла только почта, bot — сохранена на проверку, again — повтор той же заявки */
          var kind = x.review || bot === 'honeypot' || bot === 'webdriver' ? 'bot' : !x.okC ? 'mail' : x.again ? 'again' : 'lead';
          if (kind === 'lead') TRK.ev('L', title); if (TRK.now) TRK.now();
          var log = ls('dm_leads') || []; log.push({ t:Date.now(), p:d }); ls('dm_leads', log);
          try { sessionStorage.setItem('dm_last', JSON.stringify({ title:title, extra:extra ? extra() : null })); } catch(e3){}
          if (kind === 'bot' || kind === 'mail'){ goal(kind === 'bot' ? 'lp_bot_lead' : 'lead_mail'); done(f, true); return; }   /* без страницы «Спасибо»: её открытие тоже считают конверсией */
          if (kind === 'again'){ done(f, false); return; }
          /* цель успевает уйти до перехода. Если Метрика к переходу так и не загрузилась, цели ушли бы в никуда — досылаем их один раз на «Спасибо» */
          var gone = false, go = function(){ if (gone) return; gone = true; try { if (sessionStorage.getItem('dm_goal') !== 'ok') sessionStorage.setItem('dm_goal', C.ym && window['yaCounter' + C.ym] ? 'ok' : 'wait'); } catch(e6){} done(f, false); };
          try { sessionStorage.removeItem('dm_goal'); sessionStorage.setItem('dm_ty', '1'); } catch(e9){}
          try { if (C.ym && window.ym) ym(C.ym, 'reachGoal', 'spasibo'); } catch(e8){}   /* та же цель, что на domilia.ru — по ней учится Директ */
          try { if (C.ym && window.ym) ym(C.ym, 'reachGoal', 'lead', {}, function(){ try { sessionStorage.setItem('dm_goal', 'ok'); } catch(e7){} go(); }); } catch(e5){}
          setTimeout(go, 2500);
        })
        .catch(function(er){ btn.disabled = false; if (er === 'cancel') return; msg.className = 'lf-msg'; msg.innerHTML = (er && er.err === 'offline' ? 'Нет связи, заявка не отправлена. Проверьте интернет и нажмите ещё раз' : 'Не получилось отправить заявку. Нажмите ещё раз') + ' или позвоните: <a href="' + TEL + '">' + esc(PHONE) + '</a>' + (/debug/.test(location.search) ? '<br><small>Причина: ' + esc(er && er.message || er) + '</small>' : ''); });
    });
    return f;
  }
  function done(f, fake){
    if (fake){ f.innerHTML = '<div class="ok"><b>Спасибо!</b><p>Инженер перезвонит вам.</p></div>'; return; }
    location.href = '/spasibo/';
  }

  /* ---------- калькулятор ---------- */
  var body = $('#qzBody');
  if (body && Q.rates){
    var S = { obj:null, flat:null, rooms:null, area:null, kind:null, bath:null, when:null, btype:null, barea:null, bwork:null, bshow:null, binst:null }, started = false, step = 0;
    var KIND = {}; (Q.kinds || []).forEach(function(k){ KIND[k.v] = k.t; });
    var WHEN = { k:'when', q:'Когда хотите начать?', o:(Q.when || []).map(function(x){ return { v:x, t:x }; }) };
    var QOBJ = { k:'obj', q:'Что будем ремонтировать?', cls:'c2', o:(Q.obj || [{ v:'flat', t:'Квартиру целиком' }, { v:'bath', t:'Только санузел' }]).map(function(x){ return { v:x.v, t:x.t, s:x.s, img:x.img }; }) };
    var FLAT = [
      { k:'flat', q:'Какая у вас квартира?', cls:'c2', o:(Q.flat || []).map(function(x){ return { v:x.v, t:x.t, s:x.s, img:x.img }; }) },
      { k:'rooms', q:'Сколько комнат?', hint:'площадь уточним на замере', cls:'c2', o:(Q.rooms || []).map(function(x, i){ return { v:String(i), t:x.t, s:x.s, a:x.a }; }) },
      { k:'kind', q:'Какой ремонт нужен?', o:(Q.kinds || []).map(function(x){ return { v:x.v, t:x.t, s:x.s }; }) },
      { k:'bath', q:'Санузел тоже ремонтируем?', cls:'c2', o:[{ v:'yes', t:'Да, под ключ' }, { v:'no', t:'Нет, только комнаты' }] },
      WHEN ];
    var BATH = [
      { k:'btype', q:'Какой у вас санузел?', cls:'c2', o:[{ v:'sov', t:'Совмещённый', s:'ванна и туалет вместе', a:4.5 }, { v:'vann', t:'Отдельная ванная', a:3.5 }, { v:'both', t:'Ванная + туалет', s:'оба помещения', a:5.5 }, { v:'wc', t:'Только туалет', a:1.5 }] },
      { k:'barea', q:'Какой по размеру?', hint:'на глаз, точно измерим на замере', cls:'c2', o:[{ v:'s', t:'Маленький', s:'до 3 м²', a:2.5 }, { v:'m', t:'Средний', s:'3–5 м²', a:4 }, { v:'l', t:'Большой', s:'5–8 м²', a:6.5 }, { v:'xl', t:'Очень большой', s:'больше 8 м²', a:9 }] },
      { k:'bwork', q:'Что нужно сделать?', o:[{ v:'full', t:'Под ключ', s:'демонтаж, трубы, гидроизоляция, плитка, сантехника' }, { v:'tile', t:'Плитка', s:'демонтаж старой и укладка новой' }, { v:'plumb', t:'Сантехника и трубы', s:'замена труб, установка сантехники' }] },
      { k:'bshow', q:'Ванна или душ?', cls:'c2', o:[{ v:'ванна', t:'Ванна' }, { v:'душевая из плитки', t:'Душевая из плитки', s:'с трапом, без поддона' }, { v:'душевая кабина', t:'Душевая кабина' }, { v:'пока не решили', t:'Пока не решили' }] },
      { k:'binst', q:'Подвесной унитаз (инсталляция) нужен?', cls:'c2', o:[{ v:'да', t:'Да' }, { v:'нет', t:'Нет, обычный' }, { v:'подскажите', t:'Посоветуйте' }] },
      WHEN ];
    /* натяжные потолки — отдельная страница /potolki/ */
    var CEIL = [
      { k:'croom', q:'Где нужен натяжной потолок?', cls:'c2', o:[{ v:'flat', t:'Во всей квартире' }, { v:'room', t:'В одной-двух комнатах' }, { v:'kitchen', t:'На кухне' }, { v:'bath', t:'В ванной или санузле' }] },
      { k:'carea', q:'Какая площадь потолков?', hint:'примерно, точно измерим на замере', cls:'c2', o:[{ v:'s', t:'До 15 м²', a:12 }, { v:'m', t:'15–30 м²', a:22 }, { v:'l', t:'30–60 м²', a:45 }, { v:'xl', t:'Больше 60 м²', a:75 }] },
      { k:'ctype', q:'Какой потолок хотите?', o:[{ v:'std', t:'Матовый, глянцевый или сатин', s:'классический ровный потолок' }, { v:'float', t:'Парящий или с теневым профилем', s:'зазор и подсветка по периметру' }, { v:'lines', t:'Со световыми линиями или треками' }, { v:'multi', t:'Многоуровневый или с фотопечатью' }, { v:'help', t:'Пока не знаю — посоветуйте' }] },
      { k:'clight', q:'Какой свет нужен?', cls:'c2', o:[{ v:'точечные светильники', t:'Точечные светильники' }, { v:'люстра', t:'Люстра' }, { v:'световые линии или треки', t:'Линии или треки' }, { v:'посоветуйте', t:'Посоветуйте' }] },
      WHEN ];
    if (C.page === 'ceil') S.obj = 'ceil';
    var steps = function(){ return S.obj === 'ceil' ? CEIL : [QOBJ].concat(S.obj === 'bath' ? BATH : S.obj === 'flat' ? FLAT : []); };
    var total = function(){ return S.obj === 'ceil' ? CEIL.length : S.obj === 'bath' ? BATH.length + 1 : S.obj === 'flat' ? FLAT.length + 1 : 6; };
    var bar = $('#qzBar'), stepT = $('#qzStep');
    var price = function(){
      var sp = Q.spread || [.9, 1.12];
      if (S.obj === 'ceil'){ if (S.ctype !== 'std') return null; var wc = (+Q.ceilRate || 600) * (S.cA || 20); return { lo:wc, hi:wc * 1.3, weeks:1 }; }
      if (S.obj === 'bath'){
        if (S.bwork !== 'full') return null;
        var ar = S.barea ? S.barea : 4, w = (+Q.bathRate || 43000) * ar; if (ar >= 3) w = Math.max(w, +Q.bathMin || 0);
        return { lo:w * sp[0], hi:w * sp[1], weeks:ar > 6 ? 4 : 3 };
      }
      var r = Q.rates[S.kind] || 0, w2 = r * S.area * (S.flat === 'old' ? (+Q.oldFlat || 1) : 1) + (S.bath === 'yes' ? (+(Q.bath || {})[S.kind] || 0) : 0);
      var dd = (Q.days || {})[S.kind] || [38, .7];
      return { lo:w2 * sp[0], hi:w2 * sp[1], weeks:Math.max(3, Math.round((dd[0] + dd[1] * S.area) / 7)) };
    };
    var weeksText = function(w){ var m = w % 100, l = w % 10; if (m > 10 && m < 20) return w + ' недель'; if (l === 1) return w + ' неделя'; if (l > 1 && l < 5) return w + ' недели'; return w + ' недель'; };
    /* квиз-переписка с менеджером */
    var MGR = Q.manager || 'Станислав', box = body.closest('.qz'), qh = $('.qz-h', box);
    if (qh) qh.innerHTML = '<div class="mg"><i class="mg-a">' + (Q.managerPhoto ? '<img src="' + esc(Q.managerPhoto) + '" srcset="' + esc(Q.managerPhoto) + ' 1x, ' + esc(Q.managerPhoto2 || Q.managerPhoto) + ' 2x" alt="' + esc(MGR) + '" width="40" height="40">' : esc(MGR.charAt(0))) + '</i><div><b>' + esc(MGR) + '</b><small>менеджер Домилии · расчёт стоимости</small></div></div><span id="qzStep">Вопрос 1 из 6</span>';
    stepT = $('#qzStep');
    body.innerHTML = '<div class="ch" id="chLog"></div><div class="ch-o" id="chOpt"></div>';
    var chLog = $('#chLog'), opt = $('#chOpt'), busy = false;
    var POP = C.page === 's' || C.page === 'bath', MOB = function(){ return POP || innerWidth < 760; }, isApp = false;   /* на странице S квиз всегда открывается окном по кнопке */
    var cls = document.createElement('button'); cls.type = 'button'; cls.className = 'qz-x'; cls.setAttribute('aria-label', 'Свернуть'); cls.textContent = '✕'; if (qh) qh.appendChild(cls);
    var toEnd = function(){ chLog.scrollTop = chLog.scrollHeight; }, scroll = function(){ toEnd(); requestAnimationFrame(toEnd); setTimeout(toEnd, 80); setTimeout(toEnd, 350); };
    if (window.ResizeObserver) new ResizeObserver(toEnd).observe(chLog);
    var openApp = function(){ if (isApp) return; isApp = true; box.classList.add('app'); document.documentElement.classList.add('qz-lock'); try { history.pushState({ qz:1 }, ''); } catch(e){} scroll(); goal('lp_quiz_app', true); };
    var closeApp = function(fromHist){ if (!isApp) return; isApp = false; box.classList.remove('app'); document.documentElement.classList.remove('qz-lock'); if (!fromHist){ try { if (history.state && history.state.qz) history.back(); } catch(e){} } box.scrollIntoView({ block:'start' }); };
    cls.onclick = function(){ closeApp(); };
    addEventListener('popstate', function(){ closeApp(true); });
    addEventListener('resize', scroll);
    $$('a[href$="#calc"]').forEach(function(l){ l.addEventListener('click', function(e){ if (MOB()){ e.preventDefault(); openApp(); } }); });
    var say = function(html, c){ var d = document.createElement('div'); d.className = 'cm ' + (c || 'm'); d.innerHTML = html; chLog.appendChild(d); scroll(); return d; };
    var typing = function(ms, then){ var t = say('<span class="dots"><i></i><i></i><i></i></span>', 'm ty'); setTimeout(function(){ t.remove(); then(); }, ms); };
    var REACT = {
      obj:{ flat:'Отлично, посчитаем ремонт квартиры.', bath:'Санузлы — наша сильная сторона. Пара вопросов про него.' },
      flat:{ 'new':'Новостройка — отлично, сделаем всё с нуля.', 'old':'Понял, вторичка — уберём старое и сделаем как новое.' },
      kind:{ cap:'Под ключ — самый частый выбор: всё сделаем сами, от черновых работ до уборки.', design:'По дизайн-проекту — красиво получится. Дизайн-проект при таком ремонте в подарок' },
      bath:{ yes:'Хорошо, санузел тоже возьмём — с гидроизоляцией и гарантией.', no:'Понял, только комнаты.' },
      bwork:{ full:'Под ключ — правильно: гидроизоляция и трубы меняем сразу, чтобы потом не переделывать.', tile:'Понял, плитка.', plumb:'Понял, сантехника и трубы.' },
      croom:{ flat:'Отлично, сделаем всю квартиру за один выезд.', bath:'В ванной ставим влагостойкое полотно — не боится пара и протечек сверху.' },
      ctype:{ 'float':'Парящий — красиво смотрится, особенно с подсветкой.', lines:'Световые линии — современно, свет ровный по всей комнате.', help:'Хорошо, замерщик привезёт образцы и подскажет.' },
      bshow:{ 'душевая из плитки':'Душевая из плитки — красиво и удобно, делаем с правильным уклоном к трапу.' }
    };
    var opts = function(st){
      var h = '<div class="opts ' + (st.cls || '') + '">';
      st.o.forEach(function(o, i){
        if (o.img) h += '<button type="button" class="opt ph" data-i="' + i + '"><img src="' + esc(o.img) + '" alt=""><span>' + esc(o.t) + (o.s ? '<small>' + esc(o.s) + '</small>' : '') + '</span></button>';
        else h += '<button type="button" class="opt" data-i="' + i + '"><span>' + esc(o.t) + (o.s ? '<small>' + esc(o.s) + '</small>' : '') + '</span></button>';
      });
      return h + '</div>';
    };
    var ask = function(){
      var L = steps(), st = L[step]; stepT.textContent = 'Вопрос ' + (step + 1) + ' из ' + total(); bar.style.width = (step / total() * 100) + '%';
      opt.innerHTML = '';
      typing(step ? 550 : 450, function(){
        say(esc(st.q) + (st.hint ? '<small>' + esc(st.hint) + '</small>' : ''));
        opt.innerHTML = opts(st) + (step ? '<button type="button" class="qz-back">← Назад</button>' : '');
        $$('.opt', opt).forEach(function(b){ b.onclick = function(){ pick(st, st.o[+b.dataset.i]); }; });
        var bk = $('.qz-back', opt); if (bk) bk.onclick = back;
        scroll();
        if (!isApp && innerWidth < 980 && started){ var rr = opt.getBoundingClientRect(); if (rr.bottom > innerHeight) opt.scrollIntoView({ behavior:'smooth', block:'end' }); }
      });
    };
    var back = function(){ if (busy || !step) return; step--; var L = $$('.cm', chLog), k = L.length - 1; while (k >= 0 && !L[k].classList.contains('u')) k--; L.slice(Math.max(0, k)).forEach(function(x){ x.remove(); }); var L2 = $$('.cm.m', chLog); if (L2.length) L2[L2.length - 1].remove(); ask(); };
    var pick = function(st, o){
      if (busy) return; busy = true;
      if (!started){ started = true; goal('lp_quiz_start'); }
      if (MOB()) openApp();
      TRK.ev('q', step + '|' + st.k + '|' + o.t);
      S[st.k] = o.v; if (st.k === 'rooms') S.area = o.a; if (st.k === 'carea') S.cA = o.a; if (st.k === 'btype' && o.v === 'wc') S.barea = 1.5; if (st.k === 'barea') S.barea = S.btype === 'wc' ? Math.min(o.a, 2.5) : o.a;
      opt.innerHTML = ''; say(esc(o.t), 'u');
      var r = (REACT[st.k] || {})[o.v] || (st.k === 'rooms' ? 'Понял, ' + o.t.toLowerCase() + '.' : st.k === 'when' ? 'Записал.' : '');
      step++;
      var next = function(){ busy = false; if (step < steps().length) ask(); else qzCalc(); };
      if (r) typing(550, function(){ say(esc(r)); next(); }); else next();
    };
    var qzCalc = function(){
      stepT.textContent = 'Считаем…'; bar.style.width = '88%';
      typing(400, function(){ say('Секунду, считаю стоимость…'); typing(1400, result); });
    };
    var resultCeil = function(){
      var p = price(), how = 'Звонок', ct = (CEIL[2].o.filter(function(x){ return x.v === S.ctype; })[0] || {}).t || '', cr = (CEIL[0].o.filter(function(x){ return x.v === S.croom; })[0] || {}).t || '', ca = (CEIL[1].o.filter(function(x){ return x.v === S.carea; })[0] || {}).t || '';
      stepT.textContent = 'Последний шаг'; bar.style.width = '94%';
      say('<b>Расчёт готов ✓</b><small>' + esc('Потолок: ' + ct.toLowerCase() + ' · ' + ca + ' · ' + cr.toLowerCase()) + '</small>');
      typing(650, function(){
        say('Куда отправить стоимость? Оставьте номер — назову цену и запишу на бесплатный замер: замерщик приедет с образцами полотен.');
        opt.innerHTML = '<div class="qz-how">' + ['Звонок', 'MAX', 'WhatsApp'].map(function(c, i){ return '<button type="button" class="' + (i ? '' : 'on') + '">' + c + '</button>'; }).join('') + '</div>' + (Q.giftCeil ? '<div class="qz-gift">' + esc(Q.giftCeil) + '</div>' : '');
        $$('.qz-how button', opt).forEach(function(b){ b.onclick = function(){ how = b.textContent; $$('.qz-how button', opt).forEach(function(x){ x.classList.toggle('on', x === b); }); }; });
        opt.appendChild(form('Узнать стоимость', '', 'Натяжные потолки (квиз)', function(){
          return { 'Услуга':'натяжные потолки', 'Где':cr, 'Площадь':ca, 'Потолок':ct, 'Свет':S.clight, 'Когда начать':S.when, 'Как связаться':how, 'Расчёт':p ? money(p.lo) + ' – ' + money(p.hi) + ' ₽ (без светильников)' : 'посчитаем на замере' };
        }));
        scroll(); var ph = $('input[type=tel]', opt); if (ph && innerWidth > 980) ph.focus();
      });
    };
    var result = function(){
      goal('lp_quiz_done');
      if (S.obj === 'ceil') return resultCeil();
      var p = price(), how = 'Звонок', bathOnly = S.obj === 'bath', gift = !bathOnly && (S.kind === 'design' || S.kind === 'cap'), giftT = bathOnly ? (Q.giftBath || '') : gift ? (Q.giftText || '') : (Q.giftAll || '');
      stepT.textContent = 'Последний шаг'; bar.style.width = '94%';
      var flat = S.flat === 'old' ? 'вторичка' : 'новостройка', room = (Q.rooms[+S.rooms] || {}).t || '', bt = (BATH[0].o.filter(function(x){ return x.v === S.btype; })[0] || {}).t || '', bw = (BATH[2].o.filter(function(x){ return x.v === S.bwork; })[0] || {}).t || '';
      var line = bathOnly ? 'Санузел: ' + bt.toLowerCase() + ' · ' + bw.toLowerCase() + ' · ' + S.bshow : 'Ремонт: ' + (KIND[S.kind] || '').toLowerCase() + ' · ' + room.toLowerCase() + ' · ' + flat + (S.bath === 'yes' ? ' · с санузлом' : '');
      say('<b>Расчёт готов ✓</b><small>' + esc(line) + '</small>');
      typing(650, function(){
        say(p ? 'Куда отправить стоимость и подробную смету? Оставьте номер — покажу цену сразу, а смету пришлю удобным способом.' : 'Такие работы считаю по фото и размерам — оставьте номер, пришлю стоимость в течение часа в рабочее время.');
        opt.innerHTML = '<div class="qz-how">' + ['Звонок', 'MAX', 'WhatsApp'].map(function(c, i){ return '<button type="button" class="' + (i ? '' : 'on') + '">' + c + '</button>'; }).join('') + '</div>' + (giftT ? '<div class="qz-gift">' + esc(giftT) + '</div>' : '');
        $$('.qz-how button', opt).forEach(function(b){ b.onclick = function(){ how = b.textContent; $$('.qz-how button', opt).forEach(function(x){ x.classList.toggle('on', x === b); }); }; });
        opt.appendChild(form(p ? (Q.btn || 'Узнать стоимость') : 'Получить расчёт', '', bathOnly ? 'Расчёт санузла (квиз)' : 'Расчёт стоимости (квиз)', function(){
          var d = bathOnly ? { 'Что ремонтируем':'только санузел', 'Санузел':bt, 'Площадь':S.barea + ' м² (примерно)', 'Работы':bw, 'Ванна или душ':S.bshow, 'Инсталляция':S.binst } : { 'Квартира':flat, 'Комнаты':room + ' (~' + S.area + ' м²)', 'Ремонт':KIND[S.kind], 'Санузел':S.bath === 'yes' ? 'да' : 'нет' };
          d['Когда начать'] = S.when; d['Как связаться'] = how; d['Расчёт'] = p ? money(p.lo) + ' – ' + money(p.hi) + ' ₽' : 'пришлём после фото и размеров'; if (p) d['Срок'] = 'около ' + weeksText(p.weeks); return d;
        }));
        scroll(); var ph = $('input[type=tel]', opt); if (ph && innerWidth > 980) ph.focus();
      });
    };
    $$('[data-kind]').forEach(function(a){ a.addEventListener('click', function(){ S.kind = a.dataset.kind; goal('lp_price_click'); }); });
    /* первый вопрос на первом экране: нажал вариант — открылся квиз с уже выбранным ответом */
    var Q1 = null;
    var q1run = function(){ if (!Q1) return; var L = steps(), st = L[step]; if (!st || !$$('.opt', opt).length) return; var v = Q1.shift(); if (!v){ Q1 = null; return; }
      var o = st.o.filter(function(x){ return x.v === v; })[0]; if (!o){ Q1 = null; return; } pick(st, o); if (!Q1.length) Q1 = null; };
    var ask0 = ask; ask = function(){ ask0(); if (Q1) var t = setInterval(function(){ if ($$('.opt', opt).length){ clearInterval(t); q1run(); } else if (!Q1) clearInterval(t); }, 120); };
    $$('[data-q1]').forEach(function(b){ b.addEventListener('click', function(){ var L = b.dataset.q1.split(':'); Q1 = L; if (!started){ started = true; goal('lp_quiz_start'); } openApp(); if (!isApp){ box.scrollIntoView({ behavior:'smooth', block:'start' }); } if ($$('.opt', opt).length && !busy) q1run(); }); });
    var BATHLP = /[?&]kv=bath\b/.test(location.search) || C.page === 'bath';   /* реклама «ремонт ванной» сразу ведёт в ветку санузла */
    if (BATHLP){ S.obj = 'bath'; step = 1; }
    say('Здравствуйте! Я ' + esc(MGR) + ', менеджер Домилии');
    setTimeout(function(){ typing(500, function(){ say(S.obj === 'ceil' ? 'Посчитаю стоимость натяжного потолка — 5 коротких вопросов, займёт минуту.' : BATHLP ? 'Посчитаю стоимость ремонта ванной или санузла — несколько коротких вопросов, займёт минуту.' : 'Посчитаю стоимость ремонта — несколько коротких вопросов, займёт минуту.'); ask(); }); }, 250);
  }

  /* ---------- вариант C: формы по data-lf и открытый калькулятор ---------- */
  var ncCalc = null;
  var ncR = $('#ncR');
  if (ncR && Q.rates){
    var KN = { cosm:'Косметический', cap:'Под ключ', design:'Дизайнерский' }, INC = { cosm:'Шпаклёвка и покраска стен, обои, напольные покрытия, замена дверей и сантехприборов.', cap:'Демонтаж, электрика и сантехника, стяжка и выравнивание стен, плитка, чистовая отделка, двери, уборка.', design:'Всё, что входит в ремонт под ключ, плюс работа по дизайн-проекту и авторский надзор.' };
    var calcNow = function(){
      var area = +ncR.value, flat = ($('input[name=flat]:checked') || {}).value || 'new', kind = ($('input[name=kind]:checked') || {}).value || 'cap';
      var rate = Q.rates[kind] || Q.rates.cap, k = flat === 'old' ? (Q.oldFlat || 1) : 1, sp = Q.spread || [0.9, 1.12], base = rate * area * k;
      var dd = (Q.days || {})[kind] || [40, 0.7], days = dd[0] + dd[1] * area, w1 = Math.max(2, Math.round(days * 0.9 / 7)), w2 = Math.round(days * 1.15 / 7);
      $('#ncA').textContent = area; $('#ncSum').textContent = money(base * sp[0]) + '\u00a0– ' + money(base * sp[1]) + '\u00a0₽';
      $('#ncD').textContent = 'Срок: ' + w1 + '–' + w2 + ' недель'; $('#ncI').textContent = INC[kind] || '';
      ncCalc = { 'Квартира':flat === 'old' ? 'Вторичное жильё' : 'Новостройка', 'Ремонт':KN[kind], 'Площадь':area + ' м²', 'Расчёт на сайте':money(base * sp[0]) + ' – ' + money(base * sp[1]) + ' ₽' };
    };
    var touched = function(){ goal('lp_quiz_start', true); };
    ncR.addEventListener('input', function(){ calcNow(); touched(); });
    $$('.nc-calc input[type=radio]').forEach(function(x){ x.addEventListener('change', function(){ calcNow(); touched(); }); });
    calcNow();
  }
  $$('[data-lf]').forEach(function(el){ var isC = el.getAttribute('data-calc'); el.innerHTML = ''; el.appendChild(form(el.getAttribute('data-lf'), '', el.getAttribute('data-lt') || 'Бесплатный замер', isC ? function(){ return ncCalc || {}; } : null)); });

  /* форма записи на замер внизу */
  var fin = $('#finForm');
  if (fin){ fin.innerHTML = ''; fin.appendChild(form(C.finalBtn || 'Жду звонка', '', 'Бесплатный замер')); }

  /* ---------- видео-знакомство (вариант B): по нажатию, со звуком ---------- */
  var vidEl = $('#vbVid'), vidBtn = $('.vb2-play');
  if (vidEl && vidBtn){ vidBtn.onclick = function(){ vidBtn.hidden = true; vidEl.controls = true; vidEl.preload = 'auto'; try { var pr = vidEl.play(); if (pr && pr.catch) pr.catch(function(){}); } catch(e){} }; vidEl.addEventListener('play', function(){ vidBtn.hidden = true; goal('lp_video', true); }); }

  /* ---------- окно объекта ---------- */
  var OBJ = C.objects || [];
  $$('#objList .ob').forEach(function(b){ b.onclick = function(){ var p = OBJ[+b.dataset.o]; if (p) openObj(p); }; });
  function openObj(p){
    goal('lp_object');
    var k = 0, w = document.createElement('div'); w.className = 'om'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = '<div class="om-in"><button type="button" class="om-x" aria-label="Закрыть">×</button>' +
      '<div class="om-ph"><img alt=""><button type="button" class="om-a l" aria-label="Предыдущее фото">‹</button><button type="button" class="om-a r" aria-label="Следующее фото">›</button><span class="om-c"></span>' + (p.demo ? '<i class="ob-demo">пример</i>' : '') + '</div>' +
      '<div class="om-b"><small>' + esc(p.type) + (p.district ? ' · ' + esc(p.district) : '') + '</small><h3>' + esc(p.title) + '</h3>' +
      '<div class="chips">' + (p.area ? '<span>' + esc(p.area) + ' м²</span>' : '') + (p.days ? '<span>' + esc(p.days) + ' дней</span>' : '') + (p.year ? '<span>' + esc(p.year) + '</span>' : '') + '</div>' +
      (p.task ? '<p class="om-t"><b>Задача.</b> ' + esc(p.task) + '</p>' : '') +
      ((p.done || []).length ? '<ul class="om-d">' + p.done.map(function(d){ return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '') +
      (p.price ? '<div class="om-p"><span>Стоимость работ</span><strong>' + esc(p.price) + '</strong></div>' : '') +
      '<a class="btn wide" href="#final" data-goal="lp_object_cta">' + esc(C.objBtn || 'Хочу такой же ремонт') + '</a></div></div>';
    document.body.appendChild(w); document.documentElement.style.overflow = 'hidden';
    var im = $('.om-ph img', w), cnt = $('.om-c', w), n = p.photos.length;
    function show(){ im.src = p.photos[k]; im.alt = p.title + ' — фото ' + (k + 1); cnt.textContent = (k + 1) + ' / ' + n; }
    function close(){ w.remove(); document.documentElement.style.overflow = ''; removeEventListener('keydown', key); }
    function key(e){ if (e.key === 'Escape') close(); if (e.key === 'ArrowRight'){ k = (k + 1) % n; show(); } if (e.key === 'ArrowLeft'){ k = (k - 1 + n) % n; show(); } }
    $('.om-x', w).onclick = close; w.onclick = function(e){ if (e.target === w) close(); };
    $('.om-a.l', w).onclick = function(){ k = (k - 1 + n) % n; show(); };
    $('.om-a.r', w).onclick = function(){ k = (k + 1) % n; show(); };
    var sx = 0; im.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; }, { passive:true });
    im.addEventListener('touchend', function(e){ var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40){ k = (k + (dx < 0 ? 1 : -1) + n) % n; show(); } }, { passive:true });
    if (n < 2){ $('.om-a.l', w).hidden = true; $('.om-a.r', w).hidden = true; }
    $('.btn', w).addEventListener('click', close);
    addEventListener('keydown', key); show();
  }

  /* ---------- ролик ---------- */
  var vid = $('#vid'), vp = $('#vidPlay');
  if (vid && vp) vp.onclick = function(){ vid.src = vid.dataset.src; vid.controls = true; vid.play(); vp.remove(); goal('lp_video'); };

  /* ---------- нижняя панель на телефоне ---------- */
  var mbar = $('#mbar'), calc = $('#calc'), finEl = $('#final');
  if (mbar){
    var onScroll = function(){
      var h = innerHeight, inCalc = false, inFin = false;
      if (calc){ var r = calc.getBoundingClientRect(); inCalc = r.top < h * .7 && r.bottom > h * .3; }
      if (finEl){ var f = finEl.getBoundingClientRect(); inFin = f.top < h * .8 && f.bottom > 0; }
      mbar.classList.toggle('on', scrollY > 500 && !inCalc && !inFin);
    };
    addEventListener('scroll', onScroll, { passive:true }); onScroll();
  }

  /* ---------- страница «Спасибо» ---------- */
  if (C.page === 'thanks'){
    try { if (sessionStorage.getItem('dm_ty') === '1'){ sessionStorage.removeItem('dm_ty'); goal('lp_thanks'); } } catch(e){}   /* один раз и только после подтверждённой заявки */
    /* Метрика не подтвердила цель «Заявка» до перехода — досылаем один раз здесь */
    try { if (sessionStorage.getItem('dm_goal') === 'wait'){ sessionStorage.setItem('dm_goal', 'ok'); setTimeout(function(){ try { window.ym && ym(C.ym, 'reachGoal', 'lead'); window.ym && ym(C.ym, 'reachGoal', 'spasibo'); } catch(e){} }, 800); } } catch(e){}
    try {
      var last = JSON.parse(sessionStorage.getItem('dm_last') || 'null'), sum = $('#sum');
      if (last && last.extra && sum){
        sum.innerHTML = '<b>Ваш расчёт</b>' + Object.keys(last.extra).map(function(k){ return '<span><i>' + esc(k) + '</i>' + esc(last.extra[k]) + '</span>'; }).join('');
        sum.hidden = false;
      }
    } catch(e){}
    /* запись на замер: клиент сам выбирает день и время — уходит в его заявку в CRM */
    try {
      var lg = ls('dm_leads') || [], lastL = lg[lg.length - 1], box = $('#slot');
      if (box && C.crm && lastL && lastL.p && Date.now() - lastL.t < 864e5){
        var now = new Date(), ekbH = (now.getUTCHours() + 5) % 24, days = [], SL = ['10:00–12:00', '13:00–15:00', '16:00–18:00', '18:00–20:00'], pick = { d:null, s:null };
        for (var i = (ekbH < 14 ? 0 : 1); days.length < 3; i++){ var dd = new Date(Date.now() + 5 * 36e5 + i * 864e5); days.push({ iso:dd.toISOString().slice(0, 10), t:(i === 0 ? 'Сегодня' : i === 1 ? 'Завтра' : dd.toLocaleDateString('ru-RU', { weekday:'long', timeZone:'UTC' })), s:dd.toLocaleDateString('ru-RU', { day:'numeric', month:'long', timeZone:'UTC' }) }); }
        box.innerHTML = '<b class="t">Выберите удобное время замера</b><p>Инженер приедет бесплатно, всё измерит и ответит на вопросы. ' + esc(((C.quiz || {}).manager) || 'Менеджер') + ' позвонит подтвердить.</p>' +
          '<div class="sl-d">' + days.map(function(d, k){ return '<button type="button" data-d="' + d.iso + '"' + (k ? '' : ' class="on"') + '><b>' + esc(d.t) + '</b><small>' + esc(d.s) + '</small></button>'; }).join('') + '</div>' +
          '<div class="sl-s">' + SL.map(function(x){ return '<button type="button" data-s="' + x + '">' + x + '</button>'; }).join('') + '</div>' +
          '<button type="button" class="btn wide sl-go" disabled>Записаться на замер</button><small class="sl-n">Не подходит ни одно время? Просто дождитесь звонка — договоримся.</small>';
        pick.d = days[0].iso; box.hidden = false;
        var go = $('.sl-go', box);
        box.addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return;
          if (b.dataset.d){ pick.d = b.dataset.d; $$('.sl-d button', box).forEach(function(x){ x.classList.toggle('on', x === b); }); }
          else if (b.dataset.s){ pick.s = b.dataset.s; $$('.sl-s button', box).forEach(function(x){ x.classList.toggle('on', x === b); }); }
          go.disabled = !(pick.d && pick.s);
          if (b === go && pick.d && pick.s){ go.disabled = true; go.textContent = 'Записываем…';
            var fd = new URLSearchParams({ phone:lastL.p, day:pick.d, slot:pick.s });
            fetch(C.crm + '/slot', { method:'POST', body:fd, keepalive:true }).then(function(r){ return r.json().then(function(j){ if (!r.ok || !j.ok) throw 0; }); }).then(function(){
              goal('lp_slot'); var dt = days.filter(function(x){ return x.iso === pick.d; })[0];
              box.innerHTML = '<b class="t">Вы записаны на замер ✓</b><p><b>' + esc(dt.t + ', ' + dt.s + ', ' + pick.s) + '</b>. ' + esc(((C.quiz || {}).manager) || 'Менеджер') + ' позвонит, чтобы подтвердить адрес и время.</p>'; }).catch(function(){ go.disabled = false; go.textContent = 'Записаться на замер'; var er = $('.sl-n', box); if (er) er.innerHTML = 'Время не записалось. Нажмите ещё раз или позвоните: <a href="' + TEL + '">' + esc(PHONE) + '</a>. Сама заявка принята.'; }); } });
      }
    } catch(e){}
  }
  if (C.page === '404') goal('lp_404');

  /* ---------- плавное появление блоков ---------- */
  if ('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin:'0px 0px -8% 0px' });
    $$('.rv').forEach(function(e){ io.observe(e); });
  } else $$('.rv').forEach(function(e){ e.classList.add('in'); });
})();
