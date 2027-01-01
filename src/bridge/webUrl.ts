export function parseWebUrl(uri: string): URL | null {
  try {
    const url = new URL(uri);
    if (
      url.protocol !== "https:" ||
      !url.hostname ||
      url.username ||
      url.password
    ) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}
