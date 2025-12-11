/**
 * @fileoverview Tests for post-action cleanup script (post.js).
 * 
 * Tests the post-action cleanup functionality which:
 * - Validates GitHub Actions environment
 * - Runs cleanup to unset tracked environment variables
 * - Handles errors gracefully without breaking workflows
 * 
 * Uses jest.doMock to mock dependencies since post.js executes immediately on require.
 * 
 * @module __tests__/post.test
 */

const originalEnv = process.env;
const originalConsoleError = console.error;

describe('post.js', () => {
  beforeEach(() => {
    process.env = { ...originalEnv };
    console.error = jest.fn();
    jest.resetModules();
  });

  afterEach(() => {
    process.env = originalEnv;
    console.error = originalConsoleError;
    jest.restoreAllMocks();
  });

  it('should validate GitHub Actions environment and run cleanup', () => {
    // Test the happy path: validation succeeds and cleanup runs
    const mockCleanup = jest.fn();
    const mockEnvManager = jest.fn(() => ({ cleanup: mockCleanup }));
    const mockValidateGitHubActions = jest.fn(() => '/tmp/github_env');

    // Use jest.doMock to mock dependencies before requiring post.js
    jest.doMock('../lib', () => ({
      validators: {
        validateGitHubActions: mockValidateGitHubActions
      },
      EnvManager: mockEnvManager
    }));

    process.env.GITHUB_ENV = '/tmp/github_env';
    
    require('../post.js');

    expect(mockValidateGitHubActions).toHaveBeenCalled();
    expect(mockEnvManager).toHaveBeenCalledWith('/tmp/github_env');
    expect(mockCleanup).toHaveBeenCalled();
  });

  it('should handle cleanup errors gracefully', () => {
    // Test that cleanup errors are caught and logged without breaking the workflow
    // This is critical - cleanup failures should not fail the entire workflow
    const mockCleanup = jest.fn(() => {
      throw new Error('Cleanup failed');
    });
    const mockEnvManager = jest.fn(() => ({ cleanup: mockCleanup }));
    const mockValidateGitHubActions = jest.fn(() => '/tmp/github_env');

    jest.doMock('../lib', () => ({
      validators: {
        validateGitHubActions: mockValidateGitHubActions
      },
      EnvManager: mockEnvManager
    }));

    process.env.GITHUB_ENV = '/tmp/github_env';

    require('../post.js');

    // Error should be logged but not thrown
    expect(console.error).toHaveBeenCalledWith(
      'Cleanup failed:',
      'Cleanup failed'
    );
  });

  it('should handle validation errors gracefully', () => {
    // Test that validation errors (e.g., not in GitHub Actions) are handled gracefully
    // This ensures the post-action step doesn't break workflows in edge cases
    const mockValidateGitHubActions = jest.fn(() => {
      throw new Error('Not in GitHub Actions');
    });

    jest.doMock('../lib', () => ({
      validators: {
        validateGitHubActions: mockValidateGitHubActions
      },
      EnvManager: jest.fn()
    }));

    delete process.env.GITHUB_ENV;

    require('../post.js');

    // Error should be logged but not thrown
    expect(console.error).toHaveBeenCalledWith(
      'Cleanup failed:',
      'Not in GitHub Actions'
    );
  });
});

