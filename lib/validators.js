/**
 * @fileoverview Validation utilities for environment and runtime checks.
 * @module lib/validators
 */

const config = require('./config');

/**
 * Validates that the runtime environment supports required features.
 * Checks for Node.js version (20+ required by GitHub Actions) and native fetch support.
 * 
 * @throws {Error} If Node.js version is too old or fetch is unavailable.
 */
function validateRuntime() {
  // Check for native fetch (available in Node.js 18+, but we require 20+ for GitHub Actions)
  if (typeof globalThis.fetch === 'undefined') {
    console.error(`This script requires Node.js ${config.MIN_NODE_VERSION}+ (required by GitHub Actions).`);
    process.exit(1);
  }

  // Check Node.js version - must be 20+ for GitHub Actions
  const nodeVersion = process.version.match(/^v(\d+)/);
  if (nodeVersion && parseInt(nodeVersion[1]) < config.MIN_NODE_VERSION) {
    console.error(`This script requires Node.js ${config.MIN_NODE_VERSION}+ (required by GitHub Actions). Current version: ${process.version}`);
    process.exit(1);
  }
}

/**
 * Validates that the script is running in a GitHub Actions environment.
 * Checks for GITHUB_ENV environment variable.
 * 
 * @returns {string} The GITHUB_ENV file path.
 * @throws {Error} If not running in GitHub Actions environment.
 */
function validateGitHubActions() {
  const githubEnv = process.env.GITHUB_ENV;
  if (!githubEnv) {
    console.error('This script must be run in a GitHub Actions environment.');
    process.exit(1);
  }
  return githubEnv;
}

/**
 * Validates required inputs for token retrieval.
 * 
 * @param {string} apiKey - Basis Theory API key.
 * @param {string} tokenId - Token ID to retrieve.
 * @throws {Error} If required inputs are missing.
 */
function validateInputs(apiKey, tokenId) {
  if (!apiKey) {
    console.error('BT_API_KEY is required.');
    process.exit(1);
  }
  if (!tokenId) {
    console.error('TOKEN_ID is required.');
    process.exit(1);
  }
  // Validate token ID format
  validateTokenId(tokenId);
}

/**
 * Validates that a token ID contains only alphanumeric characters and underscores.
 * 
 * @param {string} tokenId - The token ID to validate.
 * @throws {Error} If token ID format is invalid.
 */
function validateTokenId(tokenId) {
  // Token ID must contain only alphanumeric characters and underscores
  const tokenIdRegex = /^[A-Za-z0-9_]+$/;
  if (!tokenIdRegex.test(tokenId)) {
    console.error(
      'TOKEN_ID must contain only alphanumeric characters and underscores. ' +
      `Received: "${tokenId}"`
    );
    process.exit(1);
  }
}

/**
 * Validates that an environment variable name contains only alphanumeric characters and underscores.
 * 
 * @param {string} name - The environment variable name to validate.
 * @throws {Error} If environment variable name format is invalid.
 */
function validateEnvVarName(name) {
  // Environment variable name must contain only alphanumeric characters and underscores
  const envVarRegex = /^[A-Za-z0-9_]+$/;
  if (!envVarRegex.test(name)) {
    throw new Error(
      `Environment variable name must contain only alphanumeric characters and underscores. ` +
      `Received: "${name}"`
    );
  }
}

/**
 * Normalizes an environment variable name to uppercase.
 * 
 * @param {string} name - The environment variable name to normalize.
 * @returns {string} The uppercase environment variable name.
 */
function normalizeEnvVarName(name) {
  return name.toUpperCase();
}

module.exports = {
  validateRuntime,
  validateGitHubActions,
  validateInputs,
  validateTokenId,
  validateEnvVarName,
  normalizeEnvVarName
};

