import { DurableObject } from 'cloudflare:workers';
import { createWorker, HttpError, MAX_PHOTOS, ownerHash, UUID, validatePhoto } from './worker.js';

const publicPhoto = ({ id, caption, ownerHash, createdAt }) => ({
  id, path: `photos/${id}.jpg`, caption, ownerHash, createdAt,
});

export class PhotoAlbum extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY,
      caption TEXT NOT NULL,
      ownerHash TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      jpeg BLOB NOT NULL
    )`);
  }

  manifest() {
    const rows = this.sql.exec('SELECT id, caption, ownerHash, createdAt FROM photos ORDER BY rowid DESC');
    return { version: 1, photos: rows.toArray().map(publicPhoto) };
  }

  image(id) {
    return this.sql.exec('SELECT jpeg FROM photos WHERE id = ?', id).toArray()[0]?.jpeg ?? null;
  }

  add(caption, hash, jpeg) {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const rows = this.sql.exec(`
      INSERT INTO photos (id, caption, ownerHash, createdAt, jpeg)
      SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM photos) < ?
      RETURNING id, caption, ownerHash, createdAt
    `, id, caption, hash, createdAt, jpeg, MAX_PHOTOS).toArray();
    return rows.length ? publicPhoto(rows[0]) : null;
  }

  remove(id, hash, admin) {
    const row = this.sql.exec('SELECT ownerHash FROM photos WHERE id = ?', id).toArray()[0];
    if (!row) return 404;
    if (!admin && row.ownerHash !== hash) return 403;
    this.sql.exec('DELETE FROM photos WHERE id = ?', id);
    return 200;
  }
}

class SharedAlbum {
  constructor(album) {
    this.album = album;
  }

  manifest() {
    return this.album.manifest();
  }

  async image(id) {
    if (!UUID.test(id)) throw new HttpError(404, '找不到这张照片。');
    const jpeg = await this.album.image(id);
    if (!jpeg) throw new HttpError(404, '找不到这张照片。');
    return new Response(jpeg, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300' } });
  }

  async add(input, secret) {
    const { caption, encoded } = validatePhoto(input);
    const hash = await ownerHash(secret);
    const jpeg = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const photo = await this.album.add(caption, hash, jpeg.buffer);
    if (!photo) throw new HttpError(409, '共享树已经挂满 64 张照片，请先摘下一张再试。');
    return { photo };
  }

  async remove(id, secret, admin) {
    if (!UUID.test(id)) throw new HttpError(400, '照片编号无效。');
    const hash = admin ? null : await ownerHash(secret);
    const status = await this.album.remove(id, hash, admin);
    if (status === 404) throw new HttpError(status, '这张照片已经摘下。');
    if (status === 403) throw new HttpError(status, '只能摘下自己上传的照片。');
  }
}

export default createWorker(env => new SharedAlbum(env.ALBUM.getByName('christmas-photos')), {
  isReady: env => Boolean(env.ALBUM),
  health: env => ({ ready: Boolean(env.ALBUM), album: 'starlit-christmas-copy' }),
});
