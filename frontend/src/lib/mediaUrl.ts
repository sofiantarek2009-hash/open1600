export function resolveMediaSrc(path?: string): string {
  if (!path) return "";
  if (
    path.startsWith("/") ||
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }
  return `/api/media/${encodeURIComponent(path)}`;
}
