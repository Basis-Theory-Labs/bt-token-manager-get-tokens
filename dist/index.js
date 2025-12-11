'use strict';

var require$$0 = require('fs');
var require$$1 = require('crypto');

function getDefaultExportFromCjs (x) {
	return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, 'default') ? x['default'] : x;
}

var bt_gh_secrets_action = {};

/**
 * @fileoverview Configuration constants for the Basis Theory Token Retriever.
 * @module lib/config
 */

var config;
var hasRequiredConfig;

function requireConfig () {
	if (hasRequiredConfig) return config;
	hasRequiredConfig = 1;
	/**
	 * Basis Theory API base URL.
	 * @type {string}
	 */
	const BASIS_THEORY_API_URL = 'https://api.basistheory.com';

	/**
	 * Minimum required Node.js version (for native fetch support).
	 * @type {number}
	 */
	const MIN_NODE_VERSION = 18;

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

	config = {
	  BASIS_THEORY_API_URL,
	  MIN_NODE_VERSION,
	  TEMP_VARS_ENV_NAME,
	  INPUT_PREFIX
	};
	return config;
}

/**
 * @fileoverview Validation utilities for environment and runtime checks.
 * @module lib/validators
 */

var validators;
var hasRequiredValidators;

function requireValidators () {
	if (hasRequiredValidators) return validators;
	hasRequiredValidators = 1;
	const config = requireConfig();

	/**
	 * Validates that the runtime environment supports required features.
	 * Checks for Node.js version and native fetch support.
	 * 
	 * @throws {Error} If Node.js version is too old or fetch is unavailable.
	 */
	function validateRuntime() {
	  // Check for native fetch (Node.js 18+)
	  if (typeof globalThis.fetch === 'undefined') {
	    console.error(`This script requires Node.js ${config.MIN_NODE_VERSION}+ for native fetch support.`);
	    process.exit(1);
	  }

	  // Optional: Check Node.js version more precisely
	  const nodeVersion = process.version.match(/^v(\d+)/);
	  if (nodeVersion && parseInt(nodeVersion[1]) < config.MIN_NODE_VERSION) {
	    console.error(`This script requires Node.js ${config.MIN_NODE_VERSION}+. Current version: ${process.version}`);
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
	}

	validators = {
	  validateRuntime,
	  validateGitHubActions,
	  validateInputs
	};
	return validators;
}

/**
 * @fileoverview Input extraction utilities for GitHub Actions.
 * Supports both direct environment variables and INPUT_ prefixed variables.
 * @module lib/input-extractor
 */

var inputExtractor;
var hasRequiredInputExtractor;

function requireInputExtractor () {
	if (hasRequiredInputExtractor) return inputExtractor;
	hasRequiredInputExtractor = 1;
	const config = requireConfig();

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

	inputExtractor = {
	  getEnvVar,
	  getBooleanEnvVar,
	  extractInputs
	};
	return inputExtractor;
}

/**
 * @fileoverview Basis Theory API client for token retrieval.
 * @module lib/basis-theory-client
 */

var basisTheoryClient;
var hasRequiredBasisTheoryClient;

function requireBasisTheoryClient () {
	if (hasRequiredBasisTheoryClient) return basisTheoryClient;
	hasRequiredBasisTheoryClient = 1;
	const config = requireConfig();

	/**
	 * Basis Theory API client.
	 * Handles communication with the Basis Theory API.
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

	basisTheoryClient = BasisTheoryClient;
	return basisTheoryClient;
}

/**
 * @fileoverview Environment variable manager for GitHub Actions.
 * Handles setting, masking, and cleanup of environment variables.
 * @module lib/env-manager
 */

var envManager;
var hasRequiredEnvManager;

function requireEnvManager () {
	if (hasRequiredEnvManager) return envManager;
	hasRequiredEnvManager = 1;
	const fs = require$$0;
	const crypto = require$$1;
	const config = requireConfig();

	/**
	 * Environment variable manager for GitHub Actions.
	 * Manages setting, masking, and cleanup of environment variables.
	 */
	class EnvManager {
	  /**
	   * Creates a new environment variable manager.
	   * 
	   * @param {string} githubEnvPath - Path to the GITHUB_ENV file.
	   */
	  constructor(githubEnvPath) {
	    this.githubEnvPath = githubEnvPath;
	    this.trackedVars = [];
	  }

	  /**
	   * Sets a single environment variable in GitHub Actions.
	   * Masks the value in logs and uses a unique delimiter for multiline safety.
	   * 
	   * @param {string} name - The env var name.
	   * @param {string} value - The value to set (will be stringified if needed).
	   */
	  setEnvVar(name, value) {
	    const stringValue = String(value);
	    
	    // Mask the value in GitHub Actions logs
	    console.log(`::add-mask::${stringValue}`);
	    
	    // Generate a unique delimiter for multiline safety
	    const delim = `BT_DELIM_${crypto.randomUUID().replace(/-/g, '')}`;
	    
	    // Write to GITHUB_ENV using heredoc syntax
	    fs.appendFileSync(this.githubEnvPath, `${name}<<${delim}\n`);
	    fs.appendFileSync(this.githubEnvPath, `${stringValue}\n`);
	    fs.appendFileSync(this.githubEnvPath, `${delim}\n`);
	    
	    // Track for cleanup
	    this.trackedVars.push(name);
	  }

	  /**
	   * Sets multiple environment variables from a key-value object.
	   * 
	   * @param {Object<string, string>} vars - Object with env var names as keys and values as values.
	   */
	  setEnvVars(vars) {
	    for (const [name, value] of Object.entries(vars)) {
	      this.setEnvVar(name, value);
	    }
	  }

	  /**
	   * Saves the list of tracked variables to GITHUB_ENV for later cleanup.
	   * Should be called after setting all variables.
	   */
	  saveTrackedVars() {
	    if (this.trackedVars.length > 0) {
	      fs.appendFileSync(
	        this.githubEnvPath,
	        `${config.TEMP_VARS_ENV_NAME}=${this.trackedVars.join(',')}\n`
	      );
	    }
	  }

	  /**
	   * Unsets all tracked environment variables.
	   * Reads from BT_TEMP_VARS environment variable.
	   */
	  cleanup() {
	    const tempVarsStr = process.env[config.TEMP_VARS_ENV_NAME];
	    if (!tempVarsStr) {
	      return;
	    }

	    const varsToUnset = tempVarsStr
	      .split(',')
	      .map(v => v.trim())
	      .filter(v => v);

	    for (const varName of varsToUnset) {
	      // Unset by setting to empty
	      fs.appendFileSync(this.githubEnvPath, `${varName}=\n`);
	    }

	    // Unset the tracker
	    fs.appendFileSync(this.githubEnvPath, `${config.TEMP_VARS_ENV_NAME}=\n`);
	  }
	}

	envManager = EnvManager;
	return envManager;
}

/**
 * @fileoverview Token data processing utilities.
 * Handles parsing and validation of token data.
 * @module lib/token-processor
 */

var tokenProcessor;
var hasRequiredTokenProcessor;

function requireTokenProcessor () {
	if (hasRequiredTokenProcessor) return tokenProcessor;
	hasRequiredTokenProcessor = 1;
	/**
	 * Processes token data and extracts environment variables.
	 * Supports both simple string data and JSON parsing.
	 * 
	 * @param {*} tokenData - The token data (string, object, etc.).
	 * @param {string} tokenId - The token ID (used as env var name if not parsing JSON).
	 * @param {boolean} parseJson - Whether to parse the data as JSON.
	 * @returns {Object<string, string>} Object with env var names as keys and values as values.
	 * @throws {Error} If JSON parsing fails or data is invalid.
	 */
	function processTokenData(tokenData, tokenId, parseJson) {
	  if (parseJson) {
	    return processJsonTokenData(tokenData);
	  } else {
	    return processSimpleTokenData(tokenData, tokenId);
	  }
	}

	/**
	 * Processes simple token data (non-JSON).
	 * Returns a single environment variable named after the token ID.
	 * The key is the value of tokenId, and the value is the token data.
	 * 
	 * @param {*} tokenData - The token data.
	 * @param {string} tokenId - The token ID (used as the environment variable key).
	 * @returns {Object<string, string>} Object with one key-value pair where key = tokenId value.
	 */
	function processSimpleTokenData(tokenData, tokenId) {
	  const result = {};
	  result[tokenId] = String(tokenData);
	  return result;
	}

	/**
	 * Processes JSON token data.
	 * Parses the data as JSON and extracts key-value pairs.
	 * 
	 * @param {*} tokenData - The token data (string or object).
	 * @param {string} tokenId - The token ID (for error messages).
	 * @returns {Object<string, string>} Object with env var names as keys and values as values.
	 * @throws {Error} If JSON parsing fails or data is invalid.
	 */
	function processJsonTokenData(tokenData, tokenId) {
	  let parsedData;
	  
	  try {
	    // Handle both string and already-parsed JSON
	    parsedData = typeof tokenData === 'string' 
	      ? JSON.parse(tokenData) 
	      : tokenData;
	  } catch (parseErr) {
	    throw new Error(`Failed to parse token data as JSON: ${parseErr.message}`);
	  }

	  // Validate that parsed data is a non-array object
	  if (typeof parsedData !== 'object' || parsedData === null || Array.isArray(parsedData)) {
	    throw new Error('Parsed token data must be a non-array object (key-value pairs).');
	  }

	  // Convert all values to strings
	  const result = {};
	  for (const [key, val] of Object.entries(parsedData)) {
	    result[key] = String(val);
	  }

	  return result;
	}

	tokenProcessor = {
	  processTokenData,
	  processSimpleTokenData,
	  processJsonTokenData
	};
	return tokenProcessor;
}

/**
 * @fileoverview Main library exports.
 * @module lib
 */

var lib;
var hasRequiredLib;

function requireLib () {
	if (hasRequiredLib) return lib;
	hasRequiredLib = 1;
	lib = {
	  config: requireConfig(),
	  validators: requireValidators(),
	  inputExtractor: requireInputExtractor(),
	  BasisTheoryClient: requireBasisTheoryClient(),
	  EnvManager: requireEnvManager(),
	  tokenProcessor: requireTokenProcessor()
	};
	return lib;
}

/**
 * @fileoverview Basis Theory Token Retriever for GitHub Actions.
 * 
 * This script retrieves a token from the Basis Theory API using a provided token ID.
 * It sets environment variables in the GitHub Actions workflow based on the token's data.
 * Supports two modes:
 * - Simple string data: Sets a single env var named after the token ID.
 * - JSON data (with parseJson=true): Parses the data as JSON and sets multiple env vars from key-value pairs.
 * 
 * All sensitive values are masked in logs and tracked for cleanup to prevent leaks.
 * 
 * ## Usage in GitHub Actions Workflow
 * 
 * ### Inputs (via action.yml or env vars)
 * - `BT_API_KEY`: Basis Theory API key (required).
 * - `TOKEN_ID`: The ID of the token to retrieve (required).
 * - `PARSE_JSON`: Set to 'true' to parse token.data as JSON and set multiple vars (optional, default false).
 * 
 * ### Example Workflow Step
 * ```
 * - name: Retrieve Token
 *   uses: ./.actions/basis-theory-token-retriever
 *   with:
 *     bt_api_key: ${{ secrets.BT_API_KEY }}
 *     token_id: my-token-id
 *     parse_json: true
 * ```
 * 
 * ### Cleanup
 * Run the action again with `cleanup: true` in a `finally` block:
 * ```
 * - if: always()
 *   uses: ./.actions/basis-theory-token-retriever
 *   with:
 *     cleanup: true
 * ```
 * 
 * ## Environment Variables Set
 * - If not parsing JSON: `${TOKEN_ID}=<token_data>`
 * - If parsing JSON: One var per key in the JSON object, e.g., `DB_PASSWORD=<value>`.
 * 
 * All vars are automatically masked and unset during cleanup.
 * 
 * @author Your Name or xAI Assistant
 * @version 1.0.0
 * @requires Node.js 24+ (LTS) or Node.js 18+ (for native fetch and crypto.randomUUID)
 */

var hasRequiredBt_gh_secrets_action;

function requireBt_gh_secrets_action () {
	if (hasRequiredBt_gh_secrets_action) return bt_gh_secrets_action;
	hasRequiredBt_gh_secrets_action = 1;
	const {
	  validators,
	  inputExtractor,
	  BasisTheoryClient,
	  EnvManager,
	  tokenProcessor
	} = requireLib();

	/**
	 * Validates runtime environment and GitHub Actions setup.
	 */
	function setup() {
	  validators.validateRuntime();
	  const githubEnvPath = validators.validateGitHubActions();
	  return githubEnvPath;
	}

	/**
	 * Main execution function.
	 * Fetches the token from Basis Theory API, processes its data, and sets env vars.
	 * 
	 * @async
	 * @param {string} apiKey - Basis Theory API key.
	 * @param {string} tokenId - Token ID to retrieve.
	 * @param {boolean} parseJson - Whether to parse token data as JSON.
	 * @param {string} githubEnvPath - Path to GITHUB_ENV file.
	 * @returns {Promise<void>} Resolves when env vars are set successfully.
	 * @throws {Error} If token fetch fails, parsing fails, or data is invalid.
	 */
	async function main(apiKey, tokenId, parseJson, githubEnvPath) {
	  // Initialize clients and managers
	  const client = new BasisTheoryClient(apiKey);
	  const envManager = new EnvManager(githubEnvPath);

	  // Retrieve token from Basis Theory API
	  const token = await client.retrieveToken(tokenId);

	  // Process token data into environment variables
	  const envVars = tokenProcessor.processTokenData(token.data, tokenId, parseJson);

	  // Set environment variables
	  envManager.setEnvVars(envVars);

	  // Save tracked variables for cleanup
	  envManager.saveTrackedVars();
	}

	/**
	 * Entry point logic dispatcher.
	 * Handles cleanup mode or normal execution with validation.
	 */
	function run() {
	  const githubEnvPath = setup();
	  const inputs = inputExtractor.extractInputs();

	  if (inputs.isCleanup) {
	    // Run cleanup mode
	    const envManager = new EnvManager(githubEnvPath);
	    envManager.cleanup();
	  } else {
	    // Validate required inputs
	    validators.validateInputs(inputs.apiKey, inputs.tokenId);

	    // Run main execution
	    main(inputs.apiKey, inputs.tokenId, inputs.parseJson, githubEnvPath)
	      .catch(err => {
	        console.error(err);
	        process.exit(1);
	      });
	  }
	}

	// Execute the action
	run();
	return bt_gh_secrets_action;
}

var bt_gh_secrets_actionExports = requireBt_gh_secrets_action();
var index = /*@__PURE__*/getDefaultExportFromCjs(bt_gh_secrets_actionExports);

module.exports = index;
//# sourceMappingURL=index.js.map
