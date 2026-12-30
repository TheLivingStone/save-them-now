import { BaseCollector } from './BaseCollector'
import { CollectedRecord } from '../types'

interface NamusSearchResponse {
  results: NamusCase[]
  total: number
  page: number
  hasMore: boolean
}

interface NamusCase {
  id: number
  subjectIdentification: {
    caseNumber: string
    ncicNumber?: string
    firstName?: string
    lastName?: string
    middleName?: string
    nicknames?: string[]
  }
  demographics: {
    estimatedAge?: number
    ageText?: string
    sex?: string
    race?: string[]
    ethnicity?: string
  }
  caseInformation: {
    createdDate: string
    modifiedDate: string
    reportedDate?: string
    circumstances?: string
    status?: string
  }
  physicalDescription?: {
    height?: string
    weight?: string
    hairColor?: string
    eyeColor?: string
  }
  location: {
    lastSeenCity?: string
    lastSeenCounty?: string
    lastSeenState?: string
    lastSeenCountry?: string
  }
  coordinates?: {
    latitude?: number
    longitude?: number
  }
  images?: Array<{
    url: string
    type: string
    description?: string
  }>
}

export class NamusCollector extends BaseCollector {
  private readonly maxRecordsPerBatch = 50
  private readonly maxTotalRecords = 500 // Limit for scraper to prevent overwhelming system
  private readonly baseSearchUrl = 'https://namus.nij.ojp.gov/MissingPersons/Search'

  async collect(): Promise<CollectedRecord[]> {
    console.log(`🔍 Starting NamUs collection (web scraper mode)...`)
    console.warn('⚠️ NamUs requires web scraping - API endpoints are not publicly available')

    const records: CollectedRecord[] = []

    try {
      // Strategy: Fetch NamUs search page and parse visible data
      // Note: Full scraping would require Puppeteer/Selenium for dynamic content
      // This is a simplified approach for demonstration

      const searchPageRecords = await this.collectFromSearchPage()
      records.push(...searchPageRecords)

      console.log(`✅ NamUs collection complete: ${records.length} records (web scraping)`)
      console.log(`💡 Note: For full NamUs data access, consider:`)
      console.log(`   1. Using catalog.data.gov NamUs dataset API`)
      console.log(`   2. Implementing Puppeteer for dynamic content`)
      console.log(`   3. Contacting NamUs for official API access`)

      return records

    } catch (error) {
      console.error('❌ NamUs collection failed:', error)
      console.warn('⚠️ NamUs web scraping requires additional tools (Puppeteer/Selenium)')
      console.warn('⚠️ Consider alternative: catalog.data.gov NamUs dataset')
      throw error
    }
  }

