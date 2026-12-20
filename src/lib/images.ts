import "server-only";

export type SiteImage = {
  url: string;
  alt: string;
};

export function siteImage(
  content: Record<string, string>,
  key: string,
): SiteImage | null {
  const version = content[`image_${key}_version`];
  const baseUrl = process.env.DB_PROXY_URL?.replace(/\/$/, "");

  if (!version || !baseUrl) {
    return null;
  }

  return {
    url: `${baseUrl}/public/site/${key}?v=${encodeURIComponent(version)}`,
    alt: content[`image_${key}_alt`] ?? "",
  };
}
