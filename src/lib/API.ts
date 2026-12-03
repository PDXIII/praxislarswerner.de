// src/lib/API.ts
import { contentfulClient } from "./contentful";
import { slug } from "github-slugger";
import { CONTENTFUL_IDS } from "./constants";
import type { EntryFieldTypes } from "contentful";
import type {
  TeamMember,
  Offer,
  Page,
  Partner,
  Config,
  Wisdom,
  LandingPage,
  Bookmark,
} from "./types";
import { fetchOgMeta } from "./fetchOgMeta";
import { documentToPlainTextString } from "@contentful/rich-text-plain-text-renderer";

// -------------------------
// Interfaces für Contentful
// -------------------------
interface CFTeamMember {
  contentTypeId: "teamMember";
  fields: {
    name: EntryFieldTypes.Text;
    title: EntryFieldTypes.Text;
    order: EntryFieldTypes.Number;
    bio: EntryFieldTypes.RichText;
    info: EntryFieldTypes.RichText;
    offer: EntryFieldTypes.Array<EntryFieldTypes.Text>; // ⚡ Text-Array
    image?: {
      fields: {
        description: EntryFieldTypes.Text;
        file: { url: EntryFieldTypes.Text };
      };
    };
  };
}

interface CFOffer {
  contentTypeId: "offer";
  fields: {
    name: EntryFieldTypes.Text;
    order: EntryFieldTypes.Number;
    info: EntryFieldTypes.Text;
    text: EntryFieldTypes.RichText;
    image?: {
      fields: { url: EntryFieldTypes.Text; description?: EntryFieldTypes.Text };
    };
    logoDachverband?: {
      fields: { url: EntryFieldTypes.Text; description?: EntryFieldTypes.Text };
    };
    urlDachverband?: EntryFieldTypes.Text;
  };
}

interface CFPage {
  contentTypeId: "page";
  fields: {
    name: EntryFieldTypes.Text;
    text: EntryFieldTypes.RichText;
    intro: EntryFieldTypes.RichText;
    image?: {
      fields: { url: EntryFieldTypes.Text; description: EntryFieldTypes.Text };
    };
  };
}

interface CFPartner {
  contentTypeId: "associates";
  fields: { name: EntryFieldTypes.Text; link: EntryFieldTypes.Text };
}

interface CFConfig {
  contentTypeId: "config";
  fields: { name: EntryFieldTypes.Text; data: EntryFieldTypes.Object };
}

interface CFWisdom {
  contentTypeId: "wisdom";
  fields: { author: EntryFieldTypes.Text; quote: EntryFieldTypes.Text };
}

interface CFLandingPage {
  contentTypeId: "landingPage";
  fields: {
    name: EntryFieldTypes.Text;
    info: EntryFieldTypes.Text;
    introText: EntryFieldTypes.RichText;
    contactText: EntryFieldTypes.RichText;
    fundstueckeText?: EntryFieldTypes.RichText;
    slideshowImages?: Array<{
      fields: { file: { url: EntryFieldTypes.Text } };
    }>;
  };
}


// -------------------------
// TeamMember
// -------------------------
export const getTeamMembers = async (): Promise<TeamMember[]> => {
  const entries = await contentfulClient.getEntries<CFTeamMember>({
    content_type: "teamMember",
  });
  return entries.items.map((item) => {
    const { name, title, order, bio, info, offer, image } = item.fields;
    return {
      contentTypeId: item.sys.contentType.sys.id,
      params: { slug: slug(name) },
      props: {
        name,
        order,
        title,
        bio,
        info,
        offer: offer.map((o) => String(o)), // ⚡ Array<Text> -> string[]
        image: image
          ? {
              url: image.fields.file.url,
              description: image.fields.description,
            }
          : undefined,
      },
    };
  });
};

// -------------------------
// Offers
// -------------------------
export const getOffers = async (): Promise<Offer[]> => {
  const entries = await contentfulClient.getEntries<CFOffer>({
    content_type: "offer",
  });
  return entries.items.map((item) => {
    const { name, order, info, text, image, logoDachverband, urlDachverband } =
      item.fields;
    return {
      contentTypeId: item.sys.contentType.sys.id,
      params: { slug: slug(name) },
      props: {
        name,
        order,
        info,
        text,
        image: image
          ? {
              url: image.fields.file.url,
              description: image.fields.file.description,
            }
          : undefined,
        logo: logoDachverband
          ? {
              url: logoDachverband.fields.url,
              description: logoDachverband.fields.description,
            }
          : undefined,
        link: urlDachverband ? { url: String(urlDachverband) } : undefined,
      },
    };
  });
};

// -------------------------
// Pages
// -------------------------

export const getJobOffer = async (id: string): Promise<Page> => {
  const entry = await contentfulClient.getEntry<CFPage>(id);
  const { name, text, intro, image } = entry.fields;
  return {
    contentTypeId: entry.sys.contentType.sys.id,
    params: { slug: slug(name) },
    props: {
      name,
      text,
      intro,
      image: image
        ? { url: image.fields.url, description: image.fields.description }
        : undefined,
    },
  };
};


