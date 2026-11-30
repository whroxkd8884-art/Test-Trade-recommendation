const crypto = require('crypto');
const DAYS = 30;

function sign(name) {
  const exp = Date.now() + DAYS * 864e5;
  const payload = name + '.' + exp;
  const sig = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(payload).digest('hex');
  return payload + '.' + sig;
}

// 요청의 Authorization 헤더를 검사해 로그인한 작성자 이름(b 또는 j)을 돌려줍니다. 실패하면 null.
function verify(req) {
  const h = req.headers.authorization || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const parts = t.split('.');
  if (parts.length !== 3) return null;
  const [name, exp, sig] = parts;
  if (name !== 'b' && name !== 'j') return null;
  if (!(Date.now() < Number(exp))) return null;
  const want = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(name + '.' + exp).digest('hex');
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  return name;
}

module.exports = { sign, verify };
