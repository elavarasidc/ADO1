import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AdoClient } from '../src/client';
import {
  mockWorkItem,
  mockParentWorkItem,
  mockChildWorkItem,
  mockPullRequest,
  mockPullRequestsResponse,
  mockCommentThreadsResponse,
  mockCommitsResponse,
  mockAssociatedWorkItemsResponse,
  mockBuild,
  mockBuildsResponse,
  mockBuildDefinitionsResponse,
  mockComment,
  mockCommentThread
} from './mocks/mockData';
import { CreateWorkItemRequest, CreatePullRequestRequest, CommentType, BuildReason, BuildStatus, BuildResult } from '../src/types';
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
      personalAccessToken: 'test-token',
      apiVersion: '7.1-preview.3'
    }, axiosInstance);
  });

  afterEach(() => {
    mockAxios.restore();
  });

  describe('End-to-End Work Item Workflows', () => {
    it('should complete full work item lifecycle: create parent, create child, get relationships', async () => {
      // 1. Create parent epic
      const parentCreateRequest: CreateWorkItemRequest[] = [
        { op: 'add', path: '/fields/System.Title', value: 'Epic: Implement User Authentication' },
        { op: 'add', path: '/fields/System.Description', value: 'Complete user authentication system' },
        { op: 'add', path: '/fields/System.AreaPath', value: 'MyProject\\Security' }
      ];

      const createdParent = { ...mockParentWorkItem, id: 50001 };
      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Epic/).reply(200, createdParent);

      const parentResult = await client.createWorkItem('Epic', parentCreateRequest);
      expect(isAdoError(parentResult)).toBe(false);

      if ('id' in parentResult) {
        // 2. Create child task linked to parent
        const childCreateRequest: CreateWorkItemRequest[] = [
          { op: 'add', path: '/fields/System.Title', value: 'Task: Implement Login API' },
          { op: 'add', path: '/fields/System.Description', value: 'Create login endpoint with JWT tokens' },
          {
            op: 'add',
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

          // 5. Update child task progress
          const updateRequest: CreateWorkItemRequest[] = [
            { op: 'add', path: '/fields/System.State', value: 'Active' },
            { op: 'add', path: '/fields/System.AssignedTo', value: 'developer@company.com' }
          ];

          const updatedChild = {
            ...createdChild,
            rev: 2,
            fields: {
              ...createdChild.fields,
              'System.State': 'Active',
              'System.AssignedTo': 'developer@company.com'
            }
          };
          mockAxios.onPatch(/\/_apis\/wit\/workitems\/50002/).reply(200, updatedChild);

          const updateResult = await client.updateWorkItem(childResult.id!, updateRequest);
          expect(isAdoError(updateResult)).toBe(false);
          if ('fields' in updateResult) {
            expect(updateResult.fields!['System.State']).toBe('Active');
            expect(updateResult.fields!['System.AssignedTo']).toBe('developer@company.com');
          }
        }
      }
    });

    it('should trace work item relationships and find all parent items', async () => {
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

  describe('Complete Pull Request Analysis Workflow', () => {
    it('should analyze PR with all related data: work items, commits, comments, files changed', async () => {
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
          },
          {
            id: 2,
            comments: [
              { id: 3, content: 'Consider using bcrypt for password hashing', commentType: 'text' }
            ],
            threadContext: { filePath: '/src/auth/jwt.service.ts', rightFileStart: { line: 45 } }
          }
        ],
        count: 2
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

        // Analyze file changes
        const allChanges = commits.value!.flatMap(c => c.changes || []);
        const filePaths = allChanges.map(change => change.item?.path).filter(Boolean);
        expect(filePaths).toContain('/src/auth/jwt.service.ts');
        expect(filePaths).toContain('/src/auth/auth.controller.ts');
        expect(filePaths).toContain('/tests/auth/auth.controller.spec.ts');

        // Analyze review comments
        expect(threads.value).toHaveLength(2);
        const totalComments = threads.value!.reduce((total, thread) => total + (thread.comments?.length || 0), 0);
        expect(totalComments).toBe(3);

        // Verify comments are on relevant files
        const commentedFiles = threads.value!.map(t => t.threadContext?.filePath).filter(Boolean);
        expect(commentedFiles).toContain('/src/auth/auth.controller.ts');
        expect(commentedFiles).toContain('/src/auth/jwt.service.ts');
      }
    });

    it('should create PR and handle review workflow', async () => {
      // 1. Create pull request
      const createRequest: CreatePullRequestRequest = {
        sourceRefName: 'refs/heads/feature/user-auth',
        targetRefName: 'refs/heads/main',
        title: 'Implement user authentication system',
        description: 'Adds JWT-based authentication\n\nFixes #10001\nFixes #10002',
        isDraft: false
      };

      const createdPR = { ...mockPullRequest, pullRequestId: 789, title: createRequest.title };
      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(200, createdPR);

      const pr = await client.createPullRequest(repositoryId, createRequest);
      expect(isAdoError(pr)).toBe(false);

      if ('pullRequestId' in pr) {
        // 2. Simulate getting review comments
        mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/789\/threads/).reply(200, {
          value: [{
            id: 10,
            comments: [{
              id: 100,
              content: 'Please add unit tests for the authentication service',
              commentType: 'text',
              author: { displayName: 'Senior Developer' }
            }],
            status: 'active'
          }],
          count: 1
        });

        const reviewThreads = await client.getPullRequestThreads(repositoryId, pr.pullRequestId!);
        expect(isAdoResponse(reviewThreads)).toBe(true);

        // 3. Reply to review comment
        const replyComment = {
          content: 'Great suggestion! I\'ll add comprehensive unit tests for the auth service.',
          commentType: CommentType.Text
        };

        const createdReply = {
          id: 101,
          content: replyComment.content,
          commentType: CommentType.Text,
          author: { displayName: 'Developer' }
        };

        mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/789\/threads\/10\/comments/).reply(200, createdReply);

        const reply = await client.createPullRequestComment(repositoryId, pr.pullRequestId!, 10, replyComment);
        expect(isAdoError(reply)).toBe(false);
        if ('content' in reply) {
          expect(reply.content).toBe(replyComment.content);
        }

        // 4. Verify work items are linked
        mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/789\/workitems/).reply(200, {
          value: [
            { id: '10001', title: 'User Authentication Epic' },
            { id: '10002', title: 'Login System Feature' }
          ],
          count: 2
        });

        const linkedWorkItems = await client.getPullRequestWorkItems(repositoryId, pr.pullRequestId!);
        expect(isAdoResponse(linkedWorkItems)).toBe(true);
        if ('value' in linkedWorkItems) {
          expect(linkedWorkItems.value).toHaveLength(2);
        }
      }
    });
  });

  describe('Build and Gating Workflow Integration', () => {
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

        // 3. Get build logs to understand failure
        mockAxios.onGet(/\/_apis\/build\/builds\/1001\/logs/).reply(200, {
          value: [
            { id: 1, type: 'Container', url: 'https://dev.azure.com/test-org/_apis/build/builds/1001/logs/1' }
          ],
          count: 1
        });

        const logs = await client.getBuildLogs(failedBuild.id!);
        expect(isAdoResponse(logs)).toBe(true);

        // 4. Restart the gating build
        const restartedBuild = {
          id: 1002,
          buildNumber: 'PR-123.2',
          status: BuildStatus.NotStarted,
          result: BuildResult.None,
          reason: BuildReason.PullRequest,
          sourceBranch: `refs/pull/${prId}/merge`,
          definition: { id: buildDefinitionId }
        };

        mockAxios.onPost(/\/_apis\/build\/builds/).reply(200, restartedBuild);

        const newBuild = await client.queueBuild({
          definition: { id: buildDefinitionId },
          sourceBranch: `refs/pull/${prId}/merge`,
          reason: BuildReason.PullRequest
        });

        expect(isAdoError(newBuild)).toBe(false);
        if ('id' in newBuild) {
          expect(newBuild.status).toBe(BuildStatus.NotStarted);
          expect(newBuild.reason).toBe(BuildReason.PullRequest);

          // 5. Retain the new build for analysis
          mockAxios.onPost(/\/_apis\/build\/builds\/1002\/retain/).reply(200);
          const retainResult = await client.retainBuild(newBuild.id!);
          expect(retainResult).toBeUndefined();
        }
      }
    });

    it('should get comprehensive gating build status for multiple PRs', async () => {
      // Scenario: Monitor gating builds across multiple active PRs
      const activePRs = [123, 124, 125];

      // Mock builds for each PR
      mockAxios.onGet(/\/_apis\/build\/builds/).reply(200, {
        value: [
          {
            id: 2001,
            buildNumber: 'PR-123.1',
            status: BuildStatus.Completed,
            result: BuildResult.Succeeded,
            reason: BuildReason.PullRequest,
            sourceBranch: 'refs/pull/123/merge'
          },
          {
            id: 2002,
            buildNumber: 'PR-124.1',
            status: BuildStatus.InProgress,
            result: BuildResult.None,
            reason: BuildReason.PullRequest,
            sourceBranch: 'refs/pull/124/merge'
          },
          {
            id: 2003,
            buildNumber: 'PR-125.1',
            status: BuildStatus.Completed,
            result: BuildResult.Failed,
            reason: BuildReason.PullRequest,
            sourceBranch: 'refs/pull/125/merge'
          }
        ],
        count: 3
      });

      const gatingBuilds = await client.getAllBuilds({
        reasonFilter: 'pullRequest',
        top: 50,
        queryOrder: 'finishTimeDescending'
      });

      expect(isAdoResponse(gatingBuilds)).toBe(true);
      if ('value' in gatingBuilds) {
        expect(gatingBuilds.value).toHaveLength(3);

        // Analyze build status across PRs
        const buildsByPR = gatingBuilds.value!.reduce((acc, build) => {
          const prMatch = build.sourceBranch?.match(/refs\/pull\/(\d+)\/merge/);
          if (prMatch) {
            acc[prMatch[1]] = build;
          }
          return acc;
        }, {} as any);

        expect(buildsByPR['123'].result).toBe(BuildResult.Succeeded);
        expect(buildsByPR['124'].status).toBe(BuildStatus.InProgress);
        expect(buildsByPR['125'].result).toBe(BuildResult.Failed);

        // Identify PRs that need attention
        const failedPRs = Object.entries(buildsByPR)
          .filter(([_, build]) => (build as any).result === BuildResult.Failed)
          .map(([prNumber, _]) => prNumber);

        expect(failedPRs).toContain('125');
      }
    });
  });

  describe('Cross-Feature Integration Scenarios', () => {
    it('should complete work item to deployment workflow', async () => {
      // Scenario: Track a work item from creation to deployment
      
      // 1. Create work item
      const workItemRequest: CreateWorkItemRequest[] = [
        { op: 'add', path: '/fields/System.Title', value: 'Add user profile management' },
        { op: 'add', path: '/fields/System.Description', value: 'Users should be able to update their profiles' }
      ];

      const createdWorkItem = { ...mockWorkItem, id: 60001 };
      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Feature/).reply(200, createdWorkItem);

      const workItem = await client.createWorkItem('Feature', workItemRequest);
      expect(isAdoError(workItem)).toBe(false);

      if ('id' in workItem) {
        // 2. Create PR linked to work item
        const prRequest: CreatePullRequestRequest = {
          sourceRefName: 'refs/heads/feature/user-profile',
          targetRefName: 'refs/heads/main',
          title: 'Add user profile management',
          description: `Implements user profile features\n\nFixes #${workItem.id}`
        };

        const createdPR = { ...mockPullRequest, pullRequestId: 301 };
        mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(200, createdPR);

        const pr = await client.createPullRequest(repositoryId, prRequest);
        expect(isAdoError(pr)).toBe(false);

        if ('pullRequestId' in pr) {
          // 3. Verify PR is linked to work item
          mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/301\/workitems/).reply(200, {
            value: [{ id: workItem.id!.toString(), title: 'Add user profile management' }],
            count: 1
          });

          const linkedItems = await client.getPullRequestWorkItems(repositoryId, pr.pullRequestId!);
          expect(isAdoResponse(linkedItems)).toBe(true);
          if ('value' in linkedItems) {
            expect(linkedItems.value![0].id).toBe(workItem.id!.toString());
          }

          // 4. PR triggers gating build
          mockAxios.onGet(/\/_apis\/build\/builds/).reply(200, {
            value: [{
              id: 3001,
              reason: BuildReason.PullRequest,
              sourceBranch: `refs/pull/${pr.pullRequestId}/merge`,
              status: BuildStatus.Completed,
              result: BuildResult.Succeeded
            }],
            count: 1
          });

          const gatingBuilds = await client.getAllBuilds({
            reasonFilter: 'pullRequest',
            branchName: `refs/pull/${pr.pullRequestId}/merge`
          });

          expect(isAdoResponse(gatingBuilds)).toBe(true);
          if ('value' in gatingBuilds) {
            expect(gatingBuilds.value![0].result).toBe(BuildResult.Succeeded);
          }

          // 5. Update work item to reflect completion
          const completeRequest: CreateWorkItemRequest[] = [
            { op: 'add', path: '/fields/System.State', value: 'Resolved' },
            { op: 'add', path: '/fields/Microsoft.VSTS.Common.ResolvedReason', value: 'Fixed' }
          ];

          const completedWorkItem = {
            ...createdWorkItem,
            rev: 2,
            fields: {
              ...createdWorkItem.fields,
              'System.State': 'Resolved',
              'Microsoft.VSTS.Common.ResolvedReason': 'Fixed'
            }
          };

          mockAxios.onPatch(/\/_apis\/wit\/workitems\/60001/).reply(200, completedWorkItem);

          const updatedWorkItem = await client.updateWorkItem(workItem.id!, completeRequest);
          expect(isAdoError(updatedWorkItem)).toBe(false);
          if ('fields' in updatedWorkItem) {
            expect(updatedWorkItem.fields!['System.State']).toBe('Resolved');
          }
        }
      }
    });

    it('should analyze team productivity across work items, PRs, and builds', async () => {
      // Scenario: Generate team productivity report
      
      // 1. Get recent work items
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(200, {
        value: [
          { id: 70001, fields: { 'System.State': 'Closed', 'System.AssignedTo': 'dev1@company.com', 'System.WorkItemType': 'Task' } },
          { id: 70002, fields: { 'System.State': 'Active', 'System.AssignedTo': 'dev1@company.com', 'System.WorkItemType': 'Bug' } },
          { id: 70003, fields: { 'System.State': 'Closed', 'System.AssignedTo': 'dev2@company.com', 'System.WorkItemType': 'Feature' } }
        ],
        count: 3
      });

      // 2. Get recent PRs
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(200, {
        value: [
          { pullRequestId: 401, status: 'completed', createdBy: { uniqueName: 'dev1@company.com' } },
          { pullRequestId: 402, status: 'active', createdBy: { uniqueName: 'dev2@company.com' } },
          { pullRequestId: 403, status: 'completed', createdBy: { uniqueName: 'dev1@company.com' } }
        ],
        count: 3
      });

      // 3. Get recent builds
      mockAxios.onGet(/\/_apis\/build\/builds/).reply(200, {
        value: [
          { id: 4001, result: BuildResult.Succeeded, requestedBy: { uniqueName: 'dev1@company.com' } },
          { id: 4002, result: BuildResult.Failed, requestedBy: { uniqueName: 'dev2@company.com' } },
          { id: 4003, result: BuildResult.Succeeded, requestedBy: { uniqueName: 'dev1@company.com' } }
        ],
        count: 3
      });

      const workItems = await client.getAllWorkItems();
      const pullRequests = await client.getAllPullRequests(repositoryId);
      const builds = await client.getAllBuilds({ top: 50 });

      expect(isAdoResponse(workItems)).toBe(true);
      expect(isAdoResponse(pullRequests)).toBe(true);
      expect(isAdoResponse(builds)).toBe(true);

      // Analyze productivity metrics
      if ('value' in workItems && 'value' in pullRequests && 'value' in builds) {
        // Work items by developer
        const workItemsByDev = workItems.value!.reduce((acc, wi) => {
          const assignee = wi.fields?.['System.AssignedTo'] as string || 'unassigned';
          acc[assignee] = (acc[assignee] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        // PRs by developer
        const prsByDev = pullRequests.value!.reduce((acc, pr) => {
          const creator = pr.createdBy?.uniqueName || 'unknown';
          acc[creator] = (acc[creator] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        // Build success rate by developer
        const buildsByDev = builds.value!.reduce((acc, build) => {
          const requester = build.requestedBy?.uniqueName || 'unknown';
          if (!acc[requester]) acc[requester] = { total: 0, succeeded: 0 };
          acc[requester].total++;
          if (build.result === BuildResult.Succeeded) acc[requester].succeeded++;
          return acc;
        }, {} as Record<string, { total: number; succeeded: number }>);

        expect(workItemsByDev['dev1@company.com']).toBe(2);
        expect(workItemsByDev['dev2@company.com']).toBe(1);
        expect(prsByDev['dev1@company.com']).toBe(2);
        expect(prsByDev['dev2@company.com']).toBe(1);
        expect(buildsByDev['dev1@company.com'].succeeded).toBe(2);
        expect(buildsByDev['dev2@company.com'].succeeded).toBe(0);
      }
    });
  });
});