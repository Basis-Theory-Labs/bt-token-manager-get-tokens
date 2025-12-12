/**
 * @fileoverview Post-action cleanup for Basis Theory Token Retriever.
 * 
 * This script runs automatically after the main action completes (success or failure)
 * to clean up tracked environment variables.
 * 
 * @author Basis Theory
 * @version Managed in version.txt (see lib/config.js)
 */

const {
  validators,
  EnvManager
} = require('./lib');

/**
 * Post-action cleanup entry point.
 * Unsets all tracked environment variables.
 * 
 * This function runs automatically after the main action completes (whether
 * it succeeds or fails) as defined in action.yml. It gracefully handles
 * errors to prevent cleanup failures from breaking the workflow.
 * 
 * @throws {Error} Logs errors but does not throw to avoid breaking workflows.
 */
function run() {
  try {
    const githubEnvPath = validators.validateGitHubActions();
    const envManager = new EnvManager(githubEnvPath);
    envManager.cleanup();
  } catch (err) {
    // Don't fail the workflow if cleanup fails, but log the error
    // This ensures cleanup errors don't break the workflow
    console.error('Cleanup failed:', err.message);
  }
}

// Execute the cleanup
run();

