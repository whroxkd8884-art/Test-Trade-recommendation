const { verify } = require('../lib/auth');
const OWN = 'whroxkd8884-art', REPO = 'Test-Trade-recommendation', BR = 'main';

// Vercel 함수 요청 본문은 약 4.5MB까지이므로 이미지는 3MB 이하로 제한합니다.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const me = verify(req);
  if (!me) return res.status(401).end();
  const { name, b64 } = req.body || {};
  if (typeof name !== 'string' || !/^[a-z0-9.]{3,40}$/i.test(name) || typeof b64 !== 'string' || b64.length > 4.2e6) return res.status(400).end();
  const r = await fetch(`https://api.github.com/repos/${OWN}/${REPO}/contents/img/${name}`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer ' + process.env.GH_TOKEN, Accept: 'application/vnd.github+json' },
    body: JSON.stringify({ message: `${me} image ${name}`, content: b64, branch: BR }),
  });
  if (!r.ok) return res.status(502).end();
  res.json({ id: name });
};
