'use strict'

const {
  failActionHandler,
  isLocationEngland,
  isPlaceEngland,
  isValidLocationSlug,
  hasInvalidCharacters,
  renderNotFound,
  renderLocationNotFound,
  createQueryParametersString,
  getDisambiguationPath,
  filterDisambiguationPlaces
} = require('../../../server/routes/lib/utils')

const englandPlace = (name = 'Leeds') => ({ name, slug: name.toLowerCase(), isEngland: { is_england: true } })
const nonEnglandPlace = (name = 'Cardiff') => ({ name, slug: name.toLowerCase(), isEngland: { is_england: false } })

const createToolkit = () => {
  const takeover = jest.fn().mockReturnValue('takeover-response')
  return {
    takeover,
    h: {
      redirect: jest.fn().mockReturnValue({ takeover }),
      view: jest.fn().mockReturnValue({ takeover })
    }
  }
}

describe('Route lib - utils', () => {
  describe('hasInvalidCharacters', () => {
    it('is truthy when a query was supplied but no location survived sanitisation', () => {
      expect(hasInvalidCharacters('', '!!!')).toBeTruthy()
    })

    it('is falsy when a location is present', () => {
      expect(hasInvalidCharacters('leeds', 'leeds')).toBeFalsy()
    })

    it('is falsy when neither location nor query is present', () => {
      expect(hasInvalidCharacters('', '')).toBeFalsy()
    })
  })

  describe('isLocationEngland', () => {
    it.each(['england', 'England', 'ENGLAND'])('matches "%s"', (location) => {
      expect(isLocationEngland(location)).toBeTruthy()
    })

    it.each(['englandshire', 'new england', 'leeds', ''])('does not match "%s"', (location) => {
      expect(isLocationEngland(location)).toBeFalsy()
    })
  })

  describe('isPlaceEngland', () => {
    it('is true for a place in England', () => {
      expect(isPlaceEngland(englandPlace())).toBe(true)
    })

    it('is false for a place outside England', () => {
      expect(isPlaceEngland(nonEnglandPlace())).toBe(false)
    })

    it('is falsy when there is no place', () => {
      expect(isPlaceEngland(undefined)).toBeFalsy()
    })
  })

  describe('isValidLocationSlug', () => {
    it('is true when the location matches the place slug', () => {
      expect(isValidLocationSlug('leeds', englandPlace())).toBe(true)
    })

    it('is false when the location differs from the place slug', () => {
      expect(isValidLocationSlug('Leeds', englandPlace())).toBe(false)
    })

    it('is false when there is no place', () => {
      expect(isValidLocationSlug('leeds', undefined)).toBe(false)
    })
  })

  describe('filterDisambiguationPlaces', () => {
    it('returns all places when the first is in England', () => {
      const places = [englandPlace(), nonEnglandPlace()]
      expect(filterDisambiguationPlaces(places)).toBe(places)
    })

    it('returns no places when the first is outside England', () => {
      expect(filterDisambiguationPlaces([nonEnglandPlace(), englandPlace()])).toEqual([])
    })

    it('returns no places when the list is empty', () => {
      expect(filterDisambiguationPlaces([])).toEqual([])
    })
  })

  describe('getDisambiguationPath', () => {
    it('returns null when there is no place', () => {
      expect(getDisambiguationPath(undefined, 'leeds')).toBeNull()
    })

    it('returns a path when the place name matches the location case-insensitively', () => {
      expect(getDisambiguationPath(englandPlace('Leeds'), 'LEEDS')).toBe('/Leeds')
    })

    it('returns a query string when the place name differs from the location', () => {
      expect(getDisambiguationPath(englandPlace('Leeds'), 'leeds city')).toBe('?q=Leeds')
    })
  })

  describe('createQueryParametersString', () => {
    it('drops q and location and keeps other parameters', () => {
      expect(createQueryParametersString({ q: 'leeds', location: 'leeds', 'rloi-id': '1234', 'rain-gauge-id': 'abc' }))
        .toBe('?rloi-id=1234&rain-gauge-id=abc')
    })

    it('returns an empty string when only q and location are supplied', () => {
      expect(createQueryParametersString({ q: 'leeds', location: 'leeds' })).toBe('')
    })

    it('does not encode parameter values', () => {
      expect(createQueryParametersString({ group: 'a b' })).toBe('?group=a b')
    })
  })

  describe('renderNotFound', () => {
    it('returns a boom 404 naming the location', () => {
      const error = renderNotFound('atlantis')
      expect(error.isBoom).toBe(true)
      expect(error.output.statusCode).toBe(404)
      expect(error.message).toBe('Location atlantis not found')
    })
  })

  describe('renderLocationNotFound', () => {
    it('renders the location-not-found view and takes over the response', () => {
      const { h, takeover } = createToolkit()

      const result = renderLocationNotFound('river-and-sea-levels', 'atlantis', h)

      expect(h.view).toHaveBeenCalledWith('location-not-found', {
        pageTitle: 'Error: Find location - Check for flooding',
        href: 'river-and-sea-levels',
        location: 'atlantis'
      })
      expect(takeover).toHaveBeenCalled()
      expect(result).toBe('takeover-response')
    })
  })

  describe('failActionHandler', () => {
    const createRequest = ({ query = {}, payload } = {}) => ({
      query,
      payload,
      logger: { warn: jest.fn() }
    })

    it('logs a warning', () => {
      const { h } = createToolkit()
      const request = createRequest()

      failActionHandler(request, h, 'river-and-sea-levels')

      expect(request.logger.warn).toHaveBeenCalledWith({
        situation: 'Location search error: Invalid or no string input.'
      })
    })

    it('redirects to the page when no location was supplied', () => {
      const { h, takeover } = createToolkit()

      const result = failActionHandler(createRequest(), h, 'river-and-sea-levels')

      expect(h.redirect).toHaveBeenCalledWith('river-and-sea-levels')
      expect(h.view).not.toHaveBeenCalled()
      expect(takeover).toHaveBeenCalled()
      expect(result).toBe('takeover-response')
    })

    it('renders location not found using the query string location', () => {
      const { h } = createToolkit()

      failActionHandler(createRequest({ query: { q: 'atlantis' } }), h, 'alerts-and-warnings')

      expect(h.redirect).not.toHaveBeenCalled()
      expect(h.view).toHaveBeenCalledWith('location-not-found', expect.objectContaining({
        href: 'alerts-and-warnings',
        location: 'atlantis'
      }))
    })

    it('renders location not found using the payload location', () => {
      const { h } = createToolkit()

      failActionHandler(createRequest({ payload: { location: 'atlantis' } }), h, 'alerts-and-warnings')

      expect(h.view).toHaveBeenCalledWith('location-not-found', expect.objectContaining({ location: 'atlantis' }))
    })

    it('prefers the query string location over the payload location', () => {
      const { h } = createToolkit()

      failActionHandler(createRequest({ query: { q: 'from-query' }, payload: { location: 'from-payload' } }), h, 'alerts-and-warnings')

      expect(h.view).toHaveBeenCalledWith('location-not-found', expect.objectContaining({ location: 'from-query' }))
    })
  })
})
