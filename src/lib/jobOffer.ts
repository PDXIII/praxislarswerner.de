// src/lib/jobOffer.ts
import { getConfigByID, getPageByID } from "./API";
import { CONTENTFUL_IDS } from "./constants";
import { cached } from "./cached";
import type { Page } from "./types";

/**
 * Liefert die aktuell beworbene Stellenangebot-Seite oder null,
 * wenn in den Settings keine (veröffentlichte) Seite gesetzt ist.
 * Wird von JobOfferBanner und TeamList gemeinsam genutzt.
 */
export const getJobOffer = (): Promise<Page | null> =>
  cached("jobOffer", async () => {
    const settings = await cached("settings", () => getConfigByID(CONTENTFUL_IDS.settings));
    const jobOfferID = settings?.data?.jobOfferID;
    if (!jobOfferID) return null;
    return getPageByID(jobOfferID);
  });
