/**
 * @fileoverview Tests for Basis Theory API client.
 * 
 * Tests the BasisTheoryClient class which handles:
 * - API client initialization with API key
 * - Token retrieval from Basis Theory API
 * - HTTP error handling (404, 403, 500, etc.)
 * - Token validation and error messages
 * 
 * Uses mocked fetch API to avoid actual network calls during testing.
 * 
 * @module __tests__/basis-theory-client.test
 */

const { BasisTheoryClient } = require('../lib');
const { config } = require('../lib');

// Mock fetch globally to avoid actual network calls
global.fetch = jest.fn();

describe('BasisTheoryClient', () => {
  let client;
  const apiKey = 'test-api-key';

  // Setup: Create a new client instance before each test
  // Clear fetch mocks to ensure test isolation
  beforeEach(() => {
    client = new BasisTheoryClient(apiKey);
    fetch.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with API key and correct base URL', () => {
      expect(client.apiKey).toBe(apiKey);
      expect(client.baseUrl).toBe(config.BASIS_THEORY_API_URL);
      expect(client.headers).toEqual({
        'BT-API-KEY': apiKey,
        'Content-Type': 'application/json'
      });
    });
  });

  describe('getToken', () => {
    it('should return token data on successful request', async () => {
      const mockToken = { id: 'token-123', data: 'secret-value' };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockToken
      });

      const result = await client.getToken('token-123');
      expect(result).toEqual(mockToken);
      expect(fetch).toHaveBeenCalledWith(
        `${config.BASIS_THEORY_API_URL}/tokens/token-123`,
        { headers: client.headers }
      );
    });

    it('should return null on 404 response', async () => {
      // 404 indicates token not found - getToken returns null (not an error)
      // retrieveToken will throw an error for 404
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      const result = await client.getToken('non-existent');
      expect(result).toBeNull();
    });

    it('should throw error on non-404 error response', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'Internal Server Error'
      });

      await expect(client.getToken('token-123')).rejects.toThrow(
        'Failed to get token: 500 Internal Server Error'
      );
    });

    it('should throw error on 403 response', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        text: async () => 'Forbidden'
      });

      await expect(client.getToken('token-123')).rejects.toThrow(
        'Failed to get token: 403 Forbidden'
      );
    });
  });

  describe('retrieveToken', () => {
    it('should return token when found', async () => {
      const mockToken = { id: 'token-123', data: 'secret-value' };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockToken
      });

      const result = await client.retrieveToken('token-123');
      expect(result).toEqual(mockToken);
    });

    it('should throw error when token is not found (404)', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      await expect(client.retrieveToken('non-existent')).rejects.toThrow(
        'Token with ID "non-existent" not found'
      );
    });

    it('should throw error with helpful message when token not found', async () => {
      // retrieveToken should throw a descriptive error for 404 responses
      // The error message should help users troubleshoot the issue
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      try {
        await client.retrieveToken('missing-token');
      } catch (error) {
        expect(error.message).toContain('Token with ID "missing-token" not found');
        expect(error.message).toContain('Ensure the token exists and the API key has access');
      }
    });
  });
});

