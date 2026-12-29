// 사내 로그인 계정 설정: 아이디와 새 비밀번호를 입력하면 js/app.js의 ACCOUNTS에 해시만 저장한다.
// 비밀번호 자체는 어디에도 저장하지 않는다 (공개 저장소라 코드에는 해시만 남는다).
//   사용법: node tools/set-password.js      → 아이디 · 비밀번호(화면에 안 보임) · 확인 입력
//   그다음: git commit -am "로그인 비밀번호 변경" && git push   (GitHub Pages에 몇 분 뒤 반영)
// 비밀번호는 12자 이상, 다른 서비스와 겹치지 않게 정한다.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

const ITER = 310000;               // PBKDF2-SHA256 반복 횟수 (브라우저 로그인 시 1초 안쪽)
const APP = path.join(__dirname, '..', 'js', 'app.js');

function ask(q, hidden) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => { if (s.includes(q)) rl.output.write(s); };
    rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(a); });
  });
}

(async () => {
  const id = (await ask('아이디: ')).trim();
  if (!/^[A-Za-z0-9._-]{3,40}$/.test(id)) { console.error('아이디는 영문·숫자 3~40자로 입력해 주세요.'); process.exit(1); }
  const pw = await ask('새 비밀번호 (12자 이상, 화면에 안 보임): ', true);
  if (pw.length < 12) { console.error('비밀번호는 12자 이상으로 정해 주세요.'); process.exit(1); }
  const pw2 = await ask('새 비밀번호 확인: ', true);
  if (pw !== pw2) { console.error('두 번 입력한 비밀번호가 다릅니다.'); process.exit(1); }
  const salt = crypto.randomBytes(16);
  const hash = crypto.pbkdf2Sync(pw, salt, ITER, 32, 'sha256');
  const entry = `{ ${JSON.stringify(id)}: { salt: '${salt.toString('hex')}', hash: '${hash.toString('hex')}', iter: ${ITER} } }`;
  let src = fs.readFileSync(APP, 'utf8');
  const re = /const ACCOUNTS = \{[^\n]*\};/;
  if (!re.test(src)) { console.error('js/app.js에서 ACCOUNTS 줄을 찾지 못했습니다.'); process.exit(1); }
  src = src.replace(re, `const ACCOUNTS = ${entry};`);
  fs.writeFileSync(APP, src);
  console.log(`저장했습니다: 아이디 ${id} (기존 계정은 이 계정으로 바뀝니다). 이제 git commit · push 하면 반영됩니다.`);
})();
