import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AdoClient } from '../src/client';
import { mockWorkItem, mockPullRequest, mockBuild } from './mocks/mockData';
import { isAdoError, isAdoResponse } from './setup';

describe('AdoClient - API Integration', () => {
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
      personalAccessToken: 'test-token'
    }, axiosInstance);
  });

  afterEach(() => {
    mockAxios.restore();
  });

  it('should successfully get a work item', async () => {
    mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(200, mockWorkItem);

    const result = await client.getWorkItem(12345);

    expect(isAdoError(result)).toBe(false);
    expect(result).toHaveProperty('id', 12345);
    expect(result).toHaveProperty('fields');
    if ('fields' in result) {
      expect(result.fields!['System.Title']).toBe('Test Work Item');
    }
  });

  it('should handle work item not found error', async () => {
    mockAxios.onGet(/\/_apis\/wit\/workitems\/99999/).reply(404, {
      message: 'Work item not found',
      errorCode: 404
    });

    const result = await client.getWorkItem(99999);

    expect(isAdoError(result)).toBe(true);
    if ('message' in result) {
      expect(result.message).toContain('Work item not found');
    }
  });

  it('should successfully get all work items', async () => {
    mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(200, {
      value: [mockWorkItem],
      count: 1
    });

    const result = await client.getAllWorkItems();

    expect(isAdoResponse(result)).toBe(true);
    if ('value' in result) {
      expect(result.value).toHaveLength(1);
      expect(result.count).toBe(1);
    }
  });

  it('should successfully get a pull request', async () => {
    mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123/).reply(200, mockPullRequest);

    const result = await client.getPullRequest('repo-123', 123);

    expect(isAdoError(result)).toBe(false);
    expect(result).toHaveProperty('pullRequestId', 123);
    expect(result).toHaveProperty('title', 'Add new feature');
  });

  it('should successfully get a build', async () => {
    mockAxios.onGet(/\/_apis\/build\/builds\/789/).reply(200, mockBuild);

    const result = await client.getBuild(789);

    expect(isAdoError(result)).toBe(false);
    expect(result).toHaveProperty('id', 789);
    expect(result).toHaveProperty('buildNumber', '20240101.1');
  });

  it('should create a work item', async () => {
    const createRequest = [
      { op: 'add' as const, path: '/fields/System.Title', value: 'New Work Item' }
    ];

    const createdWorkItem = { ...mockWorkItem, id: 12346 };
    mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Task/).reply(200, createdWorkItem);

    const result = await client.createWorkItem('Task', createRequest);

    expect(isAdoError(result)).toBe(false);
    expect(result).toHaveProperty('id', 12346);
  });

  it('should create a pull request', async () => {
    const createRequest = {
      sourceRefName: 'refs/heads/feature/test',
      targetRefName: 'refs/heads/main',
      title: 'Test PR'
    };

    const createdPR = { ...mockPullRequest, pullRequestId: 124 };
    mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(200, createdPR);

    const result = await client.createPullRequest('repo-123', createRequest);

    expect(isAdoError(result)).toBe(false);
    expect(result).toHaveProperty('pullRequestId', 124);
  });

  it('should queue a build', async () => {
    const buildRequest = { definition: { id: 456 } };
    const queuedBuild = { ...mockBuild, id: 790 };
    
    mockAxios.onPost(/\/_apis\/build\/builds/).reply(200, queuedBuild);

    const result = await client.queueBuild(buildRequest);

    expect(isAdoError(result)).toBe(false);
    expect(result).toHaveProperty('id', 790);
  });

  it('should handle network errors gracefully', async () => {
    mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).networkError();

    const result = await client.getWorkItem(12345);

    expect(isAdoError(result)).toBe(true);
    if ('message' in result) {
      expect(result.message).toBeDefined();
    }
  });
});