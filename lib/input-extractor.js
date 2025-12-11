/**
 * @fileoverview Input extraction utilities for GitHub Actions.
 * Supports both direct environment variables and INPUT_ prefixed variables.
 * @module lib/input-extractor
 */

const config = require('./config');

/**
 * Extracts a value from environment variables.
 * Checks both direct env var and INPUT_ prefixed variant (GitHub Actions convention).
 * 
 * @param {string} name - The environment variable name.
 * @returns {string|undefined} The value if found, undefined otherwise.
 */
function getEnvVar(name) {
  return process.env[name] || process.env[`${config.INPUT_PREFIX}${name}`];
}

/**
 * Extracts a boolean value from environment variables.
 * Returns true if the value is the string 'true' (case-sensitive).
 * 
 * @param {string} name - The environment variable name.
 * @returns {boolean} True if the value is 'true', false otherwise.
 */
function getBooleanEnvVar(name) {
  const value = getEnvVar(name);
  return value === 'true';
}

/**
 * Extracted inputs from the environment.
 * @typedef {Object} ActionInputs
 * @property {string|undefined} apiKey - Basis Theory API key.
 * @property {string|undefined} tokenId - Token ID to retrieve.
 * @property {boolean} parseJson - Whether to parse token data as JSON.
 * @property {boolean} isCleanup - Whether to run in cleanup mode.
 */

/**
 * Extracts all action inputs from environment variables.
 * GitHub Actions converts input names to uppercase and replaces hyphens with underscores,
 * then prefixes them with INPUT_. Also supports legacy format for backward compatibility.
 * 
 * @returns {ActionInputs} The extracted inputs.
 */
function extractInputs() {
  return {
    // GitHub Actions format: INPUT_BT_API_KEY or legacy BT_API_KEY
    apiKey: getEnvVar('BT_API_KEY') || process.env.INPUT_BT_API_KEY,
    // GitHub Actions format: INPUT_TOKEN_ID or legacy TOKEN_ID
    tokenId: getEnvVar('TOKEN_ID') || process.env.INPUT_TOKEN_ID,
    // GitHub Actions format: INPUT_PARSE_JSON or legacy PARSE_JSON
    parseJson: getBooleanEnvVar('PARSE_JSON') || process.env.INPUT_PARSE_JSON === 'true',
    // GitHub Actions format: INPUT_CLEANUP or legacy CLEANUP
    isCleanup: getBooleanEnvVar('CLEANUP') || process.env.INPUT_CLEANUP === 'true'
  };
}

module.exports = {
  getEnvVar,
  getBooleanEnvVar,
  extractInputs
};

