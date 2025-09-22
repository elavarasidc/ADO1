import { AdoClient } from '../src/client';
import { mockWorkItem } from './mocks/mockData';
import { isAdoError, isAdoResponse } from './setup';

describe('AdoClient - Basic Functionality', () => {
  it('should create an ADO client instance', () => {
    const client = new AdoClient({
      organization: 'test-org',
      personalAccessToken: 'test-token'
    });

    expect(client).toBeDefined();
    expect(client).toBeInstanceOf(AdoClient);
  });

  it('should have all required methods', () => {
    const client = new AdoClient({
      organization: 'test-org',
      personalAccessToken: 'test-token'
    });

    // Work item methods
    expect(typeof client.getAllWorkItems).toBe('function');
    expect(typeof client.getWorkItem).toBe('function');
    expect(typeof client.createWorkItem).toBe('function');
    expect(typeof client.updateWorkItem).toBe('function');
    expect(typeof client.deleteWorkItem).toBe('function');

    // Pull request methods
    expect(typeof client.getAllPullRequests).toBe('function');
    expect(typeof client.getPullRequest).toBe('function');
    expect(typeof client.createPullRequest).toBe('function');
    expect(typeof client.getPullRequestThreads).toBe('function');
    expect(typeof client.createPullRequestComment).toBe('function');
    expect(typeof client.getPullRequestCommits).toBe('function');
    expect(typeof client.getPullRequestWorkItems).toBe('function');

    // Build methods
    expect(typeof client.getAllBuilds).toBe('function');
    expect(typeof client.getBuild).toBe('function');
    expect(typeof client.queueBuild).toBe('function');
    expect(typeof client.retainBuild).toBe('function');
    expect(typeof client.getBuildLogs).toBe('function');
    expect(typeof client.getBuildDefinitions).toBe('function');
  });

  it('should test helper functions', () => {
    // Test isAdoError helper
    expect(isAdoError({ message: 'Error' })).toBe(true);
    expect(isAdoError({ value: [] })).toBe(false);
    expect(isAdoError(null)).toBe(false);

    // Test isAdoResponse helper
    expect(isAdoResponse({ value: [], count: 0 })).toBe(true);
    expect(isAdoResponse({ value: [] })).toBe(true);
    expect(isAdoResponse({ count: 5 })).toBe(true);
    expect(isAdoResponse({ message: 'Error' })).toBe(false);
    expect(isAdoResponse(null)).toBe(false);
  });

  it('should validate mock data structure', () => {
    expect(mockWorkItem).toBeDefined();
    expect(mockWorkItem.id).toBe(12345);
    expect(mockWorkItem.fields).toBeDefined();
    expect(mockWorkItem.fields!['System.Title']).toBe('Test Work Item');
    expect(mockWorkItem.relations).toBeDefined();
    expect(mockWorkItem.relations).toHaveLength(1);
  });
});