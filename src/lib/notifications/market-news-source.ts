export function isApprovedMarketNewsSource(sourceUrl: string, configuredDomains: string[]) {
  try {
    const source = new URL(sourceUrl);
    if (source.protocol !== "https:" || source.username || source.password || source.port) return false;
    const host = source.hostname.toLowerCase();
    const domains = configuredDomains
      .map((domain) => domain.trim().toLowerCase().replace(/^\.+|\.+$/g, ""))
      .filter(Boolean);
    return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}
