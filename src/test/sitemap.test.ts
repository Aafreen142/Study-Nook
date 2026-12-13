import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

describe("public sitemap", () => {
  it("includes the introduction and creation page but no personal or account pages", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(sitemapStaticPaths(router)).toEqual(["/", "/new"]);
  });
  it("uses the published origin and omits invented modification dates", () => {
    const xml = sitemapXML("https://study-sanctuary-spark.lovable.app", [{ path: "/" }, { path: "/new" }]);
    expect(xml).toContain("<loc>https://study-sanctuary-spark.lovable.app/</loc>");
    expect(xml).toContain("<loc>https://study-sanctuary-spark.lovable.app/new</loc>");
    expect(xml).not.toContain("lastmod");
  });
});
