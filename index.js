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
 *     token_id: my_token_id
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
 * @author Basis Theory
 * @version 1.0.0
 * @requires Node.js 20+ (required by GitHub Actions) or Node.js 18+ (for native fetch and crypto.randomUUID)
 */

const {
  validators,
  inputExtractor,
  BasisTheoryClient,
  EnvManager,
  tokenProcessor
} = require('./lib');

/**
 * Validates runtime environment and GitHub Actions setup.
 * Ensures the environment meets requirements and is running in GitHub Actions.
 * 
 * @returns {string} The path to the GITHUB_ENV file.
 * @throws {Error} Exits process if validation fails.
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
 * 
 * - If cleanup mode is enabled, unsets all tracked environment variables.
 * - Otherwise, validates inputs and executes the main token retrieval flow.
 * 
 * @throws {Error} Exits process if validation fails or execution errors occur.
 */
function run() {
  const githubEnvPath = setup();
  const inputs = inputExtractor.extractInputs();

  if (inputs.isCleanup) {
    // Run cleanup mode - unsets all tracked environment variables
    const envManager = new EnvManager(githubEnvPath);
    envManager.cleanup();
  } else {
    // Validate required inputs before proceeding
    validators.validateInputs(inputs.apiKey, inputs.tokenId);

    // Run main execution - retrieve token and set environment variables
    main(inputs.apiKey, inputs.tokenId, inputs.parseJson, githubEnvPath)
      .catch(err => {
        console.error(err);
        process.exit(1);
      });
  }
}

// Execute the action
run();