import { Link, createFileRoute, useLoaderData } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ArrowRightIcon } from "lucide-react";

import { PageTransition } from "@/components/page-transition";
import { ROUTES } from "@/constants/routes";
import { getBlogPosts } from "@/lib/blog";
import { formatPostDate } from "@/lib/format-post-date";
import { BreadcrumbJsonLd } from "@/seo/json-ld";
import { createPageMetadata } from "@/seo/metadata";

const loadPosts = createServerFn({ method: "GET" }).handler(() =>
  getBlogPosts().map((post) => ({
    date: post.data.date,
    description: post.data.description,
    title: post.data.title,
    url: post.url,
  }))
);

const BlogIndexPage = () => {
  const posts = useLoaderData({ from: "/_site/blog/" });

  return (
    <div className="rail-wide flex flex-1 flex-col">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: ROUTES.HOME },
          { name: "Blog", path: ROUTES.BLOG },
        ]}
      />
      <PageTransition>
        <header className="border-b px-4 py-12 md:px-8 md:py-16">
          <h1 className="text-3xl font-normal tracking-tight sm:text-4xl">
            Blog
          </h1>
          <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
            Guides to React view transitions, Motion, animated shadcn/ui
            components and theme and page transitions.
          </p>
        </header>
        <ul className="divide-y">
          {posts.map((post) => (
            <li key={post.url}>
              <Link
                to={post.url}
                viewTransition={{ types: ["nav-forward"] }}
                className="group hover:bg-muted/40 focus-visible:ring-ring/50 grid gap-2 px-4 py-6 transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset md:grid-cols-[10rem_minmax(0,1fr)_auto] md:items-baseline md:gap-6 md:px-8"
              >
                <time
                  dateTime={post.date}
                  className="text-muted-foreground text-xs tabular-nums"
                >
                  {formatPostDate(post.date)}
                </time>
                <span className="flex flex-col gap-1.5">
                  <span className="text-lg font-medium tracking-tight">
                    {post.title}
                  </span>
                  {post.description ? (
                    <span className="text-muted-foreground text-sm leading-relaxed">
                      {post.description}
                    </span>
                  ) : null}
                </span>
                <ArrowRightIcon
                  aria-hidden="true"
                  className="text-muted-foreground group-hover:text-brand hidden size-4 transition-[color,transform] group-hover:translate-x-0.5 md:block"
                />
              </Link>
            </li>
          ))}
        </ul>
      </PageTransition>
    </div>
  );
};

export const Route = createFileRoute("/_site/blog/")({
  component: BlogIndexPage,
  head: () =>
    createPageMetadata({
      description:
        "Guides to React's <ViewTransition>, Motion, animated shadcn/ui components, dark mode toggles and page transitions, from the transition-kit team.",
      path: ROUTES.BLOG,
      title: "Blog",
    }),
  loader: () => loadPosts(),
});
