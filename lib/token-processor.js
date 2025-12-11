/**
 * @fileoverview Token data processing utilities.
 * Handles parsing and validation of token data.
 * @module lib/token-processor
 */

const { validateEnvVarName, normalizeEnvVarName } = require('./validators');

/**
 * Processes token data and extracts environment variables.
 * Supports both simple string data and JSON parsing.
 * 
 * All environment variable names are normalized to uppercase and validated
 * to contain only alphanumeric characters and underscores.
 * 
 * @param {*} tokenData - The token data (string, object, etc.).
 * @param {string} tokenId - The token ID (used as env var name if not parsing JSON).
 * @param {boolean} parseJson - Whether to parse the data as JSON.
 * @returns {Object<string, string>} Object with env var names as keys (uppercase) and values as values.
 * @throws {Error} If JSON parsing fails, data is invalid, or env var names are invalid.
 */
function processTokenData(tokenData, tokenId, parseJson) {
  if (parseJson) {
    return processJsonTokenData(tokenData, tokenId);
  } else {
    return processSimpleTokenData(tokenData, tokenId);
  }
}

/**
 * Processes simple token data (non-JSON).
 * Returns a single environment variable named after the token ID.
 * The key is normalized to uppercase and validated.
 * 
 * @param {*} tokenData - The token data.
 * @param {string} tokenId - The token ID (used as the environment variable key).
 * @returns {Object<string, string>} Object with one key-value pair where key = uppercase tokenId.
 * @throws {Error} If tokenId format is invalid.
 */
function processSimpleTokenData(tokenData, tokenId) {
  // Validate and normalize the token ID to uppercase
  validateEnvVarName(tokenId);
  const normalizedKey = normalizeEnvVarName(tokenId);
  
  const result = {};
  result[normalizedKey] = String(tokenData);
  return result;
}

/**
 * Processes JSON token data.
 * Parses the data as JSON and extracts key-value pairs.
 * 
 * Each key in the JSON object becomes an environment variable name,
 * and each value becomes the environment variable value (converted to string).
 * 
 * @param {*} tokenData - The token data (string or object).
 * @param {string} tokenId - The token ID (for error messages).
 * @returns {Object<string, string>} Object with env var names as keys and values as values.
 * @throws {Error} If JSON parsing fails or data is invalid (not an object, null, or array).
 */
function processJsonTokenData(tokenData, tokenId) {
  let parsedData;
  
  try {
    // Handle both string JSON and already-parsed JSON objects
    parsedData = typeof tokenData === 'string' 
      ? JSON.parse(tokenData) 
      : tokenData;
  } catch (parseErr) {
    throw new Error(`Failed to parse token data as JSON: ${parseErr.message}`);
  }

  // Validate that parsed data is a non-array object (key-value pairs)
  // Arrays and null are not valid for environment variable mapping
  if (typeof parsedData !== 'object' || parsedData === null || Array.isArray(parsedData)) {
    throw new Error('Parsed token data must be a non-array object (key-value pairs).');
  }

  // Convert all values to strings and normalize keys to uppercase
  // Validate that each key is a valid environment variable name
  const result = {};
  for (const [key, val] of Object.entries(parsedData)) {
    // Validate the key format
    validateEnvVarName(key);
    // Normalize to uppercase
    const normalizedKey = normalizeEnvVarName(key);
    result[normalizedKey] = String(val);
  }

  return result;
}

module.exports = {
  processTokenData,
  processSimpleTokenData,
  processJsonTokenData
};

