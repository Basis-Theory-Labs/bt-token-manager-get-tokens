# Basis Theory Token Retriever

A GitHub Action that retrieves tokens from the Basis Theory API and sets them as environment variables in your workflow. Supports both simple string tokens and JSON tokens that can be parsed into multiple environment variables.

## Features

- 🔐 **Secure token retrieval** from Basis Theory API
- 🔒 **Automatic masking** of sensitive values in GitHub Actions logs
- 🧹 **Automatic cleanup** of environment variables via post-action step
- 📦 **Flexible data formats** - supports both simple strings and JSON token data
- ✅ **Input validation** and comprehensive error handling
- 🛡️ **Safe multiline handling** using unique delimiters

## How It Works

1. **Token Retrieval**: Fetches the token from Basis Theory API using the provided API key and token ID
2. **Data Processing**: Processes token data as either a simple string or JSON (based on `parse_json` input)
3. **Environment Variables**: Sets environment variables in the GitHub Actions workflow
4. **Log Masking**: Automatically masks all sensitive values in logs to prevent leaks
5. **Automatic Cleanup**: Post-action step automatically unsets all tracked environment variables

## Inputs

### `bt_api_key`

**Required** The Basis Theory API key used to authenticate with the API.

**Example**: `${{ secrets.BT_API_KEY }}`

### `token_id`

**Required** The ID of the token to retrieve from Basis Theory.

**Format**: Must contain only alphanumeric characters (A-Z, a-z, 0-9) and underscores (_). Hyphens, spaces, and special characters are not allowed.

**Example**: `my_token_id` or `MY_TOKEN_123`

### `parse_json`

**Optional** Set to `true` to parse token data as JSON and set multiple environment variables. Default: `false`.

When `parse_json` is `false`:
- The token data is set as a single environment variable named after the `token_id` (converted to uppercase)
- Example: If `token_id` is `my_token`, the env var will be `MY_TOKEN=<token_data>`

When `parse_json` is `true`:
- The token data is parsed as JSON and each key-value pair becomes a separate environment variable
- All JSON keys are automatically converted to uppercase
- Example: If token data is `{"db_password": "secret123", "api_key": "key456"}`, it sets:
  - `DB_PASSWORD=secret123`
  - `API_KEY=key456`

### `cleanup`

**Optional** Set to `true` to manually run cleanup mode, which unsets all tracked environment variables. Default: `false`.

**Note**: Cleanup runs automatically via the post-action step, so you typically don't need to set this manually. Use this only if you need to clean up variables before the workflow completes.

## Outputs

This action does not produce outputs. Instead, it sets environment variables that can be used in subsequent workflow steps.

## Environment Variables

The action sets environment variables based on the token data:

- **Simple mode** (`parse_json: false`): Sets `${TOKEN_ID}=<token_data>` (token ID is converted to uppercase)
- **JSON mode** (`parse_json: true`): Sets one environment variable per key in the JSON object (all keys are converted to uppercase)

**Important**: All environment variable names are:
- Automatically converted to **uppercase**
- Validated to contain only **alphanumeric characters (A-Z, 0-9) and underscores (_)**
- Invalid characters (hyphens, spaces, special characters) will cause the action to fail

All values are automatically masked in GitHub Actions logs using `::add-mask::` to prevent accidental leaks.

### Automatic Cleanup

The action includes a **post-action step** that automatically runs after the main action completes (whether it succeeds or fails). This post-action step:

- Unsets all tracked environment variables
- Prevents sensitive data from persisting in the workflow environment
- Handles errors gracefully to avoid breaking workflows

You don't need to manually configure cleanup - it happens automatically!

## Example Usage

### Basic Usage

```yaml
- name: Retrieve Token
  uses: your-org/bt-gh-secrets-action@v1
  with:
    bt_api_key: ${{ secrets.BT_API_KEY }}
    token_id: my_token_id
```

This will:
- Retrieve the token with ID `my_token_id` from Basis Theory
- Set an environment variable `MY_TOKEN_ID` (uppercase) with the token's data
- Automatically mask the value in logs
- Automatically clean up the variable when the step completes

### JSON Token Parsing

```yaml
- name: Retrieve Token
  uses: your-org/bt-gh-secrets-action@v1
  with:
    bt_api_key: ${{ secrets.BT_API_KEY }}
    token_id: my_json_token
    parse_json: true
```

If the token data is:
```json
{
  "db_password": "secret123",
  "api_key": "key456",
  "database_url": "postgresql://user:pass@host/db"
}
```

This will set three environment variables (all keys are converted to uppercase):
- `DB_PASSWORD=secret123`
- `API_KEY=key456`
- `DATABASE_URL=postgresql://user:pass@host/db`

All values are automatically masked in logs.

### Complete Workflow Example

```yaml
name: Deploy Application

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
      
      - name: Retrieve Secrets
        uses: your-org/bt-gh-secrets-action@v1
        with:
          bt_api_key: ${{ secrets.BT_API_KEY }}
          token_id: production_secrets
          parse_json: true
      
      - name: Deploy Application
        run: |
          echo "Deploying with secrets..."
          # Environment variables are available here
          # They will be automatically cleaned up after this step
      
      # No cleanup step needed - it happens automatically!
```

