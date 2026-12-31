import { useState, useMemo, useEffect } from 'react';
import { combineSitePayload } from '../../../lib/site-content';

export function useSiteData(initialPayload, cmsConfig) {
  const [data, setData] = useState(() => combineSitePayload(initialPayload));
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const baseUrl = String(cmsConfig?.supabaseUrl || '')
      .trim()
      .replace(/\/+$/, '');
    if (!baseUrl || !cmsConfig?.supabaseAnonKey) return undefined;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    fetch(baseUrl + '/rest/v1/site_content?id=eq.1&select=payload', {
      headers: {
        apikey: cmsConfig.supabaseAnonKey,
        Authorization: 'Bearer ' + cmsConfig.supabaseAnonKey,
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
        if (published?.ar && published?.en && Array.isArray(published.fieldGallery)) {
          const combined = combineSitePayload(published);
          const fallbackProfile = initialPayload?.profile || initialPayload?.ar?.profile || initialPayload?.en?.profile || {};
          combined.profile = fallbackProfile;
          setData(combined);
          setLoadError(false);
        }
      })
      .catch(() => setLoadError(true))
      .finally(() => window.clearTimeout(timeout));
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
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
