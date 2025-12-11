/**
 * @fileoverview Tests for input extraction utilities.
 * 
 * Tests the input-extractor module which handles:
 * - Extracting environment variables (direct and INPUT_ prefixed)
 * - Boolean value parsing
 * - Input extraction for GitHub Actions workflows
 * 
 * @module __tests__/input-extractor.test
 */

const { inputExtractor } = require('../lib');
const originalEnv = process.env;

describe('input-extractor', () => {
  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('getEnvVar', () => {
    it('should return value from direct env var', () => {
      process.env.TEST_VAR = 'direct-value';
      expect(inputExtractor.getEnvVar('TEST_VAR')).toBe('direct-value');
    });

    it('should return value from INPUT_ prefixed env var', () => {
      process.env.INPUT_TEST_VAR = 'input-value';
      expect(inputExtractor.getEnvVar('TEST_VAR')).toBe('input-value');
    });

    it('should prefer direct env var over INPUT_ prefixed', () => {
      // Direct env vars take precedence over INPUT_ prefixed vars
      // This supports legacy format while maintaining GitHub Actions compatibility
      process.env.TEST_VAR = 'direct-value';
      process.env.INPUT_TEST_VAR = 'input-value';
      expect(inputExtractor.getEnvVar('TEST_VAR')).toBe('direct-value');
    });

    it('should return undefined when neither exists', () => {
      delete process.env.TEST_VAR;
      delete process.env.INPUT_TEST_VAR;
      expect(inputExtractor.getEnvVar('TEST_VAR')).toBeUndefined();
    });
  });

  describe('getBooleanEnvVar', () => {
    it('should return true when value is "true"', () => {
      process.env.TEST_BOOL = 'true';
      expect(inputExtractor.getBooleanEnvVar('TEST_BOOL')).toBe(true);
    });

    it('should return false when value is not "true"', () => {
      process.env.TEST_BOOL = 'false';
      expect(inputExtractor.getBooleanEnvVar('TEST_BOOL')).toBe(false);
    });

    it('should return false when value is "True" (case sensitive)', () => {
      process.env.TEST_BOOL = 'True';
      expect(inputExtractor.getBooleanEnvVar('TEST_BOOL')).toBe(false);
    });

    it('should return false when value is undefined', () => {
      delete process.env.TEST_BOOL;
      expect(inputExtractor.getBooleanEnvVar('TEST_BOOL')).toBe(false);
    });
  });

  describe('extractInputs', () => {
    it('should extract all inputs from environment variables', () => {
      process.env.BT_API_KEY = 'test-api-key';
      process.env.TOKEN_ID = 'test-token-id';
      process.env.PARSE_JSON = 'true';
      process.env.CLEANUP = 'true';

      const inputs = inputExtractor.extractInputs();
      expect(inputs).toEqual({
        apiKey: 'test-api-key',
        tokenId: 'test-token-id',
        parseJson: true,
        isCleanup: true
      });
    });

    it('should extract inputs from INPUT_ prefixed variables', () => {
      process.env.INPUT_BT_API_KEY = 'input-api-key';
      process.env.INPUT_TOKEN_ID = 'input-token-id';
      process.env.INPUT_PARSE_JSON = 'true';
      process.env.INPUT_CLEANUP = 'true';

      const inputs = inputExtractor.extractInputs();
      expect(inputs).toEqual({
        apiKey: 'input-api-key',
        tokenId: 'input-token-id',
        parseJson: true,
        isCleanup: true
      });
    });

    it('should prefer direct env vars over INPUT_ prefixed', () => {
      // Test that direct env vars are preferred when both formats exist
      // This ensures backward compatibility with legacy usage
      process.env.BT_API_KEY = 'direct-api-key';
      process.env.INPUT_BT_API_KEY = 'input-api-key';
      process.env.TOKEN_ID = 'direct-token-id';
      process.env.INPUT_TOKEN_ID = 'input-token-id';

      const inputs = inputExtractor.extractInputs();
      expect(inputs.apiKey).toBe('direct-api-key');
      expect(inputs.tokenId).toBe('direct-token-id');
    });

    it('should default parseJson and isCleanup to false', () => {
      delete process.env.PARSE_JSON;
      delete process.env.CLEANUP;
      delete process.env.INPUT_PARSE_JSON;
      delete process.env.INPUT_CLEANUP;

      const inputs = inputExtractor.extractInputs();
      expect(inputs.parseJson).toBe(false);
      expect(inputs.isCleanup).toBe(false);
    });

    it('should handle missing optional inputs', () => {
      delete process.env.BT_API_KEY;
      delete process.env.TOKEN_ID;
      delete process.env.PARSE_JSON;
      delete process.env.CLEANUP;

      const inputs = inputExtractor.extractInputs();
      expect(inputs.apiKey).toBeUndefined();
      expect(inputs.tokenId).toBeUndefined();
      expect(inputs.parseJson).toBe(false);
      expect(inputs.isCleanup).toBe(false);
    });
  });
});

