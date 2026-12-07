// Fetches the 3 newest posts from the 404stud1o_ Instagram grid and saves them for the home page.
// Runs in GitHub Actions (see .github/workflows/instagram-feed.yml); needs the IG_TOKEN repository secret.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'assets', 'instagram');
const FEED_FILE = path.join(OUT_DIR, 'feed.json');
const COUNT = 3;
// tolerate stray spaces, line breaks or quotes from pasting the secret
const token = (process.env.IG_TOKEN || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
if (token) {
  const kind = token.startsWith('IG') ? 'Instagram user token' : token.startsWith('EAA') ? 'Facebook login token' : 'unrecognised token type';
  console.log('Token check: starts with ' + token.slice(0, 4) + '..., ' + token.length + ' characters, ' + kind + '.');
}

if (!token) {
  console.log('::error::IG_TOKEN secret is not set. Add it under Settings > Secrets and variables > Actions.');
  process.exit(1);
}

const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
const FB = 'https://graph.facebook.com/v22.0';
const getJson = async u => {
  const r = await fetch(u);
  const j = await r.json();
  if (!r.ok || j.error) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status));
  return j;
};

let data;
try {
  if (token.startsWith('IG')) {
    // Instagram login token
    data = await getJson('https://graph.instagram.com/me/media?fields=' + fields + '&limit=12&access_token=' + encodeURIComponent(token));
  } else {
    // Facebook login token (user or Page token): find the Instagram account linked to the Facebook Page
    const auth = '&access_token=' + encodeURIComponent(token);
    let igId = null;
    let pages = null;
    try {
      pages = await getJson(FB + '/me/accounts?fields=name,instagram_business_account&limit=50' + auth);
    } catch (e) {
      pages = null; // a Page token: /me is the Page itself
    }
    if (pages) {
      console.log('Pages this token can see: ' + ((pages.data || []).map(pg => pg.name).join(', ') || 'none'));
      const page = (pages.data || []).find(pg => pg.instagram_business_account);
      if (!page) throw new Error('none of these Facebook Pages has an Instagram professional account linked (or the token lacks the instagram_basic / pages_show_list permissions)');
      igId = page.instagram_business_account.id;
      console.log('Using the Instagram account linked to the Page "' + page.name + '".');
    } else {
      const me = await getJson(FB + '/me?fields=name,instagram_business_account' + auth);
      if (!me.instagram_business_account) throw new Error('the Page "' + me.name + '" has no Instagram professional account linked');
      igId = me.instagram_business_account.id;
      console.log('Using the Instagram account linked to the Page "' + me.name + '".');
    }
    data = await getJson(FB + '/' + igId + '/media?fields=' + fields + '&limit=12' + auth);
    // Collab posts owned by another account also show on Henry's grid; merge them in
    try {
      const collab = await getJson(FB + '/' + igId + '/collaborative_media?fields=' + fields + '&limit=12' + auth);
      const items = (collab.data || []).filter(c => c.permalink);
      console.log('Collab posts found: ' + items.length);
      const seen = new Set((data.data || []).map(m => m.id));
      data.data = (data.data || []).concat(items.filter(c => !seen.has(c.id)));
    } catch (e) {
      console.log('::warning::Could not read collab posts: ' + e.message);
    }
  }
} catch (err) {
  console.log('::error::Instagram API request failed: ' + err.message);
  process.exit(1);
}

const posts = (data.data || [])
  .filter(p => p.permalink && (p.media_url || p.thumbnail_url))
  .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
  .slice(0, COUNT);

if (posts.length === 0) {
  console.log('No posts returned; keeping the current feed.');
  process.exit(0);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const previous = fs.existsSync(FEED_FILE) ? JSON.parse(fs.readFileSync(FEED_FILE, 'utf-8')) : { posts: [] };
const signature = list => JSON.stringify(list.map(p => [p.id, p.caption || '', p.permalink]));

const feed = [];
for (const p of posts) {
  const file = p.id + '.jpg';
  const target = path.join(OUT_DIR, file);
  if (!fs.existsSync(target)) {
    const src = p.media_type === 'VIDEO' ? (p.thumbnail_url || p.media_url) : (p.media_url || p.thumbnail_url);
    const img = await fetch(src);
    if (!img.ok) {
      console.log('::warning::Could not download the image for post ' + p.id);
      continue;
    }
    fs.writeFileSync(target, Buffer.from(await img.arrayBuffer()));
  }
  feed.push({ id: p.id, permalink: p.permalink, caption: p.caption || '', type: p.media_type, timestamp: p.timestamp, image: '/assets/instagram/' + file });
}

// Remove images that are no longer in the feed
const keep = new Set(feed.map(p => p.id + '.jpg').concat(['feed.json']));
for (const name of fs.readdirSync(OUT_DIR)) {
  if (!keep.has(name)) fs.rmSync(path.join(OUT_DIR, name));
}

if (signature(feed) === signature(previous.posts || [])) {
  console.log('Feed unchanged.');
} else {
  fs.writeFileSync(FEED_FILE, JSON.stringify({ updated: new Date().toISOString(), posts: feed }, null, 2) + '\n');
  console.log('Feed updated with ' + feed.length + ' posts: ' + feed.map(p => p.permalink).join(', '));
}
