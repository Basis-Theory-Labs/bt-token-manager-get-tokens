/**
 * @fileoverview Configuration constants for the Basis Theory Token Retriever.
 * @module lib/config
 */

const fs = require('fs');
const path = require('path');

/**
 * Reads the version from version.txt file in the repository root.
 * 
 * @returns {string} The version string (e.g., "1.0.0").
 * @throws {Error} If version.txt cannot be read.
 */
function getVersion() {
  const versionPath = path.resolve(__dirname, '..', 'version.txt');
  
  const versionContent = fs.readFileSync(versionPath, 'utf8');
  if (!versionContent) {
    throw new Error(`Version file is empty or could not be read at: ${versionPath}`);
  }
  
  const version = versionContent.trim();
  if (!version) {
    throw new Error(`Version file contains only whitespace at: ${versionPath}`);
  }
  
  return version;
}

/**
 * Application version (read from version.txt in repository root).
 * @type {string}
 */
const VERSION = getVersion();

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
  VERSION,
  BASIS_THEORY_API_URL,
  MIN_NODE_VERSION,
  TEMP_VARS_ENV_NAME,
  INPUT_PREFIX
};

