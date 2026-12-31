import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const writing = defineCollection({
  loader: glob({ base: './src/content/writing', pattern: '**/*.md' }),
  schema: z.object({
    kind: z.enum(['blog', 'paper']),
    title: z.string().min(1),
    published: z.coerce.date(),
    source: z.string().min(1),
    link: z.url({ protocol: /^https$/ }),
  }),
});

export const collections = { writing };
