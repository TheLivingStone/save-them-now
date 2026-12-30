import { NextRequest, NextResponse } from 'next/server'
import { missingPersonsService } from '@/lib/firestore/services'
import { promises as fs } from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'
import { MissingPerson } from '@/types/missing-person'
import { loadGeocache, enhancedGeocodingService } from '@/lib/geocoding/enhanced-geocoding'
import { requireAdminApiAccess } from '@/lib/auth/admin-access'
import {
  buildCanonicalMissingPersonDataFromStagedRecord,
  isPublicMissingPersonEligible,
  mapCsvRowToPublicMissingPerson,
  mapFirestoreRecordToPublicMissingPerson
} from '@/lib/missing-persons/canonical'

// Cache for geocoded locations (fallback to CSV if Firestore is empty)
let geocacheData: Record<string, { lat: number; lon: number; timestamp?: number }> = {}

// Flag to track if we should fall back to CSV
let useFirestore = true

function addGeocodingToFirestoreRecord(item: any): any {
  // Check if record already has coordinates
  if (item.latitude && item.longitude) {
    return item
  }

  // Try to get coordinates from geocache
  const city = item.city || ''
  const state = item.state || ''
  if (city && state) {
    const cacheKey = `${city},${state}`.toLowerCase()
    if (geocacheData[cacheKey]) {
      return {
        ...item,
        latitude: geocacheData[cacheKey].lat,
        longitude: geocacheData[cacheKey].lon
      }
    }
  }

  return item
}

async function getFromFirestore(request: NextRequest) {
  // Load geocache if not already loaded
  if (Object.keys(geocacheData).length === 0) {
    geocacheData = await loadGeocache()
  }

  try {
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '5000')
    const offset = parseInt(searchParams.get('offset') || '0')
    const category = searchParams.get('category')
    const search = searchParams.get('search')

    let result

    if (search) {
      // Search functionality
      const data = await missingPersonsService.search(search, { limit, offset })
      const normalizedData = data
        .map((item: any) => mapFirestoreRecordToPublicMissingPerson(addGeocodingToFirestoreRecord(item)))
        .filter((item): item is MissingPerson => item !== null)
        .filter((item) => isPublicMissingPersonEligible(item))
      result = {
        data: normalizedData,
        meta: {
          total: normalizedData.length,
          limit,
          offset,
          hasMore: normalizedData.length === limit,
          source: 'canonical_firestore'
        }
      }
    } else if (category) {
      // Category filtering
      const data = await missingPersonsService.getByCategory(category, { limit, offset })
      const normalizedData = data
        .map((item: any) => mapFirestoreRecordToPublicMissingPerson(addGeocodingToFirestoreRecord(item)))
        .filter((item): item is MissingPerson => item !== null)
        .filter((item) => isPublicMissingPersonEligible(item))
      result = {
        data: normalizedData,
        meta: {
          total: normalizedData.length,
          limit,
          offset,
          hasMore: normalizedData.length === limit,
          source: 'canonical_firestore'
        }
      }
    } else {
      // Get all with pagination
      const firestoreResult = await missingPersonsService.getAll({ limit, offset })
      const normalizedData = firestoreResult.data
        .map((item: any) => mapFirestoreRecordToPublicMissingPerson(addGeocodingToFirestoreRecord(item)))
        .filter((item): item is MissingPerson => item !== null)
        .filter((item) => isPublicMissingPersonEligible(item))
      
      result = {
        data: normalizedData,
        meta: {
          ...firestoreResult.meta,
          total: normalizedData.length,
          hasMore: normalizedData.length === limit,
          source: 'canonical_firestore'
        }
      }
    }

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Firestore error:', error)
    // Don't throw - let the main function handle fallback
    throw new Error(`Firestore failed: ${error.message}`)
  }
}

async function getFromCSV(request: NextRequest) {
  // Load geocache if not already loaded
  if (Object.keys(geocacheData).length === 0) {
    geocacheData = await loadGeocache()
  }

  const csvPath = path.join(process.cwd(), 'missing-persons.csv')
  
  // Check if file exists
  try {
    await fs.access(csvPath)
  } catch {
    return NextResponse.json({ error: 'CSV file not found' }, { status: 404 })
  }

  // Read and parse CSV
  let csvContent = await fs.readFile(csvPath, 'utf-8')
  
  // Remove BOM if present
  if (csvContent.startsWith('\ufeff')) {
    csvContent = csvContent.slice(1)
  }

  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true
  })

  // Transform records to MissingPerson objects
  const missingPersons: MissingPerson[] = records
    .map((record: any, index: number) => mapCsvRowToPublicMissingPerson(record, index, geocacheData))
    .filter((record: MissingPerson | null): record is MissingPerson => record !== null)
    .filter((record: MissingPerson) => isPublicMissingPersonEligible(record))

  // Apply pagination if requested
  const searchParams = request.nextUrl.searchParams
  const limit = parseInt(searchParams.get('limit') || '5000')
  const offset = parseInt(searchParams.get('offset') || '0')

  const paginatedResults = missingPersons.slice(offset, offset + limit)

  // Add metadata about the full dataset
  return NextResponse.json({
    data: paginatedResults,
    meta: {
      total: missingPersons.length,
      limit,
      offset,
      hasMore: offset + limit < missingPersons.length,
      source: 'curated_csv_fallback'
    }
  })
}

export async function GET(request: NextRequest) {
  try {
    // Try Firestore first if enabled
    if (useFirestore) {
      try {
        console.log('Attempting to fetch from Firestore...')
        return await getFromFirestore(request)
      } catch (error: any) {
        console.warn('Firestore failed, falling back to CSV:', error.message)
        // Disable Firestore for this session if it fails
        useFirestore = false
      }
    }

    // Fallback to CSV
    console.log('Using CSV fallback...')
    return await getFromCSV(request)

  } catch (error: any) {
    console.error('Error processing missing persons request:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch missing persons data',
      details: error.message 
    }, { status: 500 })
  }
}

// POST method for creating new missing person records (admin only)
export async function POST(request: NextRequest) {
  try {
    const access = await requireAdminApiAccess()
    if (!access.ok) {
      return access.response
    }

    const body = await request.json()
    
    if (!useFirestore) {
      return NextResponse.json(
        { error: 'POST functionality requires Firestore to be available' },
        { status: 503 }
      )
    }
    
    const canonicalRecord = buildCanonicalMissingPersonDataFromStagedRecord({
      sourceId: 'api_create',
      sourceRecordId: body.sourceRecordId || body.caseNumber,
      collectedAt: new Date(),
      data: {
        ...body,
        sourceUrl: body.sourceUrl
      }
    })

    if (!canonicalRecord) {
      return NextResponse.json(
        { error: 'Record failed public truth validation' },
        { status: 400 }
      )
    }

    const result = await missingPersonsService.upsertCanonical(canonicalRecord)

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating missing person:', error)
    return NextResponse.json(
      { error: 'Failed to create missing person', details: error.message },
      { status: 500 }
    )
  }
}
