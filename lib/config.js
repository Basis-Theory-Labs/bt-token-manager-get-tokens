/**
 * @fileoverview Configuration constants for the Basis Theory Token Retriever.
 * @module lib/config
 */

/**
 * Basis Theory API base URL.
 * @type {string}
 */
const BASIS_THEORY_API_URL = 'https://api.basistheory.com';

/**
 * Minimum required Node.js version (required by GitHub Actions).
 * Node.js 20 is the current LTS version used by GitHub Actions.
 * @type {number}
 */
const MIN_NODE_VERSION = 20;

/**
 * Environment variable name for tracking temporary variables.
 * @type {string}
 */
const TEMP_VARS_ENV_NAME = 'BT_TEMP_VARS';

/**
 * Prefix for GitHub Actions INPUT environment variables.
 * @type {string}
 */
const INPUT_PREFIX = 'INPUT_';

module.exports = {
  BASIS_THEORY_API_URL,
  MIN_NODE_VERSION,
  TEMP_VARS_ENV_NAME,
  INPUT_PREFIX
};

