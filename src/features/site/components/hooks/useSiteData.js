import { useState, useMemo, useEffect } from 'react';
import { combineSitePayload } from '../../data/site-content';

const PUBLIC_CMS_MODE = process.env.NEXT_PUBLIC_PUBLIC_CMS_MODE || 'static';
const PUBLIC_CMS_CACHE_KEY = 'caade:published-site-content:v1';
const PUBLIC_CMS_CACHE_TTL_MS = 5 * 60 * 1000;

let livePayloadRequest;

function readCachedPayload() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(PUBLIC_CMS_CACHE_KEY) || 'null');
    if (!cached?.payload || Number(cached.expiresAt) <= Date.now()) return undefined;
    return cached.payload;
  } catch {
    return undefined;
  }
}

function writeCachedPayload(payload) {
  try {
    sessionStorage.setItem(
      PUBLIC_CMS_CACHE_KEY,
      JSON.stringify({ payload, expiresAt: Date.now() + PUBLIC_CMS_CACHE_TTL_MS }),
    );
  } catch {
    // Storage can be unavailable in private browsing or when quota is exhausted.
  }
}

function fetchPublishedPayload(baseUrl, anonKey) {
  if (livePayloadRequest) return livePayloadRequest;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 4000);
  livePayloadRequest = fetch(baseUrl + '/rest/v1/site_content?id=eq.1&select=payload', {
    headers: {
      apikey: anonKey,
      Authorization: 'Bearer ' + anonKey,
    },
    cache: 'no-store',
    signal: controller.signal,
  })
    .then((response) => {
      if (!response.ok) throw new Error('Could not load the latest published content.');
      return response.json();
    })
    .then((rows) => {
      const published = rows[0]?.payload;
      if (!published?.ar || !published?.en || !Array.isArray(published.fieldGallery)) {
        throw new Error('Published content has an invalid shape.');
      }
      writeCachedPayload(published);
      return published;
    })
    .finally(() => {
      window.clearTimeout(timeout);
      livePayloadRequest = undefined;
    });

  return livePayloadRequest;
}

export function useSiteData(initialPayload, cmsConfig) {
  const [data, setData] = useState(() => combineSitePayload(initialPayload));
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (PUBLIC_CMS_MODE !== 'live') return undefined;

    const baseUrl = String(cmsConfig?.supabaseUrl || '')
      .trim()
      .replace(/\/+$/, '');
    if (!baseUrl || !cmsConfig?.supabaseAnonKey) return undefined;
    let cancelled = false;

    const cachedPayload = readCachedPayload();
    if (cachedPayload) {
      Promise.resolve().then(() => {
        if (cancelled) return;
        setData(combineSitePayload(cachedPayload));
        setLoadError(false);
      });
      return () => {
        cancelled = true;
      };
    }

    fetchPublishedPayload(baseUrl, cmsConfig.supabaseAnonKey)
      .then((published) => {
        if (cancelled) return;
        setData(combineSitePayload(published));
        setLoadError(false);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [cmsConfig?.supabaseUrl, cmsConfig?.supabaseAnonKey, initialPayload]);

  const staticIds = useMemo(
    () =>
      new Set(
        ['news', 'projects'].flatMap((kind) =>
          ['ar', 'en'].flatMap((lang) =>
            (initialPayload?.[lang]?.[kind] || []).map((item) => kind + ':' + item.id),
          ),
        ),
      ),
    [initialPayload],
  );

  return { data, setData, loadError, staticIds };
}
