# ADO Client Tests

This directory contains comprehensive tests for the ADO Client library covering all functionalities.

## Test Structure

```
tests/
├── setup.ts                 # Jest setup and custom matchers
├── mocks/
│   └── mockData.ts          # Mock data for all ADO API responses
├── workItems.test.ts        # Work item operations tests
├── pullRequests.test.ts     # Pull request operations tests  
├── builds.test.ts           # Build operations tests
├── errorHandling.test.ts    # Error handling and edge cases
├── integration.test.ts      # End-to-end integration scenarios
└── README.md               # This file
```

## Test Coverage

### 1. Work Item Operations (`workItems.test.ts`)
- ✅ Get all work items with filtering
- ✅ Get specific work items with relations (parent items)
- ✅ Get work item updates and revisions
- ✅ Create new work items
- ✅ Update existing work items
- ✅ Delete work items
- ✅ Create child work items with parent relations
- ✅ Work item hierarchy traversal

### 2. Pull Request Operations (`pullRequests.test.ts`)
- ✅ Get all pull requests with filtering
- ✅ Get specific pull request details
- ✅ Create new pull requests
- ✅ Get related work items
- ✅ Get all commits and changes (diff)
- ✅ Get comment threads and files changed
- ✅ Reply to comments
- ✅ Comprehensive PR data analysis

### 3. Build Operations (`builds.test.ts`)
- ✅ Get all builds with comprehensive filtering
- ✅ Get specific build details
- ✅ Get gating build status
- ✅ Restart gating builds (queue new builds)
- ✅ Get build logs
- ✅ Retain builds
- ✅ Get build definitions
- ✅ Build monitoring workflows

### 4. Error Handling (`errorHandling.test.ts`)
- ✅ HTTP status code errors (400, 401, 403, 404, 409, 429, 500, 503)
- ✅ Network and connection errors
- ✅ ADO-specific error scenarios
- ✅ Malformed response handling
- ✅ Error recovery patterns
- ✅ Client configuration errors

### 5. Integration Tests (`integration.test.ts`)
- ✅ Complete work item lifecycle workflows
- ✅ Work item hierarchy traversal
- ✅ Comprehensive PR analysis workflows
- ✅ Build and gating workflows
- ✅ Cross-feature integration scenarios
- ✅ Team productivity analysis

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Specific Test Suite
```bash
npm test workItems.test.ts
npm test pullRequests.test.ts
npm test builds.test.ts
npm test errorHandling.test.ts
npm test integration.test.ts
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

## Test Features

### Custom Jest Matchers
- `toBeAdoError()` - Checks if result is an ADO error response
- `toBeAdoResponse()` - Checks if result is an ADO response with value/count

### Mock Data
All tests use comprehensive mock data that simulates real ADO API responses:
- Work items with relationships
- Pull requests with commits and comments
- Builds with logs and definitions
- Error scenarios

### Integration Scenarios
The integration tests cover real-world scenarios:
- Creating work items and linking them in hierarchies
- Creating PRs and analyzing all related data
- Monitoring and restarting gating builds
- Complete development workflows from work item to deployment

## Test Requirements Verification

This test suite verifies all 10 core functionalities:

1. ✅ **Get all work items** - `workItems.test.ts:getAllWorkItems`
2. ✅ **Get all parent items** - `workItems.test.ts:getWorkItem` + `integration.test.ts`
3. ✅ **Get all related PRs** - `pullRequests.test.ts:getPullRequestWorkItems`
4. ✅ **Get all comments, files and changes in PRs** - `pullRequests.test.ts:getPullRequestThreads,getPullRequestCommits`
5. ✅ **Reply to comments** - `pullRequests.test.ts:createPullRequestComment`
6. ✅ **Get gating build status** - `builds.test.ts:getBuild,getAllBuilds`
7. ✅ **Restart gating build** - `builds.test.ts:queueBuild`
8. ✅ **Create a new work item** - `workItems.test.ts:createWorkItem`
9. ✅ **Create a new PR** - `pullRequests.test.ts:createPullRequest`
10. ✅ **Create child work item** - `workItems.test.ts:createWorkItem` with relations

## Test Statistics

- **Total Test Files**: 5
- **Total Test Cases**: 100+ individual test cases
- **Integration Scenarios**: 15+ end-to-end workflows
- **Error Scenarios**: 30+ error handling cases
- **Mock API Endpoints**: 50+ mocked endpoints
- **Code Coverage**: Targets 100% coverage of client functionality