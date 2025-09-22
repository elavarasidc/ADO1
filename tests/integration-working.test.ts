import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AdoClient } from '../src/client';
import {
  mockWorkItem,
  mockParentWorkItem,
  mockChildWorkItem,
  mockPullRequest,
  mockCommentThreadsResponse,
  mockCommitsResponse,
  mockAssociatedWorkItemsResponse,
  mockBuild
} from './mocks/mockData';
import { BuildReason, BuildStatus, BuildResult } from '../src/types';
import { isAdoError, isAdoResponse } from './setup';

describe('AdoClient - Integration Tests', () => {
  let client: AdoClient;
  let mockAxios: MockAdapter;
  let axiosInstance: any;
  const repositoryId = 'repo-123';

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

  describe('Complete Work Item Workflow', () => {
    it('should create parent work item, then child work item with relationship', async () => {
      // 1. Create parent epic
      const parentCreateRequest = [
        { op: 'add' as const, path: '/fields/System.Title', value: 'Epic: Implement User Authentication' },
        { op: 'add' as const, path: '/fields/System.Description', value: 'Complete user authentication system' }
      ];

      const createdParent = { ...mockParentWorkItem, id: 50001 };
      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Epic/).reply(200, createdParent);

      const parentResult = await client.createWorkItem('Epic', parentCreateRequest);
      expect(isAdoError(parentResult)).toBe(false);

      if ('id' in parentResult) {
        // 2. Create child task linked to parent
        const childCreateRequest = [
          { op: 'add' as const, path: '/fields/System.Title', value: 'Task: Implement Login API' },
          {
            op: 'add' as const,
            path: '/relations/-',
            value: {
              rel: 'System.LinkTypes.Hierarchy-Forward',
              url: `https://dev.azure.com/test-org/_apis/wit/workItems/${parentResult.id}`,
              attributes: { comment: 'Parent epic' }
            }
          }
        ];

        const createdChild = {
          ...mockChildWorkItem,
          id: 50002,
          relations: [{
            rel: 'System.LinkTypes.Hierarchy-Forward',
            url: `https://dev.azure.com/test-org/_apis/wit/workItems/${parentResult.id}`,
            attributes: { comment: 'Parent epic' }
          }]
        };
        mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Task/).reply(200, createdChild);

        const childResult = await client.createWorkItem('Task', childCreateRequest);
        expect(isAdoError(childResult)).toBe(false);

        if ('id' in childResult && 'relations' in childResult) {
          // 3. Verify parent-child relationship
          expect(childResult.relations).toHaveLength(1);
          expect(childResult.relations![0].url).toContain(parentResult.id!.toString());

          // 4. Get parent work item to verify it exists
          mockAxios.onGet(/\/_apis\/wit\/workitems\/50001/).reply(200, createdParent);
          const parentVerification = await client.getWorkItem(parentResult.id!);
          expect(isAdoError(parentVerification)).toBe(false);
          if ('fields' in parentVerification) {
            expect(parentVerification.fields!['System.Title']).toBe('Parent Work Item');
          }
        }
      }
    });

    it('should get work item with all parent items in hierarchy', async () => {
      // Setup a hierarchy: Epic -> Feature -> Task
      const epic = { ...mockWorkItem, id: 10001, fields: { ...mockWorkItem.fields, 'System.WorkItemType': 'Epic', 'System.Title': 'Epic Item' } };
      const feature = {
        ...mockWorkItem,
        id: 10002,
        fields: { ...mockWorkItem.fields, 'System.WorkItemType': 'Feature', 'System.Title': 'Feature Item' },
        relations: [{
          rel: 'System.LinkTypes.Hierarchy-Reverse',
          url: 'https://dev.azure.com/test-org/_apis/wit/workItems/10001',
          attributes: { comment: 'Parent epic' }
        }]
      };
      const task = {
        ...mockWorkItem,
        id: 10003,
        fields: { ...mockWorkItem.fields, 'System.WorkItemType': 'Task', 'System.Title': 'Task Item' },
        relations: [{
          rel: 'System.LinkTypes.Hierarchy-Reverse',
          url: 'https://dev.azure.com/test-org/_apis/wit/workItems/10002',
          attributes: { comment: 'Parent feature' }
        }]
      };

      // Mock getting the task with relations
      mockAxios.onGet(/\/_apis\/wit\/workitems\/10003/).reply(200, task);
      mockAxios.onGet(/\/_apis\/wit\/workitems\/10002/).reply(200, feature);
      mockAxios.onGet(/\/_apis\/wit\/workitems\/10001/).reply(200, epic);

      // Get task and traverse up the hierarchy
      const taskItem = await client.getWorkItem(10003, { expand: 'relations' });
      expect(isAdoError(taskItem)).toBe(false);

      const parents = [];
      if ('relations' in taskItem && taskItem.relations) {
        // Find parent feature
        const parentRelation = taskItem.relations.find(r => r.rel === 'System.LinkTypes.Hierarchy-Reverse');
        if (parentRelation?.url) {
          const featureId = parseInt(parentRelation.url.split('/').pop()!);
          const featureItem = await client.getWorkItem(featureId, { expand: 'relations' });
          parents.push(featureItem);

          // Find parent epic
          if ('relations' in featureItem && featureItem.relations) {
            const epicRelation = featureItem.relations.find(r => r.rel === 'System.LinkTypes.Hierarchy-Reverse');
            if (epicRelation?.url) {
              const epicId = parseInt(epicRelation.url.split('/').pop()!);
              const epicItem = await client.getWorkItem(epicId);
              parents.push(epicItem);
            }
          }
        }
      }

      expect(parents).toHaveLength(2);
      expect(isAdoError(parents[0])).toBe(false);
      expect(isAdoError(parents[1])).toBe(false);
      if ('fields' in parents[0] && 'fields' in parents[1]) {
        expect(parents[0].fields!['System.WorkItemType']).toBe('Feature');
        expect(parents[1].fields!['System.WorkItemType']).toBe('Epic');
      }
    });
  });

  describe('Complete PR Analysis Workflow', () => {
    it('should get comprehensive PR data including work items, commits, and comments', async () => {
      const prId = 456;

      // Setup comprehensive PR data
      const prWithData = {
        ...mockPullRequest,
        pullRequestId: prId,
        title: 'Implement User Authentication Features',
        description: 'Fixes #10001, #10002, #10003'
      };

      // Mock all the API calls
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/456$/).reply(200, prWithData);
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/456\/workitems/).reply(200, {
        value: [
          { id: '10001', title: 'Epic: User Authentication', workItemType: 'Epic', state: 'Active' },
          { id: '10002', title: 'Feature: Login System', workItemType: 'Feature', state: 'Active' },
          { id: '10003', title: 'Task: JWT Implementation', workItemType: 'Task', state: 'Resolved' }
        ],
        count: 3
      });
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/456\/commits/).reply(200, {
        value: [
          {
            commitId: 'commit1',
            comment: 'Add JWT authentication service',
            changeCounts: { add: 15, edit: 3, delete: 0 },
            changes: [
              { changeType: 'add', item: { path: '/src/auth/jwt.service.ts' } },
              { changeType: 'add', item: { path: '/src/auth/auth.controller.ts' } },
              { changeType: 'edit', item: { path: '/src/app.module.ts' } }
            ]
          },
          {
            commitId: 'commit2',
            comment: 'Add login endpoint tests',
            changeCounts: { add: 8, edit: 1, delete: 0 },
            changes: [
              { changeType: 'add', item: { path: '/tests/auth/auth.controller.spec.ts' } },
              { changeType: 'edit', item: { path: '/package.json' } }
            ]
          }
        ],
        count: 2
      });
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/456\/threads/).reply(200, {
        value: [
          {
            id: 1,
            comments: [
              { id: 1, content: 'Please add input validation for the login endpoint', commentType: 'text' },
              { id: 2, content: 'Good point! I\'ll add validation in the next commit.', commentType: 'text' }
            ],
            threadContext: { filePath: '/src/auth/auth.controller.ts', rightFileStart: { line: 25 } }
          }
        ],
        count: 1
      });

      // Execute comprehensive PR analysis
      const pr = await client.getPullRequest(repositoryId, prId);
      const workItems = await client.getPullRequestWorkItems(repositoryId, prId);
      const commits = await client.getPullRequestCommits(repositoryId, prId);
      const threads = await client.getPullRequestThreads(repositoryId, prId);

      // Verify all data was retrieved
      expect(isAdoError(pr)).toBe(false);
      expect(isAdoResponse(workItems)).toBe(true);
      expect(isAdoResponse(commits)).toBe(true);
      expect(isAdoResponse(threads)).toBe(true);

      if ('pullRequestId' in pr && 'value' in workItems && 'value' in commits && 'value' in threads) {
        // Analyze work items coverage
        expect(workItems.value).toHaveLength(3);
        const workItemTypes = workItems.value!.map(wi => wi.workItemType);
        expect(workItemTypes).toContain('Epic');
        expect(workItemTypes).toContain('Feature');
        expect(workItemTypes).toContain('Task');

        // Analyze code changes
        expect(commits.value).toHaveLength(2);
        const totalChanges = commits.value!.reduce((total, commit) => ({
          add: total.add + (commit.changeCounts?.add || 0),
          edit: total.edit + (commit.changeCounts?.edit || 0),
          delete: total.delete + (commit.changeCounts?.delete || 0)
        }), { add: 0, edit: 0, delete: 0 });

        expect(totalChanges.add).toBe(23); // 15 + 8
        expect(totalChanges.edit).toBe(4);  // 3 + 1
        expect(totalChanges.delete).toBe(0);

        // Analyze review comments
        expect(threads.value).toHaveLength(1);
        const totalComments = threads.value!.reduce((total, thread) => total + (thread.comments?.length || 0), 0);
        expect(totalComments).toBe(2);
      }
    });
  });

  describe('Build and Gating Workflow', () => {
    it('should monitor and restart gating builds for PR', async () => {
      const prId = 123;
      const buildDefinitionId = 456;

      // 1. Get PR builds (gating builds)
      mockAxios.onGet(/\/_apis\/build\/builds/).reply(200, {
        value: [
          {
            id: 1001,
            buildNumber: 'PR-123.1',
            status: BuildStatus.Completed,
            result: BuildResult.Failed,
            reason: BuildReason.PullRequest,
            sourceBranch: `refs/pull/${prId}/merge`,
            definition: { id: buildDefinitionId, name: 'PR Validation' }
          }
        ],
        count: 1
      });

      const prBuilds = await client.getAllBuilds({
        reasonFilter: 'pullRequest',
        branchName: `refs/pull/${prId}/merge`,
        statusFilter: 'completed',
        top: 10
      });

      expect(isAdoResponse(prBuilds)).toBe(true);
      if ('value' in prBuilds) {
        expect(prBuilds.value).toHaveLength(1);
        expect(prBuilds.value![0].result).toBe(BuildResult.Failed);

        // 2. Get failed build details
        const failedBuild = prBuilds.value![0];
        mockAxios.onGet(/\/_apis\/build\/builds\/1001/).reply(200, failedBuild);

        const buildDetails = await client.getBuild(failedBuild.id!);
        expect(isAdoError(buildDetails)).toBe(false);

        // 3. Restart the gating build
        const restartedBuild = {
          ...failedBuild,
          id: 1002,
          status: BuildStatus.NotStarted,
          result: BuildResult.None
        };

        mockAxios.onPost(/\/_apis\/build\/builds/).reply(200, restartedBuild);

        const newBuild = await client.queueBuild({
          definition: { id: buildDefinitionId },
          sourceBranch: `refs/pull/${prId}/merge`,
          reason: BuildReason.PullRequest
        });

        expect(isAdoError(newBuild)).toBe(false);
        if ('id' in newBuild) {
          expect(newBuild.id).toBe(1002);
          expect(newBuild.status).toBe(BuildStatus.NotStarted);
        }
      }
    });
  });
});