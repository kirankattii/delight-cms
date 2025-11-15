import { CollectionConfig } from 'payload';
import { FaqBlock } from '../blocks/FaqBlock';
import { lexicalEditor } from '@payloadcms/richtext-lexical'


const Blogs: CollectionConfig = {
  slug: 'blogs',
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    preview: (doc) => {
      return `${process.env.NEXT_PUBLIC_SITE_URL}/preview/blog/${doc.id}`;
    }
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'subtitle',
      type: 'text',
      required: true,
      admin: {
        description: 'This is the subtitle of the blog post',
      },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'tabImg',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'mobileImg',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'category',
      type: 'text',
      required: true,
    },
    {
      name: 'author',
      type: 'text',
      required: true,
      defaultValue: 'Delight Eco Farms',
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
    },
    {
      name: 'seo',
      type: 'group',
      label: 'SEO Settings',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'textarea', required: true },
        { name: 'keywords', type: 'text', required: true },
      ],
    },
    {
      name: 'content',
      type: 'richText',
      required: true,
      editor: lexicalEditor()
    },
    {
      name: 'faqBlock',
      type: 'blocks',
      blocks: [FaqBlock],
      label: 'FAQ Section',
      admin: {
        description: 'Attach a reusable FAQ block to this blog (optional)',
      },
    },
  ],
  timestamps: true,
};

export default Blogs;
