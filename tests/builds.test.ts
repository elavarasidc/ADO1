import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AdoClient } from '../src/client';
import { isAdoError, isAdoResponse } from './setup';
import {
  mockBuild,
  mockBuildsResponse,
  mockBuildDefinition,
  mockBuildDefinitionsResponse,
  mockBuildLogsResponse,
  mockBuildLogContent,
  mockAdoError
} from './mocks/mockData';
import { BuildStatus, BuildResult, BuildReason } from '../src/types';

describe('AdoClient - Build Operations', () => {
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

  describe('getAllBuilds', () => {
    it('should successfully get all builds', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds/).reply(200, mockBuildsResponse);

      const result = await client.getAllBuilds();

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.count).toBe(1);
        expect(result.value![0].id).toBe(789);
        expect(result.value![0].buildNumber).toBe('20240101.1');
        expect(result.value![0].status).toBe(BuildStatus.Completed);
        expect(result.value![0].result).toBe(BuildResult.Succeeded);
      }
    });

    it('should handle comprehensive query parameters', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds/).reply((config) => {
        expect(config.params).toEqual({
          definitions: '123,456',
          statusFilter: 'completed',
          resultFilter: 'succeeded',
          reasonFilter: 'manual',
          top: 10,
          branchName: 'refs/heads/main',
          repositoryId: 'repo-123',
          buildIds: '789,790',
          queryOrder: 'finishTimeDescending',
          'api-version': '7.1-preview.3'
        });
        return [200, mockBuildsResponse];
      });

      await client.getAllBuilds({
        definitions: '123,456',
        statusFilter: 'completed',
        resultFilter: 'succeeded',
        reasonFilter: 'manual',
        top: 10,
        branchName: 'refs/heads/main',
        repositoryId: 'repo-123',
        buildIds: '789,790',
        queryOrder: 'finishTimeDescending'
      });
    });

    it('should filter builds by date range', async () => {
      const minTime = new Date('2024-01-01T00:00:00Z');
      const maxTime = new Date('2024-01-31T23:59:59Z');

      mockAxios.onGet(/\/_apis\/build\/builds/).reply((config) => {
        expect(config.params.minTime).toBeDefined();
        expect(config.params.maxTime).toBeDefined();
        return [200, mockBuildsResponse];
      });

      await client.getAllBuilds({
        minTime,
        maxTime,
        top: 50
      });
    });

    it('should handle gating build status filtering', async () => {
      // Test filtering for completed builds (gating builds)
      mockAxios.onGet(/\/_apis\/build\/builds/).reply((config) => {
        expect(config.params.statusFilter).toBe('completed');
        expect(config.params.reasonFilter).toBe('pullRequest');
        return [200, mockBuildsResponse];
      });

      const result = await client.getAllBuilds({
        statusFilter: 'completed',
        reasonFilter: 'pullRequest', // Gating builds
        top: 20
      });

      expect(isAdoResponse(result)).toBe(true);
    });

    it('should handle errors when getting builds', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds/).reply(403, {
        message: 'Access denied to build information',
        errorCode: 403
      });

      const result = await client.getAllBuilds();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('Access denied');
        expect(result.errorCode).toBe(403);
      }
    });
  });

  describe('getBuild', () => {
    it('should successfully get a specific build', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds\/789/).reply(200, mockBuild);

      const result = await client.getBuild(789);

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(789);
        expect(result.buildNumber).toBe('20240101.1');
        expect(result.status).toBe(BuildStatus.Completed);
        expect(result.result).toBe(BuildResult.Succeeded);
        expect(result.definition?.name).toBe('CI Build');
        expect(result.sourceBranch).toBe('refs/heads/main');
        expect(result.reason).toBe('manual');
      }
    });

    it('should get gating build status information', async () => {
      const gatingBuild = {
        ...mockBuild,
        reason: BuildReason.PullRequest,
        sourceBranch: 'refs/pull/123/merge',
        status: BuildStatus.InProgress
      };

      mockAxios.onGet(/\/_apis\/build\/builds\/789/).reply(200, gatingBuild);

      const result = await client.getBuild(789);

      expect(isAdoError(result)).toBe(false);
      if ('reason' in result) {
        expect(result.reason).toBe(BuildReason.PullRequest);
        expect(result.sourceBranch).toBe('refs/pull/123/merge');
        expect(result.status).toBe(BuildStatus.InProgress);
      }
    });

    it('should handle build not found error', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds\/99999/).reply(404, {
        message: 'Build 99999 not found',
        errorCode: 404
      });

      const result = await client.getBuild(99999);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('Build 99999 not found');
        expect(result.errorCode).toBe(404);
      }
    });

    it('should handle property filters', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds\/789/).reply((config) => {
        expect(config.params.propertyFilters).toBe('status,result,definition');
        return [200, mockBuild];
      });

      await client.getBuild(789, {
        propertyFilters: 'status,result,definition'
      });
    });
  });

  describe('getBuildLogs', () => {
    it('should get build logs references', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds\/789\/logs/).reply(200, mockBuildLogsResponse);

      const result = await client.getBuildLogs(789);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.value![0].id).toBe(1);
        expect(result.value![0].type).toBe('Container');
        expect(result.value![0].url).toContain('/logs/1');
      }
    });

    it('should handle builds with no logs', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds\/789\/logs/).reply(200, {
        value: [],
        count: 0
      });

      const result = await client.getBuildLogs(789);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(0);
        expect(result.count).toBe(0);
      }
    });

    it('should handle errors when accessing build logs', async () => {
      mockAxios.onGet(/\/_apis\/build\/builds\/789\/logs/).reply(403, {
        message: 'Access denied to build logs',
        errorCode: 403
      });

      const result = await client.getBuildLogs(789);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('Access denied to build logs');
      }
    });
  });

  describe('queueBuild', () => {
    it('should successfully queue a new build', async () => {
      const buildRequest = {
        definition: { id: 456 },
        sourceBranch: 'refs/heads/main',
        reason: BuildReason.Manual
      };

      const queuedBuild = {
        ...mockBuild,
        id: 790,
        status: BuildStatus.NotStarted,
        result: BuildResult.None
      };

      mockAxios.onPost(/\/_apis\/build\/builds/).reply(200, queuedBuild);

      const result = await client.queueBuild(buildRequest);

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(790);
        expect(result.status).toBe(BuildStatus.NotStarted);
        expect(result.definition?.id).toBe(456);
      }
    });

    it('should restart a gating build', async () => {
      // Scenario: Restart a failed gating build for a PR
      const restartBuildRequest = {
        definition: { id: 456 },
        sourceBranch: 'refs/pull/123/merge',
        reason: BuildReason.PullRequest,
        sourceVersion: 'abc123def456'
      };

      const restartedBuild = {
        ...mockBuild,
        id: 791,
        reason: BuildReason.PullRequest,
        sourceBranch: 'refs/pull/123/merge',
        status: BuildStatus.NotStarted
      };

      mockAxios.onPost(/\/_apis\/build\/builds/).reply(200, restartedBuild);

      const result = await client.queueBuild(restartBuildRequest, {
        ignoreWarnings: true
      });

      expect(isAdoError(result)).toBe(false);
      if ('reason' in result) {
        expect(result.reason).toBe(BuildReason.PullRequest);
        expect(result.sourceBranch).toBe('refs/pull/123/merge');
        expect(result.status).toBe(BuildStatus.NotStarted);
      }
    });

    it('should handle queue parameters', async () => {
      mockAxios.onPost(/\/_apis\/build\/builds/).reply((config) => {
        expect(config.params).toEqual({
          ignoreWarnings: true,
          checkInTicket: 'ticket-123',
          sourceBuildId: 788,
          'api-version': '7.1-preview.3'
        });
        return [200, mockBuild];
      });

      await client.queueBuild({ definition: { id: 456 } }, {
        ignoreWarnings: true,
        checkInTicket: 'ticket-123',
        sourceBuildId: 788
      });
    });

    it('should handle queue build errors', async () => {
      mockAxios.onPost(/\/_apis\/build\/builds/).reply(400, {
        message: 'Build definition not found or disabled',
        errorCode: 400
      });

      const result = await client.queueBuild({
        definition: { id: 99999 }
      });

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('Build definition not found');
      }
    });
  });

  describe('retainBuild', () => {
    it('should successfully retain a build', async () => {
      mockAxios.onPost(/\/_apis\/build\/builds\/789\/retain/).reply(200);

      const result = await client.retainBuild(789);

      expect(result).toBeUndefined(); // Should return void on success
    });

    it('should handle retain build errors', async () => {
      mockAxios.onPost(/\/_apis\/build\/builds\/789\/retain/).reply(403, {
        message: 'Insufficient permissions to retain build',
        errorCode: 403
      });

      const result = await client.retainBuild(789);

      expect(isAdoError(result)).toBe(true);
      if (result && 'message' in result) {
        expect(result.message).toContain('Insufficient permissions');
      }
    });
  });

  describe('getBuildDefinitions', () => {
    it('should get all build definitions', async () => {
      mockAxios.onGet(/\/_apis\/build\/definitions/).reply(200, mockBuildDefinitionsResponse);

      const result = await client.getBuildDefinitions();

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.value![0].id).toBe(456);
        expect(result.value![0].name).toBe('CI Build');
        expect(result.value![0].queueStatus).toBe('enabled');
      }
    });

    it('should filter build definitions with comprehensive parameters', async () => {
      mockAxios.onGet(/\/_apis\/build\/definitions/).reply((config) => {
        expect(config.params).toEqual({
          name: 'CI*',
          repositoryId: 'repo-123',
          repositoryType: 'TfsGit',
          path: '\\CI',
          includeLatestBuilds: true,
          includeAllProperties: true,
          top: 25,
          yamlFilename: 'azure-pipelines.yml',
          'api-version': '7.1-preview.3'
        });
        return [200, mockBuildDefinitionsResponse];
      });

      await client.getBuildDefinitions({
        name: 'CI*',
        repositoryId: 'repo-123',
        repositoryType: 'TfsGit',
        path: '\\CI',
        includeLatestBuilds: true,
        includeAllProperties: true,
        top: 25,
        yamlFilename: 'azure-pipelines.yml'
      });
    });

    it('should handle date filters for build definitions', async () => {
      const builtAfter = new Date('2024-01-01T00:00:00Z');
      const notBuiltAfter = new Date('2024-01-15T00:00:00Z');

      mockAxios.onGet(/\/_apis\/build\/definitions/).reply((config) => {
        expect(config.params.builtAfter).toBeDefined();
        expect(config.params.notBuiltAfter).toBeDefined();
        return [200, mockBuildDefinitionsResponse];
      });

      await client.getBuildDefinitions({
        builtAfter,
        notBuiltAfter
      });
    });
  });

  describe('Integration scenarios', () => {
    it('should get complete gating build status workflow', async () => {
      // Scenario: Check gating build status for a PR
      const prBuildId = 789;
      
      // Get the build details
      mockAxios.onGet(/\/_apis\/build\/builds\/789/).reply(200, {
        ...mockBuild,
        reason: BuildReason.PullRequest,
        sourceBranch: 'refs/pull/123/merge',
        status: BuildStatus.Completed,
        result: BuildResult.Failed
      });

      // Get build logs to understand failure
      mockAxios.onGet(/\/_apis\/build\/builds\/789\/logs/).reply(200, mockBuildLogsResponse);

      const build = await client.getBuild(prBuildId);
      expect(isAdoError(build)).toBe(false);

      if ('reason' in build && build.reason === BuildReason.PullRequest) {
        expect(build.result).toBe(BuildResult.Failed);
        
        // Get logs to analyze failure
        const logs = await client.getBuildLogs(prBuildId);
        expect(isAdoResponse(logs)).toBe(true);
        
        if ('value' in logs && logs.value!.length > 0) {
          // In real scenario, you'd fetch individual log content
          expect(logs.value![0].url).toBeDefined();
        }
      }
    });

    it('should restart a failed gating build workflow', async () => {
      // Scenario: Restart a failed gating build
      
      // First get the failed build details
      const failedBuild = {
        ...mockBuild,
        id: 789,
        reason: BuildReason.PullRequest,
        sourceBranch: 'refs/pull/123/merge',
        sourceVersion: 'abc123def456',
        status: BuildStatus.Completed,
        result: BuildResult.Failed,
        definition: { id: 456 }
      };
      
      mockAxios.onGet(/\/_apis\/build\/builds\/789/).reply(200, failedBuild);
      
      const originalBuild = await client.getBuild(789);
      expect(isAdoError(originalBuild)).toBe(false);
      
      if ('definition' in originalBuild && 'sourceBranch' in originalBuild) {
        // Restart the build with same parameters
        const restartedBuild = {
          ...failedBuild,
          id: 792,
          status: BuildStatus.NotStarted,
          result: BuildResult.None
        };
        
        mockAxios.onPost(/\/_apis\/build\/builds/).reply(200, restartedBuild);
        
        const newBuild = await client.queueBuild({
          definition: originalBuild.definition!,
          sourceBranch: originalBuild.sourceBranch!,
          sourceVersion: originalBuild.sourceVersion,
          reason: BuildReason.PullRequest
        });
        
        expect(isAdoError(newBuild)).toBe(false);
        if ('id' in newBuild) {
          expect(newBuild.id).toBe(792);
          expect(newBuild.status).toBe(BuildStatus.NotStarted);
          
          // Retain the new build for investigation
          mockAxios.onPost(/\/_apis\/build\/builds\/792\/retain/).reply(200);
          
          const retainResult = await client.retainBuild(newBuild.id!);
          expect(retainResult).toBeUndefined();
        }
      }
    });

    it('should analyze build definitions for CI/CD pipeline setup', async () => {
      // Scenario: Analyze build definitions to understand CI/CD setup
      
      mockAxios.onGet(/\/_apis\/build\/definitions/).reply(200, {
        value: [
          { ...mockBuildDefinition, name: 'CI Build', path: '\\CI' },
          { ...mockBuildDefinition, id: 457, name: 'Release Build', path: '\\Release' },
          { ...mockBuildDefinition, id: 458, name: 'PR Validation', path: '\\PR' }
        ],
        count: 3
      });
      
      // Get all builds for analysis
      mockAxios.onGet(/\/_apis\/build\/builds/).reply(200, {
        value: [
          { ...mockBuild, definition: { id: 456, name: 'CI Build' }, reason: BuildReason.IndividualCI },
          { ...mockBuild, id: 790, definition: { id: 457, name: 'Release Build' }, reason: BuildReason.Manual },
          { ...mockBuild, id: 791, definition: { id: 458, name: 'PR Validation' }, reason: BuildReason.PullRequest }
        ],
        count: 3
      });
      
      const definitions = await client.getBuildDefinitions({
        includeLatestBuilds: true,
        top: 50
      });
      
      const recentBuilds = await client.getAllBuilds({
        top: 50,
        queryOrder: 'finishTimeDescending'
      });
      
      expect(isAdoResponse(definitions)).toBe(true);
      expect(isAdoResponse(recentBuilds)).toBe(true);
      
      if ('value' in definitions && 'value' in recentBuilds) {
        // Should be able to correlate definitions with builds
        expect(definitions.value).toHaveLength(3);
        expect(recentBuilds.value).toHaveLength(3);
        
        const prBuilds = recentBuilds.value!.filter(b => b.reason === BuildReason.PullRequest);
        const ciBuilds = recentBuilds.value!.filter(b => b.reason === BuildReason.IndividualCI);
        
        expect(prBuilds).toHaveLength(1);
        expect(ciBuilds).toHaveLength(1);
      }
    });

    it('should monitor build status over time', async () => {
      // Scenario: Monitor a build from queued to completion
      
      const buildStates = [
        { ...mockBuild, status: BuildStatus.NotStarted, result: BuildResult.None },
        { ...mockBuild, status: BuildStatus.InProgress, result: BuildResult.None },
        { ...mockBuild, status: BuildStatus.Completed, result: BuildResult.Succeeded }
      ];
      
      // Mock multiple calls to getBuild showing progression
      buildStates.forEach((state, index) => {
        mockAxios.onGet(/\/_apis\/build\/builds\/789/).replyOnce(200, state);
      });
      
      // Check initial state
      let build = await client.getBuild(789);
      expect(isAdoError(build)).toBe(false);
      if ('status' in build) {
        expect(build.status).toBe(BuildStatus.NotStarted);
      }
      
      // Check in-progress state
      build = await client.getBuild(789);
      expect(isAdoError(build)).toBe(false);
      if ('status' in build) {
        expect(build.status).toBe(BuildStatus.InProgress);
      }
      
      // Check final state
      build = await client.getBuild(789);
      expect(isAdoError(build)).toBe(false);
      if ('status' in build && 'result' in build) {
        expect(build.status).toBe(BuildStatus.Completed);
        expect(build.result).toBe(BuildResult.Succeeded);
      }
    });
  });
});