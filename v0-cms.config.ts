import { z } from 'zod'
import { defineCollection, defineConfig, fields } from 'v0-cms/config'

const categories = [
  'Essential Daily',
  'Marian & Rosary',
  'Litanies & Novenas',
  'Mercy & Repentance',
  'Saints & Angels',
  'Before & After Mass',
  'Morning & Night',
  'Healing & Protection',
] as const

const themes = ['candle', 'stone', 'marian', 'gold', 'olive', 'cathedral'] as const

export default defineConfig({
  collections: {
    prayers: defineCollection({
      label: 'Prayers',
      titleField: 'title',
      body: false,
      schema: z.object({
        id: z.number().int().positive(),
        title: z.string().min(1),
        latinTitle: z.string().min(1),
        category: z.enum(categories),
        occasion: fields.textarea(),
        readTime: z.number().int().positive(),
        rubric: z.string().min(1),
        themeGradient: z.enum(themes),
        status: z.enum(['draft', 'published']).default('published'),
        segments: z.array(z.object({
          role: z.enum(['body', 'versicle', 'response']),
          text: fields.textarea(),
        })).min(1),
      }),
    }),
  },
})
