const { verify } = require('../lib/auth');
const OWN = 'whroxkd8884-art', REPO = 'Test-Trade-recommendation', BR = 'main';

const gh = (p, o = {}) => fetch(`https://api.github.com/repos/${OWN}/${REPO}/contents/${p}`, {
  ...o,
  headers: { Authorization: 'Bearer ' + process.env.GH_TOKEN, Accept: 'application/vnd.github+json', ...(o.headers || {}) },
});
const canRead = (cp, me) => cp.startsWith('posts/') || (!!me && cp === 'data/users/' + me);
const canWrite = (cp, me) => !!me && (cp === 'posts/' + me + '/items' || cp === 'data/users/' + me);

module.exports = async (req, res) => {
  const me = verify(req);

  if (req.method === 'GET') {
    const cp = String(req.query.cp || '');
    if (!/^[a-z0-9/]+$/.test(cp)) return res.status(400).end();
    if (!canRead(cp, me)) return res.status(me ? 403 : 401).end();
    const r = await gh(`store/${cp}.json?ref=${BR}`);
    if (r.status === 404) return res.json({});
    if (!r.ok) return res.status(502).end();
    const j = await r.json();
    return res.json(JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')));
  }

  if (req.method === 'PUT') {
    if (!me) return res.status(401).end();
    const { cp, id, value } = req.body || {};
    if (typeof cp !== 'string' || typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(id)) return res.status(400).end();
    if (!canWrite(cp, me)) return res.status(403).end();
    if (value !== null && JSON.stringify(value).length > 900000) return res.status(413).end();
    const path = `store/${cp}.json`;
    for (let t = 0; t < 3; t++) {
      const g = await gh(path + '?ref=' + BR);
      let obj = {}, sha;
      if (g.status === 200) {
        const j = await g.json();
        sha = j.sha;
        obj = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8'));
      } else if (g.status !== 404) return res.status(502).end();
      if (value === null || value === undefined) delete obj[id]; else obj[id] = value;
      const p = await gh(path, {
        method: 'PUT',
        body: JSON.stringify({
          message: `${me} ${cp}/${id}`,
          content: Buffer.from(JSON.stringify(obj)).toString('base64'),
          branch: BR,
          ...(sha ? { sha } : {}),
        }),
      });
      if (p.ok) return res.json({ ok: 1 });
      if (p.status !== 409 && p.status !== 422) return res.status(502).end();
    }
    return res.status(409).end();
  }

  res.status(405).end();
};
