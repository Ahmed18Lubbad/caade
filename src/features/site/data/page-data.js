import { readContentPayload } from './content';

export function getPublicCmsConfig() {
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  };
}

export async function getPublicPageData() {
  return {
    initialPayload: await readContentPayload(),
    cmsConfig: getPublicCmsConfig(),
  };
}

export async function getAdminPageData() {
  return {
    initialPayload: await readContentPayload(),
    initialConfig: {
      ...getPublicCmsConfig(),
      adminEmail: process.env.NEXT_PUBLIC_CMS_ADMIN_EMAIL || '',
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || '',
    },
  };
}