  private async collectFromSearchPage(): Promise<CollectedRecord[]> {
    try {
      console.log('📄 Attempting to fetch NamUs search page...')

      const response = await this.makeRequest(this.baseSearchUrl, {
        headers: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'User-Agent': 'Mozilla/5.0 (compatible; SaveThemNow/2.0; +https://savethemnow.jesus)'
        }
      })

      const html = await response.text()

      // Check if we got actual HTML
      if (!html || html.length < 1000) {
        console.warn('⚠️ NamUs page returned minimal content - may require authentication')
        return []
      }

      // Parse any visible case data from the page
      // Note: Most NamUs data is loaded dynamically via JavaScript
      const records = this.parseSearchPageHTML(html)

      if (records.length === 0) {
        console.warn('⚠️ No records found on NamUs search page')
        console.warn('⚠️ NamUs likely requires JavaScript execution (use Puppeteer)')
      }

      return records

    } catch (error) {
      console.error('❌ Failed to fetch NamUs search page:', error)
      return []
    }
  }

  private parseSearchPageHTML(html: string): CollectedRecord[] {
    const records: CollectedRecord[] = []

    // Basic HTML parsing - extract any visible case information
    // This is limited because NamUs uses dynamic JavaScript loading

    // Look for case numbers in the HTML
    const caseNumberRegex = /MP-?\d{5,}/gi
    const caseNumbers = html.match(caseNumberRegex) || []

    console.log(`📊 Found ${caseNumbers.length} case number references in HTML`)

    // For each unique case number found, create a basic record
    const uniqueCases = [...new Set(caseNumbers)]

    for (const caseNumber of uniqueCases.slice(0, this.maxRecordsPerBatch)) {
      try {
        // Create a minimal record with case number
        // Additional details would require individual case page scraping
        const record = this.createCollectedRecord(
          caseNumber,
          'missing_person',
          {
            caseNumber,
            source: 'NamUs',
            sourceUrl: `https://namus.nij.ojp.gov/MissingPersons/Case#/${caseNumber}`,
            status: 'Active',
            category: 'Missing Person',
            scrapedData: true,
            limitedInformation: true,
            note: 'Partial data from search page - full details require case-specific scraping'
          }
        )

        records.push(record)
      } catch (error) {
        console.warn(`⚠️ Error creating record for ${caseNumber}:`, error)
      }
    }

    return records
  }

  private async collectBatch(page: number, pageSize: number): Promise<CollectedRecord[]> {
    // Legacy API method - kept for reference but not functional
    console.warn('⚠️ NamUs API method deprecated - use web scraping or data.gov API')
    return []
  }

  private normalizeNamusCase(namusCase: NamusCase): any {
    // Extract and normalize data to our standard format
    const rawData = {
      id: namusCase.id,
      caseNumber: namusCase.subjectIdentification.caseNumber,
      ncicNumber: namusCase.subjectIdentification.ncicNumber,
      
      // Name information
      firstName: namusCase.subjectIdentification.firstName,
      lastName: namusCase.subjectIdentification.lastName,
      middleName: namusCase.subjectIdentification.middleName,
      nicknames: namusCase.subjectIdentification.nicknames,
      
      // Demographics
      age: namusCase.demographics.estimatedAge,
      ageText: namusCase.demographics.ageText,
      sex: namusCase.demographics.sex,
      race: namusCase.demographics.race,
      ethnicity: namusCase.demographics.ethnicity,
      
      // Physical description
      height: namusCase.physicalDescription?.height,
      weight: namusCase.physicalDescription?.weight,
      hairColor: namusCase.physicalDescription?.hairColor,
      eyeColor: namusCase.physicalDescription?.eyeColor,
      
      // Location
      city: namusCase.location.lastSeenCity,
      county: namusCase.location.lastSeenCounty,
      state: namusCase.location.lastSeenState,
      country: namusCase.location.lastSeenCountry,
      
      // Coordinates if available
      latitude: namusCase.coordinates?.latitude,
      longitude: namusCase.coordinates?.longitude,
      
      // Dates
      dateMissing: namusCase.caseInformation.reportedDate,
      dateReported: namusCase.caseInformation.reportedDate,
      dateCreated: namusCase.caseInformation.createdDate,
      dateModified: namusCase.caseInformation.modifiedDate,
      
      // Case information
      status: namusCase.caseInformation.status,
      circumstances: namusCase.caseInformation.circumstances,
      
      // Images
      images: namusCase.images || [],
      
      // Source information
      sourceUrl: `https://www.namus.gov/MissingPersons/Case#/${namusCase.id}`,
      source: 'NamUs'
    }

    return this.normalizePersonData(rawData)
  }

  private getDateDaysAgo(days: number): string {
    const date = new Date()
    date.setDate(date.getDate() - days)
    return date.toISOString().split('T')[0] // YYYY-MM-DD format
  }

  // Alternative collection method for specific searches
  async collectByState(stateAbbr: string): Promise<CollectedRecord[]> {
    console.log(`🔍 Collecting NamUs records for state: ${stateAbbr}`)
    
    const searchParams = {
      take: this.maxRecordsPerBatch,
      skip: 0,
      orderBy: 'modifiedDate',
      orderDirection: 'desc'
    }

    const url = new URL(this.source.baseUrl)
    Object.entries(searchParams).forEach(([key, value]) => {
      url.searchParams.append(key, String(value))
    })

    const response = await this.makeRequest(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        caseStatus: ['Open', 'Active'],
        state: [stateAbbr],
        modifiedDateFrom: this.getDateDaysAgo(90) // Last 90 days for state-specific
      })
    })

    const data: NamusSearchResponse = await response.json()
    const records: CollectedRecord[] = []

    if (data.results && Array.isArray(data.results)) {
      for (const namusCase of data.results) {
        try {
          const normalizedData = this.normalizeNamusCase(namusCase)
          const record = this.createCollectedRecord(
            String(namusCase.id),
            'missing_person',
            normalizedData
          )
          records.push(record)
        } catch (error) {
          console.warn(`⚠️ Error processing NamUs case ${namusCase.id}:`, error)
        }
      }
    }

    console.log(`✅ NamUs ${stateAbbr}: Collected ${records.length} records`)
    return records
  }

  // Method to get case details for specific case
  async getCaseDetails(caseId: string): Promise<CollectedRecord | null> {
    try {
      const detailUrl = `${this.source.baseUrl.replace('/Search', '')}/Cases/${caseId}`
      const response = await this.makeRequest(detailUrl)
      const caseData = await response.json()

      if (caseData) {
        const normalizedData = this.normalizeNamusCase(caseData)
        return this.createCollectedRecord(
          caseId,
          'missing_person',
          normalizedData
        )
      }

      return null
    } catch (error) {
      console.warn(`⚠️ Error getting NamUs case details for ${caseId}:`, error)
      return null
    }
  }
}