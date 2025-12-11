/**
 * @fileoverview Environment variable manager for GitHub Actions.
 * Handles setting, masking, and cleanup of environment variables.
 * @module lib/env-manager
 */

const fs = require('fs');
const crypto = require('crypto');
const config = require('./config');
const { validateEnvVarName, normalizeEnvVarName } = require('./validators');

/**
 * Environment variable manager for GitHub Actions.
 * Manages setting, masking, and cleanup of environment variables.
 * 
 * This class handles:
 * - Setting environment variables via GITHUB_ENV file
 * - Masking sensitive values in GitHub Actions logs
 * - Tracking variables for later cleanup
 * - Unsetting variables during cleanup phase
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
   * Uses GitHub Actions heredoc syntax to safely handle multiline values.
   * Each variable is tracked for later cleanup.
   * 
   * Environment variable names are validated and normalized to uppercase.
   * 
   * @param {string} name - The env var name (will be validated and normalized to uppercase).
   * @param {string} value - The value to set (will be stringified if needed).
   * @throws {Error} If environment variable name format is invalid.
   */
  setEnvVar(name, value) {
    // Validate and normalize the environment variable name to uppercase
    validateEnvVarName(name);
    const normalizedName = normalizeEnvVarName(name);
    
    const stringValue = String(value);
    
    // Mask the value in GitHub Actions logs to prevent leaks
    console.log(`::add-mask::${stringValue}`);
    
    // Generate a unique delimiter for multiline safety
    // This prevents conflicts if the value contains the delimiter
    const delim = `BT_DELIM_${crypto.randomUUID().replace(/-/g, '')}`;
    
    // Write to GITHUB_ENV using heredoc syntax for multiline support
    fs.appendFileSync(this.githubEnvPath, `${normalizedName}<<${delim}\n`);
    fs.appendFileSync(this.githubEnvPath, `${stringValue}\n`);
    fs.appendFileSync(this.githubEnvPath, `${delim}\n`);
    
    // Track normalized variable name for cleanup
    this.trackedVars.push(normalizedName);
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
   * Reads from BT_TEMP_VARS environment variable to determine which
   * variables were set and need to be cleaned up.
   * 
   * This method is called automatically by the post-action step, but
   * can also be called manually via the cleanup input.
   * 
   * @returns {void} Returns early if no tracked variables exist.
   */
  cleanup() {
    const tempVarsStr = process.env[config.TEMP_VARS_ENV_NAME];
    if (!tempVarsStr) {
      // No tracked variables to clean up
      return;
    }

    // Parse comma-separated list of variable names
    const varsToUnset = tempVarsStr
      .split(',')
      .map(v => v.trim())
      .filter(v => v); // Remove empty strings

    // Unset each tracked variable by setting it to empty
    for (const varName of varsToUnset) {
      fs.appendFileSync(this.githubEnvPath, `${varName}=\n`);
    }

    // Unset the tracker variable itself
    fs.appendFileSync(this.githubEnvPath, `${config.TEMP_VARS_ENV_NAME}=\n`);
  }
}

module.exports = EnvManager;

