import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { v2 as cloudinary } from 'cloudinary'
import type { Adapter } from '@payloadcms/plugin-cloud-storage/types'

import Users from './collections/Users'
import { Media } from './collections/Media'
import Blogs from './collections/Blogs'
import FAQs from './collections/FAQs'
import { optimizeApiResponse } from './plugins/optimizeApiResponse'


const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || '',
  secure: true,
})

// Create Cloudinary adapter
const cloudinaryAdapter: Adapter = ({ collection, prefix }) => {
  return {
    name: 'cloudinary',
    handleUpload: async ({ file, data, req }) => {
      try {
        const publicId = prefix ? `${prefix}/${file.filename.replace(/\.[^/.]+$/, '')}` : file.filename.replace(/\.[^/.]+$/, '')
        
        let uploadResponse: any
        if (file.tempFilePath) {
          // Upload from temp file path
          uploadResponse = await cloudinary.uploader.upload(file.tempFilePath, {
            resource_type: 'auto',
            public_id: publicId,
          })
        } else if (file.buffer) {
          // Upload from buffer
          uploadResponse = await new Promise<any>((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
              {
                resource_type: 'auto',
                public_id: publicId,
              },
              (error, result) => {
                if (error) reject(error)
                else resolve(result)
              }
            )
            uploadStream.end(file.buffer)
          })
        } else {
          throw new Error('No file buffer or temp file path available')
        }
        
        // Store Cloudinary info in the data object
        if (uploadResponse) {
          data.cloudinaryUrl = uploadResponse.secure_url
          data.cloudinaryPublicId = uploadResponse.public_id
          data.url = uploadResponse.secure_url
          if (uploadResponse.width) data.width = uploadResponse.width
          if (uploadResponse.height) data.height = uploadResponse.height
          if (uploadResponse.format) data.format = uploadResponse.format
        }
      } catch (error: unknown) {
        req.payload.logger.error({ err: error }, `Error uploading to Cloudinary: ${error}`)
        throw error
      }
    },
    handleDelete: async ({ doc, req }) => {
      try {
        const publicId = (doc as any).cloudinaryPublicId
        if (publicId) {
          await cloudinary.uploader.destroy(publicId)
        }
      } catch (error: unknown) {
        req.payload.logger.error({ err: error }, `Error deleting from Cloudinary: ${error}`)
        throw error
      }
    },
    generateURL: async ({ filename, prefix }) => {
      const publicId = prefix ? `${prefix}/${filename.replace(/\.[^/.]+$/, '')}` : filename.replace(/\.[^/.]+$/, '')
      return cloudinary.url(publicId, { secure: true })
    },
    staticHandler: async (req, args) => {
      const { filename } = args.params
      const publicId = (args.doc as any)?.cloudinaryPublicId || filename.replace(/\.[^/.]+$/, '')
      const url = cloudinary.url(publicId, { secure: true })
      return Response.redirect(url)
    },
  }
}

export default buildConfig({
  serverURL: process.env.PAYLOAD_PUBLIC_SERVER_URL,
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  graphQL: {
    disable: true,
  },
  collections: [Users, Media, Blogs, FAQs],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.MONGODB_URI || process.env.DATABASE_URI || '',
  }),
  sharp,
  plugins: [
    optimizeApiResponse,
    cloudStoragePlugin({
      collections: {
        media: {
          adapter: cloudinaryAdapter,
          disableLocalStorage: true,
        },
      },
    }),
  ],
})
