const crypto = require('crypto');
const { sign } = require('../lib/auth');

// 비밀번호는 Vercel 환경변수(PW_B, PW_J)에만 있고 코드에는 없습니다.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const { name, pw } = req.body || {};
  if (name !== 'b' && name !== 'j') return res.status(401).json({ error: 'bad' });
  const real = name === 'b' ? process.env.PW_B : process.env.PW_J;
  if (!real || typeof pw !== 'string') return res.status(401).json({ error: 'bad' });
  const a = Buffer.from(pw), b = Buffer.from(real);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: 'bad' });
  res.json({ token: sign(name) });
};