export const getPages = async (): Promise<Page[]> => {
  const entries = await contentfulClient.getEntries<CFPage>({
    content_type: "page",
  });
  return entries.items.map((item) => {
    const { name, text, intro, image } = item.fields;
    return {
      contentTypeId: item.sys.contentType.sys.id,
      params: { slug: slug(name) },
      props: {
        name,
        text,
        intro,
        image: image
          ? { url: image.fields.file.url, description: image.fields.description }
          : undefined,
      },
    };
  });
};

// -------------------------
// Partner
// -------------------------
export const getPartners = async (): Promise<Partner[]> => {
  const entries = await contentfulClient.getEntries<CFPartner>({
    content_type: "associates",
  });
  return entries.items.map((item) => ({
    contentTypeId: item.sys.contentType.sys.id,
    props: { name: item.fields.name, link: item.fields.link },
  }));
};

// -------------------------
// Config
// -------------------------
export const getConfigByID = async (id: string): Promise<Config | null> => {
  try {
    // Verwendet getEntries statt getEntry - wirft keinen Error bei unpublished
    const result = await contentfulClient.getEntries<CFConfig>({
      content_type: 'config', // Ersetze mit deinem Config Content Type Namen
      'sys.id': id,
      limit: 1
    });
    
    // Prüft ob Config existiert und published ist
    if (result.items.length === 0) {
      console.log('Config not found or not published:', id);
      return null;
    }
    
    const entry = result.items[0];
    
    return {
      contentTypeId: entry.sys.contentType.sys.id,
      name: entry.fields.name,
      data: entry.fields.data,
    };
  } catch (error) {
    console.error('Error fetching config:', error);
    return null;
  }
};

// -------------------------
// Wisdoms
// -------------------------
export const getWisdoms = async (): Promise<Wisdom[]> => {
  const entries = await contentfulClient.getEntries<CFWisdom>({
    content_type: "wisdom",
  });
  return entries.items.map((item) => ({
    contentTypeId: item.sys.contentType.sys.id,
    props: { author: item.fields.author, quote: item.fields.quote },
  }));
};

// -------------------------
// LandingPage
// -------------------------
export const getLandingPage = async (): Promise<LandingPage> => {
  const entry = await contentfulClient.getEntry<CFLandingPage>(CONTENTFUL_IDS.landingPage);
  return {
    contentTypeId: entry.sys.contentType.sys.id,
    params: { slug: "" },
    props: {
      name: entry.fields.name,
      info: entry.fields.info,
      introText: entry.fields.introText,
      contactText: entry.fields.contactText,
      fundstueckeText: entry.fields.fundstueckeText,
      // ✅ Slideshow-Bilder in der korrekten Struktur für Slideshow.astro
      slideshowImages: entry.fields.slideshowImages?.map((img) => ({
        fields: {
          file: {
            url: img.fields.file.url,
          },
          description: img.fields.description ?? "",
        },
      })) ?? [],
    },
  };
};

// -------------------------
// -------------------------
// Bookmarks / Entdeckungen
// -------------------------
interface CFBookmark {
  contentTypeId: "bookmark";
  fields: {
    title: EntryFieldTypes.Text;
    category?: EntryFieldTypes.Array<EntryFieldTypes.Symbol>;
    url: EntryFieldTypes.Text;
    description?: EntryFieldTypes.RichText;
    image?: {
      fields: { file: { url: EntryFieldTypes.Text } };
    };
  };
}

export const getBookmarks = async (): Promise<Bookmark[]> => {
  const entries = await contentfulClient.getEntries<CFBookmark>({
    content_type: "bookmark",
    order: ["-sys.createdAt"],
  });

  const results = await Promise.all(
    entries.items.map(async (item) => {
      const { title, url, description, image, category } = item.fields;
      const categories = category ?? [];

      let resolvedImageUrl = image
        ? `https:${image.fields.file.url}`
        : undefined;

      const og = await fetchOgMeta(url);
      if (!og) return null;

      const descriptionText = description
        ? documentToPlainTextString(description, "\n\n").trim()
        : "";

      const resolvedDescription = [descriptionText, og.description]
        .filter(Boolean)
        .join("\n\n");

      if (!resolvedImageUrl) resolvedImageUrl = og.imageUrl;

      return {
        contentTypeId: "bookmark" as const,
        props: {
          title,
          url,
          description: resolvedDescription,
          imageUrl: resolvedImageUrl,
          categories,
        },
      };
    })
  );

  return results.filter((r): r is Bookmark => r !== null);
};

// -------------------------
// Single Page by ID
// -------------------------
export const getPageByID = async (id: string): Promise<Page | null> => {
  try {
    const result = await contentfulClient.getEntries<CFPage>({
      content_type: 'page',
      'sys.id': id,
      limit: 1
    });

    if (result.items.length === 0) {
      console.log('Page not found or not published:', id);
      return null;
    }

    const entry = result.items[0];
    const { name, text, intro, image } = entry.fields;

    return {
      contentTypeId: entry.sys.contentType.sys.id,
      params: { slug: slug(name) },
      props: {
        name,
        text,
        intro,
        image: image
          ? { url: image.fields.url, description: image.fields.description }
          : undefined,
      },
    };
  } catch (error) {
    console.error('Error fetching page:', error);
    return null; // Gibt null zurück statt Error zu werfen
  }
};
