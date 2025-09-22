import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AdoClient } from '../src/client';
import { isAdoError, isAdoResponse } from './setup';
import { mockAdoError, mockNetworkError } from './mocks/mockData';

describe('AdoClient - Error Handling', () => {
  let client: AdoClient;
  let mockAxios: MockAdapter;
  let axiosInstance: any;

  beforeEach(() => {
    // Create a dedicated axios instance for testing
    axiosInstance = axios.create({
      baseURL: 'https://dev.azure.com/test-org',
      headers: {
        'Authorization': 'Basic test-auth',
        'Content-Type': 'application/json',
      },
    });
    
    // Mock this specific instance
    mockAxios = new MockAdapter(axiosInstance);
    
    // Create client with the mocked instance
    client = new AdoClient({
      organization: 'test-org',
      personalAccessToken: 'test-token',
      apiVersion: '7.1-preview.3'
    }, axiosInstance);
  });

  afterEach(() => {
    mockAxios.restore();
  });

  describe('HTTP Error Status Codes', () => {
    it('should handle 400 Bad Request errors', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(400, {
        message: 'Invalid work item ID format',
        errorCode: 400,
        typeKey: 'InvalidWorkItemIdException'
      });

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Invalid work item ID format');
        expect(result.errorCode).toBe(400);
      }
    });

    it('should handle 401 Unauthorized errors', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(401, {
        message: 'Access token is invalid or expired',
        errorCode: 401
      });

      const result = await client.getAllWorkItems();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Access token is invalid or expired');
        expect(result.errorCode).toBe(401);
      }
    });

    it('should handle 403 Forbidden errors', async () => {
      mockAxios.onDelete(/\/_apis\/wit\/workitems\/12345/).reply(403, {
        message: 'User does not have permission to delete work items',
        errorCode: 403
      });

      const result = await client.deleteWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('User does not have permission to delete work items');
        expect(result.errorCode).toBe(403);
      }
    });

    it('should handle 404 Not Found errors', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/99999/).reply(404, {
        message: 'Work item 99999 does not exist or you do not have permissions to read it',
        errorCode: 404,
        typeKey: 'WorkItemNotFoundException'
      });

      const result = await client.getWorkItem(99999);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Work item 99999 does not exist or you do not have permissions to read it');
        expect(result.errorCode).toBe(404);
      }
    });

    it('should handle 409 Conflict errors', async () => {
      mockAxios.onPatch(/\/_apis\/wit\/workitems\/12345/).reply(409, {
        message: 'The work item has been modified by another user. Please refresh and try again.',
        errorCode: 409,
        typeKey: 'WorkItemConflictException'
      });

      const result = await client.updateWorkItem(12345, [
        { op: 'add', path: '/fields/System.State', value: 'Active' }
      ]);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('The work item has been modified by another user. Please refresh and try again.');
        expect(result.errorCode).toBe(409);
      }
    });

    it('should handle 429 Too Many Requests errors', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds/).reply(429, {
        message: 'Rate limit exceeded. Please try again later.',
        errorCode: 429
      });

      const result = await client.getAllBuilds();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Rate limit exceeded. Please try again later.');
        expect(result.errorCode).toBe(429);
      }
    });

    it('should handle 500 Internal Server Error', async () => {
      mockAxios.onPost(/\/_apis\/build\/builds/).reply(500, {
        message: 'Internal server error occurred while processing the request',
        errorCode: 500
      });

      const result = await client.queueBuild({ definition: { id: 123 } });

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Internal server error occurred while processing the request');
        expect(result.errorCode).toBe(500);
      }
    });

    it('should handle 503 Service Unavailable errors', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(503, {
        message: 'Service temporarily unavailable. Please try again later.',
        errorCode: 503
      });

      const result = await client.getAllPullRequests('repo-123');

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Service temporarily unavailable. Please try again later.');
        expect(result.errorCode).toBe(503);
      }
    });
  });

  describe('Network and Connection Errors', () => {
    it('should handle network timeout errors', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).timeout();

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('timeout');
      }
    });

    it('should handle network connection errors', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).networkError();

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBeDefined();
      }
    });

    it('should handle DNS resolution errors', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(() => {
        throw new Error('getaddrinfo ENOTFOUND dev.azure.com');
      });

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('ENOTFOUND');
      }
    });
  });

  describe('ADO-Specific Error Scenarios', () => {
    it('should handle invalid PAT token format', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(401, {
        message: 'Personal access token is malformed',
        errorCode: 401,
        typeKey: 'InvalidPersonalAccessTokenException'
      });

      const result = await client.getAllWorkItems();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Personal access token is malformed');
      }
    });

    it('should handle organization not found', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(404, {
        message: 'Organization "non-existent-org" not found',
        errorCode: 404,
        typeKey: 'OrganizationNotFoundException'
      });

      const result = await client.getAllWorkItems();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Organization "non-existent-org" not found');
      }
    });

    it('should handle project access denied', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds/).reply(403, {
        message: 'Access denied to project. User is not a member of the project.',
        errorCode: 403,
        typeKey: 'ProjectAccessDeniedException'
      });

      const result = await client.getAllBuilds();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Access denied to project. User is not a member of the project.');
      }
    });

    it('should handle repository not found in PR operations', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/invalid-repo\/pullrequests/).reply(404, {
        message: 'Repository "invalid-repo" not found',
        errorCode: 404,
        typeKey: 'RepositoryNotFoundException'
      });

      const result = await client.getAllPullRequests('invalid-repo');

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Repository "invalid-repo" not found');
      }
    });

    it('should handle build definition not found', async () => {
      mockAxios.onPost(/\/_apis\/build\/builds/).reply(400, {
        message: 'Build definition with id 99999 not found or access denied',
        errorCode: 400,
        typeKey: 'BuildDefinitionNotFoundException'
      });

      const result = await client.queueBuild({ definition: { id: 99999 } });

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Build definition with id 99999 not found or access denied');
      }
    });

    it('should handle invalid work item type in creation', async () => {
      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$InvalidType/).reply(400, {
        message: 'Work item type "InvalidType" does not exist in this project',
        errorCode: 400,
        typeKey: 'InvalidWorkItemTypeException'
      });

      const result = await client.createWorkItem('InvalidType', [
        { op: 'add', path: '/fields/System.Title', value: 'Test' }
      ]);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Work item type "InvalidType" does not exist in this project');
      }
    });

    it('should handle required field validation errors', async () => {
      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Bug/).reply(400, {
        message: 'Required field "System.Title" is missing or empty',
        errorCode: 400,
        typeKey: 'RequiredFieldException'
      });

      const result = await client.createWorkItem('Bug', [
        { op: 'add', path: '/fields/System.Description', value: 'Bug description without title' }
      ]);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Required field "System.Title" is missing or empty');
      }
    });

    it('should handle pull request merge conflicts', async () => {
      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(409, {
        message: 'Pull request cannot be created due to merge conflicts between source and target branches',
        errorCode: 409,
        typeKey: 'PullRequestMergeConflictException'
      });

      const result = await client.createPullRequest('repo-123', {
        sourceRefName: 'refs/heads/conflicting-branch',
        targetRefName: 'refs/heads/main',
        title: 'Conflicting PR'
      });

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Pull request cannot be created due to merge conflicts between source and target branches');
      }
    });

    it('should handle invalid branch references', async () => {
      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(400, {
        message: 'Source branch "refs/heads/non-existent" does not exist',
        errorCode: 400,
        typeKey: 'InvalidBranchReferenceException'
      });

      const result = await client.createPullRequest('repo-123', {
        sourceRefName: 'refs/heads/non-existent',
        targetRefName: 'refs/heads/main',
        title: 'Invalid branch PR'
      });

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Source branch "refs/heads/non-existent" does not exist');
      }
    });
  });

  describe('Malformed Response Handling', () => {
    it('should handle responses without error message', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(500, {
        errorCode: 500
        // No message field
      });

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBeDefined();
        expect(result.errorCode).toBe(500);
      }
    });

    it('should handle empty error responses', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(404, '');

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBeDefined();
        expect(result.errorCode).toBe(404);
      }
    });

    it('should handle non-JSON error responses', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(500, 'Internal Server Error');

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBeDefined();
        expect(result.errorCode).toBe(500);
      }
    });
  });

  describe('Error Context and Recovery', () => {
    it('should preserve original request context in errors', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(404, {
        message: 'Work item not found',
        errorCode: 404
      });

      const result = await client.getWorkItem(12345, {
        fields: 'System.Id,System.Title',
        expand: 'relations'
      });

      expect(isAdoError(result)).toBe(true);
      // The error should be returned without losing the original request context
      if ('message' in result) {
        expect(result.message).toBe('Work item not found');
        expect(result.errorCode).toBe(404);
      }
    });

    it('should handle cascading errors in complex operations', async () => {
      // Simulate a scenario where getting work item succeeds but getting updates fails
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345$/).reply(200, {
        id: 12345,
        fields: { 'System.Title': 'Test Work Item' }
      });

      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345\/updates/).reply(403, {
        message: 'Access denied to work item history',
        errorCode: 403
      });

      // First call should succeed
      const workItem = await client.getWorkItem(12345);
      expect(isAdoError(workItem)).toBe(false);

      // Second call should fail gracefully
      const updates = await client.getWorkItemUpdates(12345);
      expect(isAdoError(updates)).toBe(true);
      if ('message' in updates) {
        expect(updates.message).toBe('Access denied to work item history');
      }
    });

    it('should handle partial failures in batch operations', async () => {
      // Test getting multiple work items where some succeed and some fail
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(207, {
        // Multi-status response - some items found, some not
        value: [
          {
            id: 12345,
            fields: { 'System.Title': 'Found Work Item' }
          }
        ],
        count: 1,
        errors: [
          {
            id: 99999,
            message: 'Work item 99999 not found',
            errorCode: 404
          }
        ]
      });

      const result = await client.getAllWorkItems({ ids: '12345,99999' });

      // Should still return response even with partial errors
      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.value![0].id).toBe(12345);
      }
    });
  });

  describe('Client Configuration Errors', () => {
    it('should handle invalid organization names gracefully', async () => {
      const invalidClient = new AdoClient({
        organization: 'invalid-org-name-with-special-chars!@#',
        personalAccessToken: 'valid-token'
      }, axiosInstance);

      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(400, {
        message: 'Invalid organization name format',
        errorCode: 400
      });

      const result = await invalidClient.getAllWorkItems();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Invalid organization name format');
      }
    });

    it('should handle empty or invalid PAT tokens', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(401, {
        message: 'Authentication failed. The personal access token is either empty or invalid.',
        errorCode: 401
      });

      const result = await client.getAllWorkItems();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Authentication failed. The personal access token is either empty or invalid.');
      }
    });
  });

  describe('Error Recovery Patterns', () => {
    it('should provide consistent error structure across all operations', async () => {
      const operations = [
        () => client.getWorkItem(99999),
        () => client.getAllBuilds(),
        () => client.getPullRequest('invalid-repo', 123),
        () => client.createWorkItem('InvalidType', [])
      ];

      // Mock all to return 404 errors
      mockAxios.onAny().reply(404, {
        message: 'Resource not found',
        errorCode: 404
      });

      for (const operation of operations) {
        const result = await operation();
        expect(isAdoError(result)).toBe(true);
        if ('message' in result) {
          expect(result.message).toBe('Resource not found');
          expect(result.errorCode).toBe(404);
          expect(typeof result.message).toBe('string');
          expect(typeof result.errorCode).toBe('number');
        }
      }
    });

    it('should maintain error structure when axios throws', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(() => {
        throw new Error('Network connection failed');
      });

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Network connection failed');
        expect(result.errorCode).toBeUndefined(); // Network errors don't have HTTP status
      }
    });
  });
});