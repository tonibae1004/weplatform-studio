/* 앱 진입 — 로그인, 네비게이션, 모듈 초기화 */
(() => {
  // 사내 직원용 계정: 비밀번호는 저장하지 않고 PBKDF2-SHA256 해시만 둔다 (공개 저장소)
  // 비밀번호 바꾸기: node tools/set-password.js 실행 후 commit · push
  const ACCOUNTS = { "weplatform01": { salt: 'c465544b6f9b535159f4b9fec3288b30', hash: 'f8110e1900ddfd83a1941dfffda9a43b95d729dc1bf2afe7c322fb0e98407f22', iter: 310000 } };
  const hex = (buf) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const unhex = (h) => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  async function checkPw(id, pw) {
    const a = Object.prototype.hasOwnProperty.call(ACCOUNTS, id) ? ACCOUNTS[id] : null;
    if (!a || !pw || !(window.crypto && crypto.subtle)) return false;
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(a.salt), iterations: a.iter }, key, 256);
    return hex(bits) === a.hash;
  }
  let booted = false;

  function showApp() {
    $('#login-screen').classList.add('hidden'); $('#app').classList.remove('hidden');
    if (booted) return; booted = true;
    ImageGen.init(); VideoGen.init(); Library.init(); Blog.init(); Admin.init();
  }
  function nav(page) {
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
    document.dispatchEvent(new CustomEvent('page:changed', { detail: page }));
    location.hash = page;
  }

  $('#login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const id = $('#login-id').value.trim(), pw = $('#login-pw').value;
    if (await checkPw(id, pw)) {
      sessionStorage.setItem('wp.session', id); sessionStorage.setItem('wp.loginAt', Date.now());
      $('#user-label').textContent = id; $('#login-error').textContent = ''; showApp(); nav(location.hash.replace('#', '') || 'image');
    } else { $('#login-error').textContent = '아이디 또는 비밀번호가 올바르지 않습니다.'; $('#login-pw').value = ''; $('#login-pw').focus(); }
  });
  $('#logout-btn').onclick = () => { sessionStorage.removeItem('wp.session'); VideoGen.stop(); location.hash = ''; location.reload(); };
  $$('.nav-item').forEach(b => b.onclick = () => nav(b.dataset.page));

  const s = sessionStorage.getItem('wp.session');
  if (s && Object.prototype.hasOwnProperty.call(ACCOUNTS, s)) { $('#user-label').textContent = s; showApp(); nav(location.hash.replace('#', '') || 'image'); }
  else $('#login-id').focus();
})();
