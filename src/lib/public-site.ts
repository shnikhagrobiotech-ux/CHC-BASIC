import {
  readBannersFromDb,
  readHomepageStateFromDb,
  readNavigationFromDb,
  readPagesFromDb,
  readProductsFromDb,
  readServicesFromDb,
  readSettingsFromDb,
} from "./db-store";
import {
  createSeedBanners,
  createSeedHomepageContent,
  createSeedNavigation,
  createSeedPages,
  createSeedProducts,
  createSeedServices,
  createSeedSettings,
} from "./seed-v1";

/**
 * Asynchronous database-backed website configuration loader.
 * When previewDraft is true (caller verified as admin), returns draft homepage content.
 */
export async function getPublicSitePayload(previewDraft = false) {
  const [homepageState, services, products, banners, pages, navigation, settings] =
    await Promise.all([
      readHomepageStateFromDb(),
      readServicesFromDb(true),
      readProductsFromDb(true),
      readBannersFromDb(true),
      readPagesFromDb(true),
      readNavigationFromDb(),
      readSettingsFromDb(),
    ]);

  return {
    isPreview: previewDraft,
    homepage: previewDraft ? homepageState.draft : homepageState.published,
    services,
    products,
    banners,
    pages,
    navigation,
    settings,
  };
}

/**
 * Synchronous deterministic baseline fallback used strictly for instant React Suspense shells.
 */
export function getStaticFallbackPublicPayload() {
  return {
    isPreview: false,
    homepage: createSeedHomepageContent(),
    services: createSeedServices().filter((s) => s.active),
    products: createSeedProducts().filter((p) => p.active),
    banners: createSeedBanners().filter((b) => b.active),
    pages: createSeedPages().filter((p) => p.status === "published"),
    navigation: createSeedNavigation(),
    settings: createSeedSettings(),
  };
}
