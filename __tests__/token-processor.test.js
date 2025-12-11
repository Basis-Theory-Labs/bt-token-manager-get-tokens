/**
 * @fileoverview Tests for token data processing utilities.
 * 
 * Tests the token-processor module which handles:
 * - Simple token data processing (single string value)
 * - JSON token data parsing and validation
 * - Data type conversion to strings
 * - Error handling for invalid data formats
 * 
 * @module __tests__/token-processor.test
 */

const { tokenProcessor } = require('../lib');

describe('token-processor', () => {
  describe('processSimpleTokenData', () => {
    it('should create env var with tokenId as key (uppercase) and data as value', () => {
      const result = tokenProcessor.processSimpleTokenData('secret-value', 'my_token');
      expect(result).toEqual({ MY_TOKEN: 'secret-value' });
    });

    it('should convert non-string data to string', () => {
      const result = tokenProcessor.processSimpleTokenData(12345, 'MY_TOKEN');
      expect(result).toEqual({ MY_TOKEN: '12345' });
    });

    it('should handle empty string data', () => {
      const result = tokenProcessor.processSimpleTokenData('', 'MY_TOKEN');
      expect(result).toEqual({ MY_TOKEN: '' });
    });

    it('should throw error for tokenId with invalid characters', () => {
      expect(() => {
        tokenProcessor.processSimpleTokenData('value', 'token-id');
      }).toThrow('Environment variable name must contain only alphanumeric characters and underscores');
    });
  });

  describe('processJsonTokenData', () => {
    it('should parse JSON string and extract key-value pairs (uppercase keys)', () => {
      const jsonData = '{"db_password":"secret123","api_key":"key456"}';
      const result = tokenProcessor.processJsonTokenData(jsonData, 'test-token');
      
      expect(result).toEqual({
        DB_PASSWORD: 'secret123',
        API_KEY: 'key456'
      });
    });

    it('should handle already parsed JSON object (uppercase keys)', () => {
      const jsonData = { db_password: 'secret123', api_key: 'key456' };
      const result = tokenProcessor.processJsonTokenData(jsonData, 'test-token');
      
      expect(result).toEqual({
        DB_PASSWORD: 'secret123',
        API_KEY: 'key456'
      });
    });

    it('should convert all values to strings', () => {
      const jsonData = { NUMBER: 123, BOOL: true, NULL: null };
      const result = tokenProcessor.processJsonTokenData(jsonData, 'test-token');
      
      expect(result).toEqual({
        NUMBER: '123',
        BOOL: 'true',
        NULL: 'null'
      });
    });

    it('should throw error for invalid JSON string', () => {
      const invalidJson = '{invalid json}';
      expect(() => {
        tokenProcessor.processJsonTokenData(invalidJson, 'test-token');
      }).toThrow('Failed to parse token data as JSON');
    });

    it('should throw error for array data', () => {
      const arrayData = '[1, 2, 3]';
      expect(() => {
        tokenProcessor.processJsonTokenData(arrayData, 'test-token');
      }).toThrow('Parsed token data must be a non-array object');
    });

    it('should throw error for null data', () => {
      expect(() => {
        tokenProcessor.processJsonTokenData(null, 'test-token');
      }).toThrow('Parsed token data must be a non-array object');
    });

    it('should throw error for already parsed array', () => {
      const arrayData = [1, 2, 3];
      expect(() => {
        tokenProcessor.processJsonTokenData(arrayData, 'test-token');
      }).toThrow('Parsed token data must be a non-array object');
    });

    it('should handle empty object', () => {
      const result = tokenProcessor.processJsonTokenData('{}', 'test-token');
      expect(result).toEqual({});
    });

    it('should handle nested objects (flattened as strings)', () => {
      // Nested objects are converted to strings via String() conversion
      // This is expected behavior - only top-level key-value pairs become env vars
      const jsonData = { nested: { key: 'value' } };
      const result = tokenProcessor.processJsonTokenData(jsonData, 'test-token');
      expect(result.NESTED).toBe('[object Object]');
    });

    it('should throw error for JSON keys with invalid characters', () => {
      const jsonData = { 'invalid-key': 'value' };
      expect(() => {
        tokenProcessor.processJsonTokenData(jsonData, 'test-token');
      }).toThrow('Environment variable name must contain only alphanumeric characters and underscores');
    });

    it('should throw error for JSON keys with spaces', () => {
      const jsonData = { 'invalid key': 'value' };
      expect(() => {
        tokenProcessor.processJsonTokenData(jsonData, 'test-token');
      }).toThrow('Environment variable name must contain only alphanumeric characters and underscores');
    });
  });

  describe('processTokenData', () => {
    it('should process simple data when parseJson is false (uppercase key)', () => {
      const result = tokenProcessor.processTokenData('secret', 'my_token', false);
      expect(result).toEqual({ MY_TOKEN: 'secret' });
    });

    it('should process JSON data when parseJson is true (uppercase keys)', () => {
      const jsonData = '{"key":"value"}';
      const result = tokenProcessor.processTokenData(jsonData, 'MY_TOKEN', true);
      expect(result).toEqual({ KEY: 'value' });
    });

    it('should throw error when parseJson is true but data is invalid JSON', () => {
      expect(() => {
        tokenProcessor.processTokenData('invalid', 'MY_TOKEN', true);
      }).toThrow('Failed to parse token data as JSON');
    });
  });
});

