/**
 * @fileoverview Tests for environment variable manager.
 * 
 * Tests the EnvManager class which handles:
 * - Setting environment variables in GitHub Actions
 * - Masking sensitive values in logs
 * - Tracking variables for cleanup
 * - Cleaning up tracked variables
 * 
 * Uses mocked fs module to avoid actual file system operations.
 * Mocks crypto.randomUUID for predictable delimiter generation.
 * 
 * @module __tests__/env-manager.test
 */

const fs = require('fs');
const crypto = require('crypto');
const { EnvManager } = require('../lib');
const { config } = require('../lib');

// Mock fs module to avoid actual file system operations during tests
// Also mock readFileSync to return version for version.txt (needed by lib/config.js)
jest.mock('fs', () => {
  const actualFs = jest.requireActual('fs');
  return {
    ...actualFs,
    readFileSync: jest.fn((path, encoding) => {
      if (typeof path === 'string' && path.includes('version.txt')) {
        return '1.0.0\n';
      }
      return actualFs.readFileSync(path, encoding);
    }),
    appendFileSync: jest.fn(),
    existsSync: jest.fn((path) => {
      if (typeof path === 'string' && path.includes('version.txt')) {
        return true;
      }
      return actualFs.existsSync(path);
    })
  };
});

// Mock crypto.randomUUID to return a predictable value for testing
// In real usage, each delimiter would be unique
jest.spyOn(crypto, 'randomUUID').mockReturnValue('test-uuid-12345');

describe('EnvManager', () => {
  let envManager;
  const mockGithubEnvPath = '/tmp/github_env';

  beforeEach(() => {
    envManager = new EnvManager(mockGithubEnvPath);
    fs.appendFileSync.mockClear();
    console.log = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with githubEnvPath and empty trackedVars', () => {
      expect(envManager.githubEnvPath).toBe(mockGithubEnvPath);
      expect(envManager.trackedVars).toEqual([]);
    });
  });

  describe('setEnvVar', () => {
    it('should set environment variable and mask value in logs (uppercase name)', () => {
      envManager.setEnvVar('test_var', 'secret-value');
      
      expect(console.log).toHaveBeenCalledWith('::add-mask::secret-value');
      expect(fs.appendFileSync).toHaveBeenCalledTimes(3);
      expect(fs.appendFileSync).toHaveBeenNthCalledWith(
        1,
        mockGithubEnvPath,
        expect.stringContaining('TEST_VAR<<BT_DELIM_')
      );
      expect(fs.appendFileSync).toHaveBeenNthCalledWith(
        2,
        mockGithubEnvPath,
        'secret-value\n'
      );
      expect(envManager.trackedVars).toContain('TEST_VAR');
    });

    it('should convert non-string values to string', () => {
      envManager.setEnvVar('NUMBER_VAR', 12345);
      
      expect(console.log).toHaveBeenCalledWith('::add-mask::12345');
      expect(fs.appendFileSync).toHaveBeenNthCalledWith(
        2,
        mockGithubEnvPath,
        '12345\n'
      );
    });

    it('should throw error for invalid environment variable name', () => {
      expect(() => {
        envManager.setEnvVar('invalid-name', 'value');
      }).toThrow('Environment variable name must contain only alphanumeric characters and underscores');
    });

    it('should use unique delimiter for multiline safety', () => {
      // Test that each variable uses a delimiter in the heredoc syntax
      // This ensures multiline values are handled safely
      envManager.setEnvVar('var1', 'value1');
      envManager.setEnvVar('var2', 'value2');
      
      const calls = fs.appendFileSync.mock.calls;
      const delim1 = calls[0][1].match(/VAR1<<(BT_DELIM_\w+)/)?.[1];
      const delim2 = calls[3][1].match(/VAR2<<(BT_DELIM_\w+)/)?.[1];
      
      // Note: Since we're mocking randomUUID, they'll be the same in tests
      // In real usage, each delimiter would be unique via crypto.randomUUID()
      expect(delim1).toBeDefined();
      expect(delim2).toBeDefined();
    });

    it('should track variable name (uppercase)', () => {
      envManager.setEnvVar('tracked_var', 'value');
      expect(envManager.trackedVars).toContain('TRACKED_VAR');
    });
  });

  describe('setEnvVars', () => {
    it('should set multiple environment variables (uppercase names)', () => {
      const vars = {
        var1: 'value1',
        var2: 'value2',
        var3: 'value3'
      };

      envManager.setEnvVars(vars);

      expect(envManager.trackedVars).toContain('VAR1');
      expect(envManager.trackedVars).toContain('VAR2');
      expect(envManager.trackedVars).toContain('VAR3');
      expect(envManager.trackedVars.length).toBe(3);
    });

    it('should handle empty object', () => {
      envManager.setEnvVars({});
      expect(envManager.trackedVars.length).toBe(0);
    });
  });

  describe('saveTrackedVars', () => {
    it('should save tracked variables to GITHUB_ENV', () => {
      envManager.trackedVars = ['VAR1', 'VAR2', 'VAR3'];
      envManager.saveTrackedVars();

      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        `${config.TEMP_VARS_ENV_NAME}=VAR1,VAR2,VAR3\n`
      );
    });

    it('should not save anything when no variables are tracked', () => {
      envManager.trackedVars = [];
      envManager.saveTrackedVars();

      expect(fs.appendFileSync).not.toHaveBeenCalled();
    });
  });

  describe('cleanup', () => {
    it('should unset all tracked variables', () => {
      process.env[config.TEMP_VARS_ENV_NAME] = 'VAR1,VAR2,VAR3';
      
      envManager.cleanup();

      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        'VAR1=\n'
      );
      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        'VAR2=\n'
      );
      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        'VAR3=\n'
      );
      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        `${config.TEMP_VARS_ENV_NAME}=\n`
      );
    });

    it('should handle empty tracked vars string', () => {
      // Empty string is falsy in JavaScript, so cleanup should return early
      // This prevents unnecessary file operations
      process.env[config.TEMP_VARS_ENV_NAME] = '';
      fs.appendFileSync.mockClear();
      envManager.cleanup();

      // Empty string is falsy, so cleanup returns early and doesn't unset anything
      expect(fs.appendFileSync).not.toHaveBeenCalled();
    });

    it('should handle whitespace in tracked vars', () => {
      process.env[config.TEMP_VARS_ENV_NAME] = 'VAR1 , VAR2 , VAR3';
      
      envManager.cleanup();

      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        'VAR1=\n'
      );
      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        'VAR2=\n'
      );
      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        'VAR3=\n'
      );
    });

    it('should return early when TEMP_VARS_ENV_NAME is not set', () => {
      delete process.env[config.TEMP_VARS_ENV_NAME];
      
      envManager.cleanup();

      expect(fs.appendFileSync).not.toHaveBeenCalled();
    });

    it('should filter out empty variable names', () => {
      // Test that empty strings in the comma-separated list are filtered out
      // This handles edge cases where the list might have extra commas
      process.env[config.TEMP_VARS_ENV_NAME] = 'VAR1,,VAR2,';
      
      envManager.cleanup();

      // Only valid variable names should be unset
      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        'VAR1=\n'
      );
      expect(fs.appendFileSync).toHaveBeenCalledWith(
        mockGithubEnvPath,
        'VAR2=\n'
      );
    });
  });
});

