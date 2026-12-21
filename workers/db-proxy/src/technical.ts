import { Env, json } from "./http";

type FileGroup = {
  kind: string;
  files: number;
  bytes: number;
};

type AlbumRow = {
  id: string;
  title: string;
  files: number;
  bytes: number;
};

type LoginMonth = {
  month: string;
  logins: number;
  users: number;
};

export async function technicalStats(request: Request, env: Env) {
  const url = new URL(request.url);
  const year = Number(url.searchParams.get("year")) || new Date().getUTCFullYear();

  const [files, albums, unassigned, logins] = await env.DB.batch([
    env.DB.prepare(
      `
      SELECT kind, COUNT(*) AS files, COALESCE(SUM(size_bytes), 0) AS bytes
      FROM resource_files
      GROUP BY kind
      `,
    ),
    env.DB.prepare(
      `
      SELECT
        gallery_albums.id,
        gallery_albums.title,
        COUNT(gallery_media.id) AS files,
        COALESCE(
          SUM(
            gallery_media.size_bytes +
            COALESCE(gallery_media.thumbnail_size_bytes, 0) +
            COALESCE(gallery_media.preview_size_bytes, 0)
          ),
          0
        ) AS bytes
      FROM gallery_albums
      LEFT JOIN gallery_media
        ON gallery_media.album_id = gallery_albums.id
      GROUP BY gallery_albums.id
      ORDER BY gallery_albums.album_date DESC
      `,
    ),
    env.DB.prepare(
      `
      SELECT
        COUNT(*) AS files,
        COALESCE(
          SUM(
            size_bytes +
            COALESCE(thumbnail_size_bytes, 0) +
            COALESCE(preview_size_bytes, 0)
          ),
          0
        ) AS bytes
      FROM gallery_media
      WHERE album_id IS NULL
      `,
    ),
    env.DB.prepare(
      `
      SELECT
        substr(created_at, 6, 2) AS month,
        COUNT(*) AS logins,
        COUNT(DISTINCT user_id) AS users
      FROM login_events
      WHERE created_at >= ? AND created_at < ?
      GROUP BY month
      ORDER BY month
      `,
    ).bind(`${year}-01-01`, `${year + 1}-01-01`),
  ]);

  return json({
    year,
    databaseBytes: logins.meta.size_after ?? null,
    files: files.results as FileGroup[],
    albums: albums.results as AlbumRow[],
    unassigned: (unassigned.results[0] as { files: number; bytes: number } | undefined) ?? {
      files: 0,
      bytes: 0,
    },
    logins: logins.results as LoginMonth[],
    measuredAt: new Date().toISOString(),
  });
}
