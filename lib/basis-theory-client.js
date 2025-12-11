/**
 * @fileoverview Basis Theory API client for token retrieval.
 * @module lib/basis-theory-client
 */

const config = require('./config');

/**
 * Basis Theory API client.
 * Handles communication with the Basis Theory API for token retrieval.
 * 
 * Uses the Basis Theory REST API to fetch tokens by ID. Supports proper
 * error handling for various HTTP status codes.
 */
class BasisTheoryClient {
  /**
   * Creates a new Basis Theory API client.
   * 
   * @param {string} apiKey - Basis Theory API key.
   */
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = config.BASIS_THEORY_API_URL;
    this.headers = {
      'BT-API-KEY': apiKey,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Fetches a token by ID from the Basis Theory API.
   * 
   * @async
   * @param {string} tokenId - The token ID to retrieve.
   * @returns {Promise<object|null>} The token object or null if not found (404).
   * @throws {Error} For non-404 HTTP errors.
   */
  async getToken(tokenId) {
    const url = `${this.baseUrl}/tokens/${tokenId}`;
    const response = await fetch(url, { headers: this.headers });

    if (response.ok) {
      return await response.json();
    } else if (response.status === 404) {
      return null;
    } else {
      const errorText = await response.text();
      throw new Error(`Failed to get token: ${response.status} ${errorText}`);
    }
  }

  /**
   * Retrieves a token and validates it exists.
   * 
   * @async
   * @param {string} tokenId - The token ID to retrieve.
   * @returns {Promise<object>} The token object.
   * @throws {Error} If token is not found or retrieval fails.
   */
  async retrieveToken(tokenId) {
    const token = await this.getToken(tokenId);
    if (!token) {
      throw new Error(
        `Token with ID "${tokenId}" not found. ` +
        'Ensure the token exists and the API key has access.'
      );
    }
    return token;
  }
}

module.exports = BasisTheoryClient;

