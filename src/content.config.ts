import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string().optional(),
  }),
});

const journal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/journal' }),
  schema: z.object({
    date: z.coerce.date(),
    title: z.string().optional(),
  }),
});

// A recipe is a YAML file: one or more dishes, and optionally the menu they were served in.
const recipes = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/recipes' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      summary: z.string(),
      serves: z.string(),
      photo: image(),
      photoAlt: z.string(),
      menuTitle: z.string().default('Menu'),
      menu: z.array(z.object({ course: z.string(), items: z.array(z.string()) })).optional(),
      note: z.string().optional(),
      dishes: z.array(
        z.object({
          name: z.string(),
          photo: image().optional(),
          photoAlt: z.string().optional(),
          ingredients: z.array(z.string()),
          steps: z.array(z.string()),
        }),
      ),
    }),
});

export const collections = { blog, journal, recipes };
