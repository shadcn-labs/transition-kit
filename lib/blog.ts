import type { InferPageType } from "fumadocs-core/source";
import { loader } from "fumadocs-core/source";

import { blog } from "@/.source/server";
import { ROUTES } from "@/constants/routes";

export const blogSource = loader({
  baseUrl: ROUTES.BLOG,
  source: blog.toFumadocsSource(),
});

export type BlogPost = InferPageType<typeof blogSource>;

export const getBlogPosts = () =>
  blogSource
    .getPages()
    .toSorted(
      (a, b) =>
        new Date(b.data.date).getTime() - new Date(a.data.date).getTime()
    );