### Manual Cleanup (Optional)

If you need to clean up variables before the workflow completes, you can use the `cleanup` input:

```yaml
- name: Cleanup Secrets
  if: always()
  uses: your-org/bt-gh-secrets-action@v1
  with:
    cleanup: true
```

However, this is typically not necessary as cleanup happens automatically via the post-action step.

## Requirements

- **Node.js 20+** (required by GitHub Actions, current LTS)
  - GitHub Actions provides Node.js 20 automatically via `using: 'node20'`
  - Node.js 20 is the minimum required version for this action
- A valid **Basis Theory API key** with access to the token
- The token must exist and be accessible with the provided API key
- Must run in a **GitHub Actions environment** (requires `GITHUB_ENV` environment variable)

## Security

- ✅ All sensitive values are automatically masked in GitHub Actions logs using `::add-mask::`
- ✅ Environment variables are tracked and automatically cleaned up
- ✅ API keys should be stored as GitHub Secrets (never hardcoded)
- ✅ The action validates inputs and provides clear error messages
- ✅ Multiline values are handled safely using unique delimiters
- ✅ Post-action cleanup ensures no sensitive data persists in the environment

## Error Handling

The action provides clear error messages for common issues:

- **Missing API key**: "BT_API_KEY is required."
- **Missing token ID**: "TOKEN_ID is required."
- **Invalid token ID format**: "TOKEN_ID must contain only alphanumeric characters and underscores. Received: '[token-id]'"
- **Invalid environment variable name**: "Environment variable name must contain only alphanumeric characters and underscores. Received: '[name]'"
- **Token not found**: "Token with ID 'xxx' not found. Ensure the token exists and the API key has access."
- **API errors**: "Failed to get token: [HTTP status] [error details]" (for non-404 HTTP errors)
- **Invalid JSON**: "Failed to parse token data as JSON: [error details]"
- **Invalid JSON structure**: "Parsed token data must be a non-array object (key-value pairs)."
- **Runtime errors**: "This script requires Node.js 20+ (required by GitHub Actions)."
- **Environment errors**: "This script must be run in a GitHub Actions environment."

## Technical Details

### How Environment Variables Are Set

The action uses GitHub Actions' `GITHUB_ENV` file with heredoc syntax to safely handle multiline values:

```
VAR_NAME<<UNIQUE_DELIMITER
value content
UNIQUE_DELIMITER
```

Each variable uses a unique delimiter generated with `crypto.randomUUID()` to prevent conflicts.

### Tracking and Cleanup

The action tracks all set environment variables in `BT_TEMP_VARS` (defined in `lib/config.js`). The post-action step (`post.js`) reads this list and unsets each variable by setting it to an empty string in the `GITHUB_ENV` file. This ensures no sensitive data persists after the workflow completes.

### Input Format Support

The action supports both GitHub Actions input format and legacy environment variable format:

- **GitHub Actions format**: `INPUT_BT_API_KEY`, `INPUT_TOKEN_ID`, etc.
- **Legacy format**: `BT_API_KEY`, `TOKEN_ID`, etc. (for backward compatibility)

## Development

### Building

```bash
yarn build
```

The build process automatically syncs the version from `version.txt` to `package.json`.

### Version Management

The project uses a centralized version management system:

- **`version.txt`** - Single source of truth for the application version (located in repository root)
- Version is read at runtime from `lib/config.js` via `config.VERSION`
- `package.json` version is automatically synced via `yarn version:sync` script (runs during `yarn prepare`)
- To update the version, simply edit `version.txt` and run `yarn version:sync` (or `yarn prepare`)

**Note**: JSDoc `@version` tags reference `version.txt` rather than hardcoding version numbers.

### Testing

The project includes comprehensive test coverage for all modules:

```bash
yarn test              # Run all tests
yarn test:watch        # Run tests in watch mode
yarn test:coverage     # Run tests with coverage report
```

**Test Coverage:**
- ✅ Unit tests for all library modules (`lib/*.js`)
- ✅ Integration tests for main entry points (`index.js`, `post.js`)
- ✅ Mocked external dependencies (fs, fetch, crypto)
- ✅ Edge case and error handling coverage

### Project Structure

```
.
├── action.yml          # GitHub Action metadata
├── index.js            # Main entry point
├── post.js             # Post-action cleanup entry point
├── version.txt         # Application version (single source of truth)
├── lib/                # Library modules
│   ├── index.js        # Library exports
│   ├── config.js       # Configuration constants (reads version.txt)
│   ├── validators.js   # Input and environment validation
│   ├── input-extractor.js  # Input extraction utilities
│   ├── basis-theory-client.js  # Basis Theory API client
│   ├── env-manager.js  # Environment variable management
│   └── token-processor.js  # Token data processing
└── __tests__/          # Test suite
```

## License

MIT
