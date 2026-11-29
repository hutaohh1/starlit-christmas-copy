import { DurableObject } from 'cloudflare:workers';
import { createWorker, MAX_PHOTOS } from './worker.js';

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

// Keep the existing Durable Object export available for deployment rollback.
export default createWorker();
