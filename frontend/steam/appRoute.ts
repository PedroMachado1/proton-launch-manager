export function extractAppIdFromPath(path?: string | null): number | null {
  if (!path) return null;
  const normalized = path.trim().replace(/^\/routes(?=\/)/i, '');
  const match = /(?:^|\/)(?:library\/app|library\/details|app)\/(\d+)(?=\D|$)/i.exec(normalized);
  if (!match?.[1]) return null;
  const parsed = Number(match[1]);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function extractAppIdFromAssetUrl(url?: string | null): number | null {
  if (!url) return null;
  const match =
    /(?:\/apps\/|\/app\/|\/assets\/|\/customimages\/|\/grid\/)(\d{2,12})(?=[/_?#p.]|$)/i.exec(url);
  if (!match?.[1]) return null;
  const parsed = Number(match[1]);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function toValidAppId(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const parsed = Number(raw.trim());
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

function readAppIdFromProps(props: unknown): number | null {
  try {
    if (!props || typeof props !== 'object') return null;
    const record = props as Record<string, unknown>;

    const overview = record.overview as Record<string, unknown> | undefined;
    const fromOverview = toValidAppId(overview?.appid);
    if (fromOverview) return fromOverview;

    const details = record.details as Record<string, unknown> | undefined;
    const fromDetails = toValidAppId(details?.unAppID);
    if (fromDetails) return fromDetails;

    return toValidAppId(record.appId) ?? toValidAppId(record.appid);
  } catch {
    return null;
  }
}

export function extractAppIdFromFiber(element: unknown): number | null {
  try {
    if (!element || typeof element !== 'object') return null;

    const obj = element as Record<string, unknown>;
    const fiberKey = Object.keys(obj).find(
      (key) => key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$'),
    );
    if (!fiberKey) return null;

    let cur = obj[fiberKey] as Record<string, unknown> | null | undefined;
    for (let depth = 0; cur && depth < 30; depth++) {
      const fromMemoized = readAppIdFromProps(cur.memoizedProps);
      if (fromMemoized) return fromMemoized;

      const stateNode = cur.stateNode as Record<string, unknown> | null | undefined;
      if (stateNode && typeof stateNode === 'object') {
        const fromStateNode = readAppIdFromProps(stateNode.props);
        if (fromStateNode) return fromStateNode;
      }

      cur = cur.return as Record<string, unknown> | null | undefined;
    }

    return null;
  } catch {
    return null;
  }
}
