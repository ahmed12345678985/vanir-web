import { buildSitemapResponse } from "./_sitemap";

export const onRequestGet: PagesFunction = async () => {
  return buildSitemapResponse(false);
};

export const onRequestHead: PagesFunction = async () => {
  return buildSitemapResponse(true);
};
