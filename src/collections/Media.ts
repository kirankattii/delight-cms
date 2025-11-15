import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
    },
    {
      name: 'folder',
      type: 'select',
      options: [
        { label: 'Blogs', value: 'blogs' },
        { label: 'Projects', value: 'projects' },
      ],
      required: true,
    },
  ],
  upload: true,
  hooks: {
    afterChange: [
      ({ doc, operation }) => {
        // After upload/update, ensure url field contains Cloudinary URL
        if (doc && (doc as any).cloudinaryUrl) {
          // Update the document to ensure url field is set
          return {
            ...doc,
            url: (doc as any).cloudinaryUrl,
          }
        }
        return doc
      },
    ],
    afterRead: [
      ({ doc }) => {
        // Ensure Cloudinary URL is available in the url field when reading
        if (doc && (doc as any).cloudinaryUrl) {
          return {
            ...doc,
            url: (doc as any).cloudinaryUrl,
          }
        }
        return doc
      },
    ],
  },
}
