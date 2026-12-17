import { getDb } from "./store";

/**
 * Reads published public website configuration directly from the local store.
 * When previewDraft is true (caller verified as admin), returns draft homepage content.
 */
export function getPublicSitePayload(previewDraft = false) {
  const db = getDb();
  const homepage = previewDraft ? db.cmsHomepage.draft : db.cmsHomepage.published;
  const activeServices = [...db.services]
    .filter((s) => s.active)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const activeProducts = [...db.products]
    .filter((p) => p.active)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const activeBanners = [...db.banners]
    .filter((b) => b.active)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const publishedPages = db.pages.filter((p) => p.status === "published");

  return {
    isPreview: previewDraft,
    homepage,
    services: activeServices,
    products: activeProducts,
    banners: activeBanners,
    pages: publishedPages,
    navigation: db.navigation,
    settings: db.settings,
  };
}
