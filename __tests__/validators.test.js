/**
 * @fileoverview Tests for validation utilities.
 * 
 * Tests the validators module which handles:
 * - Runtime environment validation (Node.js version, fetch support)
 * - GitHub Actions environment validation
 * - Input validation for required parameters
 * 
 * @module __tests__/validators.test
 */

const { validators } = require('../lib');
const originalEnv = process.env;
const originalExit = process.exit;
const originalFetch = globalThis.fetch;

describe('validators', () => {
  // Setup: Mock process.exit and console.error before each test
  // Restore original values after each test to prevent test pollution
  beforeEach(() => {
    process.env = { ...originalEnv };
    process.exit = jest.fn();
    console.error = jest.fn();
  });

  afterEach(() => {
    process.env = originalEnv;
    process.exit = originalExit;
    jest.restoreAllMocks();
  });

  describe('validateRuntime', () => {
    it('should pass when fetch is available', () => {
      globalThis.fetch = jest.fn();
      expect(() => validators.validateRuntime()).not.toThrow();
    });

    it('should exit with error when fetch is not available', () => {
      delete globalThis.fetch;
      validators.validateRuntime();
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });

    it('should exit with error when Node.js version is too old', () => {
      globalThis.fetch = jest.fn();
      // Mock process.version to simulate an older Node.js version (below 20)
      const originalVersion = process.version;
      Object.defineProperty(process, 'version', {
        value: 'v19.0.0',
        configurable: true
      });
      
      validators.validateRuntime();
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
      
      // Restore original version
      Object.defineProperty(process, 'version', {
        value: originalVersion,
        configurable: true
      });
    });
  });

  describe('validateGitHubActions', () => {
    it('should return GITHUB_ENV path when set', () => {
      process.env.GITHUB_ENV = '/tmp/github_env';
      const result = validators.validateGitHubActions();
      expect(result).toBe('/tmp/github_env');
    });

    it('should exit with error when GITHUB_ENV is not set', () => {
      delete process.env.GITHUB_ENV;
      validators.validateGitHubActions();
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('validateInputs', () => {
    it('should pass when both apiKey and tokenId are provided (apiKey format not validated)', () => {
      // API key can have any format - only presence is checked
      // Token ID format is validated separately
      expect(() => validators.validateInputs('api-key-with-special-chars!@#', 'token_id_123')).not.toThrow();
    });

    it('should exit with error when apiKey is missing', () => {
      validators.validateInputs('', 'token-id');
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });

    it('should exit with error when apiKey is undefined', () => {
      validators.validateInputs(undefined, 'token-id');
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });

    it('should exit with error when tokenId is missing', () => {
      validators.validateInputs('api-key', '');
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });

    it('should exit with error when tokenId is undefined', () => {
      validators.validateInputs('api-key', undefined);
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });

    it('should exit with error when tokenId contains invalid characters', () => {
      validators.validateInputs('api-key', 'token-with-dash');
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('validateTokenId', () => {
    it('should pass for valid token ID with alphanumeric and underscores', () => {
      expect(() => validators.validateTokenId('token_123')).not.toThrow();
      expect(() => validators.validateTokenId('TOKEN_ID')).not.toThrow();
      expect(() => validators.validateTokenId('token123')).not.toThrow();
    });

    it('should exit with error for token ID with hyphens', () => {
      validators.validateTokenId('token-id');
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });

    it('should exit with error for token ID with spaces', () => {
      validators.validateTokenId('token id');
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });

    it('should exit with error for token ID with special characters', () => {
      validators.validateTokenId('token@id');
      expect(process.exit).toHaveBeenCalledWith(1);
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('validateEnvVarName', () => {
    it('should pass for valid env var name with alphanumeric and underscores', () => {
      expect(() => validators.validateEnvVarName('VAR_NAME')).not.toThrow();
      expect(() => validators.validateEnvVarName('var_name')).not.toThrow();
      expect(() => validators.validateEnvVarName('VAR123')).not.toThrow();
    });

    it('should throw error for env var name with hyphens', () => {
      expect(() => validators.validateEnvVarName('VAR-NAME')).toThrow();
    });

    it('should throw error for env var name with spaces', () => {
      expect(() => validators.validateEnvVarName('VAR NAME')).toThrow();
    });

    it('should throw error for env var name with special characters', () => {
      expect(() => validators.validateEnvVarName('VAR@NAME')).toThrow();
    });
  });

  describe('normalizeEnvVarName', () => {
    it('should convert lowercase to uppercase', () => {
      expect(validators.normalizeEnvVarName('var_name')).toBe('VAR_NAME');
    });

    it('should keep uppercase as uppercase', () => {
      expect(validators.normalizeEnvVarName('VAR_NAME')).toBe('VAR_NAME');
    });

    it('should handle mixed case', () => {
      expect(validators.normalizeEnvVarName('Var_Name')).toBe('VAR_NAME');
    });

    it('should handle numbers', () => {
      expect(validators.normalizeEnvVarName('var123')).toBe('VAR123');
    });
  });
});

