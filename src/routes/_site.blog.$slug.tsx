import {
  Link,
  createFileRoute,
  notFound,
  useLoaderData,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react";

import browserCollections from "@/.source/browser";
import { DocsEditorcnCard } from "@/components/docs-editorcn-card";
import { DocsShareMenu } from "@/components/docs-share-menu";
import { DocsTableOfContents } from "@/components/docs-toc";
import { PageTransition } from "@/components/page-transition";
import { ScrollFade } from "@/components/scroll-fade";
import { ROUTES } from "@/constants/routes";
import { blogSource, getBlogPosts } from "@/lib/blog";
import { extractFaqs } from "@/lib/faq";
import { formatPostDate } from "@/lib/format-post-date";
import { absoluteUrl } from "@/lib/utils";
import { mdxComponents } from "@/mdx-components";
import { BlogPostingJsonLd, BreadcrumbJsonLd, FaqJsonLd } from "@/seo/json-ld";
import { createPageMetadata } from "@/seo/metadata";

const mdxLoader = browserCollections.blog.createClientLoader<
  Record<string, never>
>({
  component: ({ default: Content }) => <Content components={mdxComponents} />,
});

const tocLoader = browserCollections.blog.createClientLoader<
  Record<string, never>
>({
  component: ({ toc }) =>
    toc.length ? <DocsTableOfContents toc={toc} /> : null,
});

const loadPost = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }) => {
    const post = blogSource.getPage([data]);
    if (!post) {
      throw notFound();
    }
    return {
      faqs: extractFaqs(await post.data.getText("processed")),
      more: getBlogPosts()
        .filter((other) => other.url !== post.url)
        .slice(0, 3)
        .map((other) => ({
          date: other.data.date,
          title: other.data.title,
          url: other.url,
        })),
      path: post.path,
      post: {
        author: post.data.author,
        date: post.data.date,
        description: post.data.description,
        seoTitle: post.data.seoTitle,
        title: post.data.title,
        updated: post.data.updated,
      },
      url: post.url,
    };
  });

const loadPostPage = async ({ params }: { params: { slug: string } }) => {
  const data = await loadPost({ data: params.slug });
  await mdxLoader.preload(data.path);
  return data;
};

const BlogPostPage = () => {
  const { faqs, more, path, post, url } = useLoaderData({
    from: "/_site/blog/$slug",
  });
  const MdxContent = mdxLoader.getComponent(path);
  const TocContent = tocLoader.getComponent(path);

  return (
    <div className="rail-wide flex flex-1 flex-col">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: ROUTES.HOME },
          { name: "Blog", path: ROUTES.BLOG },
          { name: post.title, path: url },
        ]}
      />
      <BlogPostingJsonLd
        author={post.author}
        date={post.date}
        description={post.description}
        path={url}
        title={post.title}
        updated={post.updated}
      />
      {faqs.length ? <FaqJsonLd faqs={faqs} /> : null}
      <PageTransition>
        <div
          data-slot="docs"
          className="flex items-stretch text-[1.05rem] sm:text-[15px] xl:w-full"
        >
          <article className="flex min-w-0 flex-1 flex-col">
            <header className="border-b">
              <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 py-8 md:px-0 lg:py-10">
                <div className="flex items-center justify-between">
                  <Link
                    to={ROUTES.BLOG}
                    viewTransition={{ types: ["nav-back"] }}
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 -ml-1 inline-flex h-7 items-center gap-1.5 rounded-md px-1 text-sm transition-colors outline-none focus-visible:ring-[3px]"
                  >
                    <ArrowLeftIcon className="size-4" />
                    Blog
                  </Link>
                  <DocsShareMenu title={post.title} url={absoluteUrl(url)} />
                </div>
                <h1 className="scroll-m-20 text-3xl font-semibold tracking-tight text-balance xl:text-4xl">
                  {post.title}
                </h1>
                {post.description ? (
                  <p className="text-muted-foreground text-[1.05rem] text-balance sm:text-base">
                    {post.description}
                  </p>
                ) : null}
                <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                  <span className="text-foreground font-medium">
                    {post.author}
                  </span>
                  <span aria-hidden="true" className="bg-border h-3 w-px" />
                  <time className="tabular-nums" dateTime={post.date}>
                    {formatPostDate(post.date)}
                  </time>
                </p>
              </div>
            </header>
            <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-1 flex-col px-4 py-8 text-neutral-800 md:px-0 dark:text-neutral-300">
              <div className="w-full flex-1 *:data-[slot=component-preview]:first:mt-0">
                <MdxContent />
              </div>
            </div>
            {more.length ? (
              <nav aria-labelledby="more-posts" className="border-t">
                <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 py-8 md:px-0">
                  <h2
                    id="more-posts"
                    className="text-muted-foreground text-xs font-medium"
                  >
                    More from the blog
                  </h2>
                  <ul className="bezel divide-y overflow-hidden">
                    {more.map((other) => (
                      <li key={other.url}>
                        <Link
                          to={other.url}
                          viewTransition={{ types: ["nav-forward"] }}
                          className="group hover:bg-muted/40 focus-visible:ring-ring/50 flex items-center gap-3 px-4 py-3 transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
                        >
                          <span className="min-w-0 flex-1 text-sm font-medium">
                            {other.title}
                          </span>
                          <time
                            className="text-muted-foreground hidden shrink-0 text-xs tabular-nums sm:block"
                            dateTime={other.date}
                          >
                            {formatPostDate(other.date)}
                          </time>
                          <ChevronRightIcon
                            aria-hidden="true"
                            className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-colors"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </nav>
            ) : null}
          </article>
          <aside className="hidden w-72 shrink-0 border-l xl:block">
            <div className="sticky top-(--header-height) z-30 flex h-[calc(100svh-var(--header-height))] flex-col overscroll-none">
              <ScrollFade className="flex-1">
                <TocContent />
              </ScrollFade>
              <DocsEditorcnCard className="shrink-0 border-t" />
            </div>
          </aside>
        </div>
      </PageTransition>
    </div>
  );
};

export const Route = createFileRoute("/_site/blog/$slug")({
  component: BlogPostPage,
  head: ({ loaderData }) =>
    loaderData
      ? createPageMetadata({
          author: loaderData.post.author,
          description: loaderData.post.description,
          modifiedTime: loaderData.post.updated,
          ogTitle: loaderData.post.title,
          ogType: "article",
          path: loaderData.url,
          publishedTime: loaderData.post.date,
          title: loaderData.post.seoTitle ?? loaderData.post.title,
        })
      : {},
  loader: loadPostPage,
});
