/**
 * Global utility functions to filter unwanted fields from API responses
 * This optimizes payload size by removing unnecessary metadata
 */

/**
 * Helper function to filter media/upload fields
 * Keeps only essential fields: id, alt, url, width, height
 * Removes: focalX, focalY, filesize, mimeType, thumbnailURL, createdAt, updatedAt, filename
 */
export const filterMediaFields = (media: any): any => {
  // If media is just an ID string (not populated), return as is
  if (!media || typeof media === 'string') return media
  
  // If media is an object (populated), return only essential fields
  if (typeof media === 'object' && media !== null) {
    // Use cloudinaryUrl if available, otherwise fall back to url
    const imageUrl = media.cloudinaryUrl || media.url
    
    return {
      id: media.id,
      alt: media.alt,
      url: imageUrl,
    }
  }
  
  return media
}

/**
 * Helper function to simplify richtext structure
 * Removes extra metadata while keeping essential content structure
 */
export const simplifyRichText = (richText: any): any => {
  if (!richText || typeof richText !== 'object' || !richText.root) {
    return richText
  }
  
  // Keep only essential richtext structure, remove extra metadata
  return {
    root: {
      type: richText.root.type,
      children: richText.root.children,
      direction: richText.root.direction,
      format: richText.root.format,
      indent: richText.root.indent,
      version: richText.root.version,
    },
  }
}

/**
 * Recursively filter all fields in a document
 * Handles nested objects, arrays, and relations
 */
export const filterDocumentFields = (doc: any, collectionConfig: any): any => {
  if (!doc || typeof doc !== 'object') return doc

  // If this is an upload collection (like Media), filter it directly
  if (collectionConfig?.upload) {
    return filterMediaFields(doc)
  }

  const filtered: any = { ...doc }

  // Get field definitions from collection config
  const fields = collectionConfig?.fields || []

  // Process each field based on its type
  for (const field of fields) {
    const fieldName = field.name
    const fieldValue = filtered[fieldName]

    if (fieldValue === undefined || fieldValue === null) continue

    // Handle upload fields
    if (field.type === 'upload') {
      filtered[fieldName] = filterMediaFields(fieldValue)
    }
    // Handle richtext fields
    else if (field.type === 'richText') {
      filtered[fieldName] = simplifyRichText(fieldValue)
    }
    // Handle array fields (may contain uploads or richtext)
    else if (field.type === 'array' && Array.isArray(fieldValue)) {
      filtered[fieldName] = fieldValue.map((item: any) => {
        if (typeof item === 'object' && item !== null) {
          // Check if array items have upload or richtext fields
          const arrayFields = field.fields || []
          const filteredItem: any = { ...item }
          
          for (const arrayField of arrayFields) {
            if (arrayField.type === 'upload' && filteredItem[arrayField.name]) {
              filteredItem[arrayField.name] = filterMediaFields(filteredItem[arrayField.name])
            } else if (arrayField.type === 'richText' && filteredItem[arrayField.name]) {
              filteredItem[arrayField.name] = simplifyRichText(filteredItem[arrayField.name])
            }
          }
          
          return filteredItem
        }
        return item
      })
    }
    // Handle group fields (nested objects)
    else if (field.type === 'group' && typeof fieldValue === 'object') {
      const groupFields = field.fields || []
      const filteredGroup: any = { ...fieldValue }
      
      for (const groupField of groupFields) {
        if (groupField.type === 'upload' && filteredGroup[groupField.name]) {
          filteredGroup[groupField.name] = filterMediaFields(filteredGroup[groupField.name])
        } else if (groupField.type === 'richText' && filteredGroup[groupField.name]) {
          filteredGroup[groupField.name] = simplifyRichText(filteredGroup[groupField.name])
        }
      }
      
      filtered[fieldName] = filteredGroup
    }
    // Handle blocks (may contain uploads or richtext)
    else if (field.type === 'blocks' && Array.isArray(fieldValue)) {
      filtered[fieldName] = fieldValue.map((block: any) => {
        if (typeof block === 'object' && block !== null) {
          // Find the block definition
          const blockDef = field.blocks?.find((b: any) => b.slug === block.blockType)
          if (blockDef) {
            const blockFields = blockDef.fields || []
            const filteredBlock: any = { ...block }
            
            for (const blockField of blockFields) {
              if (blockField.type === 'upload' && filteredBlock[blockField.name]) {
                filteredBlock[blockField.name] = filterMediaFields(filteredBlock[blockField.name])
              } else if (blockField.type === 'richText' && filteredBlock[blockField.name]) {
                filteredBlock[blockField.name] = simplifyRichText(filteredBlock[blockField.name])
              }
              // Handle nested arrays in blocks
              else if (blockField.type === 'array' && Array.isArray(filteredBlock[blockField.name])) {
                filteredBlock[blockField.name] = filteredBlock[blockField.name].map((item: any) => {
                  if (typeof item === 'object' && item !== null) {
                    const arrayFields = blockField.fields || []
                    const filteredItem: any = { ...item }
                    
                    for (const arrayField of arrayFields) {
                      if (arrayField.type === 'upload' && filteredItem[arrayField.name]) {
                        filteredItem[arrayField.name] = filterMediaFields(filteredItem[arrayField.name])
                      } else if (arrayField.type === 'richText' && filteredItem[arrayField.name]) {
                        filteredItem[arrayField.name] = simplifyRichText(filteredItem[arrayField.name])
                      }
                    }
                    
                    return filteredItem
                  }
                  return item
                })
              }
            }
            
            return filteredBlock
          }
        }
        return block
      })
    }
  }

  return filtered
}

/**
 * Check if the current request is an API request (not admin panel)
 */
export const isApiRequest = (req: any): boolean => {
  const url = req?.url || req?.headers?.get?.('referer') || ''
  return url.includes('/api/') && !url.includes('/admin')
}

