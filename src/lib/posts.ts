import { type CollectionEntry, getCollection } from "astro:content";

export type Post = CollectionEntry<"blog">;

/** Published posts, oldest first, so the November posts lead the list. Drafts show in `astro dev` only. */
export const publishedPosts = async (): Promise<Post[]> =>
  (
    await getCollection(
      "blog",
      ({ data }) => import.meta.env.DEV || !data.draft
    )
  ).sort((a, b) => a.data.pubDate.valueOf() - b.data.pubDate.valueOf());

export const postHref = (post: Post) => `/blog/${post.id}`;

export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { dateStyle: "long" });
