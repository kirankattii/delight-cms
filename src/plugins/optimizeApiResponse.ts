import type { Config, Plugin } from 'payload'
import { filterDocumentFields, isApiRequest } from '../utils/filterApiResponse'

/**
 * Global plugin to optimize API responses by filtering unwanted fields
 * Applies to all collections automatically
 */
export const optimizeApiResponse: Plugin = (incomingConfig: Config): Config => {
  return {
    ...incomingConfig,
    collections: incomingConfig.collections?.map((collection) => {
      // Get existing hooks
      const existingHooks = collection.hooks?.afterRead || []
      
      // Store collection config reference for use in hook
      const collectionConfig = collection
      
      return {
        ...collection,
        hooks: {
          ...collection.hooks,
          afterRead: [
            ...existingHooks,
            ({ req, doc }) => {
              // Only filter fields for API requests (not admin panel)
              if (isApiRequest(req) && doc) {
                return filterDocumentFields(doc, collectionConfig)
              }
              return doc
            },
          ],
        },
      }
    }) || [],
  }
}

