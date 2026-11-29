import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // The card excerpt and the meta description.
      description: z.string(),
      pubDate: z.coerce.date(),
      author: z.string(),
      // An image next to the post, e.g. `cover: ./boiler.jpg`.
      cover: image().optional(),
      coverAlt: z.string().default(""),
      // Credit line, for Unsplash photos.
      coverCredit: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { blog };
