import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AdoClient } from '../src/client';
import { isAdoError, isAdoResponse } from './setup';
import {
  mockPullRequest,
  mockPullRequestsResponse,
  mockCommentThread,
  mockCommentThreadsResponse,
  mockComment,
  mockCommitsResponse,
  mockGitCommit,
  mockAssociatedWorkItemsResponse,
  mockAssociatedWorkItem,
  mockAdoError
} from './mocks/mockData';
import { CreatePullRequestRequest, CommentType } from '../src/types';

describe('AdoClient - Pull Request Operations', () => {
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

  describe('getAllPullRequests', () => {
    it('should successfully get all pull requests', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(200, mockPullRequestsResponse);

      const result = await client.getAllPullRequests(repositoryId);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.count).toBe(1);
        expect(result.value![0].pullRequestId).toBe(123);
        expect(result.value![0].title).toBe('Add new feature');
        expect(result.value![0].status).toBe('active');
      }
    });

    it('should handle query parameters correctly', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply((config) => {
        expect(config.params).toEqual({
          searchCriteria: 'status:active',
          maxCommentLength: 1000,
          skip: 0,
          top: 10,
          'api-version': '7.1-preview.3'
        });
        return [200, mockPullRequestsResponse];
      });

      await client.getAllPullRequests(repositoryId, {
        searchCriteria: 'status:active',
        maxCommentLength: 1000,
        skip: 0,
        top: 10
      });
    });

    it('should handle errors when getting all pull requests', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(404, {
        message: 'Repository not found',
        errorCode: 404
      });

      const result = await client.getAllPullRequests(repositoryId);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('Repository not found');
        expect(result.errorCode).toBe(404);
      }
    });
  });

  describe('getPullRequest', () => {
    it('should successfully get a specific pull request', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123/).reply(200, mockPullRequest);

      const result = await client.getPullRequest(repositoryId, 123);

      expect(isAdoError(result)).toBe(false);
      if ('pullRequestId' in result) {
        expect(result.pullRequestId).toBe(123);
        expect(result.title).toBe('Add new feature');
        expect(result.sourceRefName).toBe('refs/heads/feature/new-feature');
        expect(result.targetRefName).toBe('refs/heads/main');
        expect(result.isDraft).toBe(false);
      }
    });

    it('should get pull request with commits and work items', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123/).reply((config) => {
        expect(config.params.includeCommits).toBe(true);
        expect(config.params.includeWorkItemRefs).toBe(true);
        return [200, mockPullRequest];
      });

      const result = await client.getPullRequest(repositoryId, 123, {
        includeCommits: true,
        includeWorkItemRefs: true
      });

      expect(isAdoError(result)).toBe(false);
      if ('commits' in result) {
        expect(result.commits).toBeDefined();
        expect(result.commits).toHaveLength(1);
        expect(result.commits![0].commitId).toBe('abc123def456');
      }
    });

    it('should handle pull request not found error', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/999/).reply(404, {
        message: 'Pull request 999 not found',
        errorCode: 404
      });

      const result = await client.getPullRequest(repositoryId, 999);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('Pull request 999 not found');
        expect(result.errorCode).toBe(404);
      }
    });
  });

  describe('createPullRequest', () => {
    it('should successfully create a new pull request', async () => {
      const createRequest: CreatePullRequestRequest = {
        sourceRefName: 'refs/heads/feature/awesome-feature',
        targetRefName: 'refs/heads/main',
        title: 'Add awesome feature',
        description: 'This PR adds an awesome new feature',
        isDraft: false
      };

      const createdPR = {
        ...mockPullRequest,
        pullRequestId: 124,
        title: 'Add awesome feature',
        description: 'This PR adds an awesome new feature',
        sourceRefName: 'refs/heads/feature/awesome-feature'
      };

      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(200, createdPR);

      const result = await client.createPullRequest(repositoryId, createRequest);

      expect(isAdoError(result)).toBe(false);
      if ('pullRequestId' in result) {
        expect(result.pullRequestId).toBe(124);
        expect(result.title).toBe('Add awesome feature');
        expect(result.description).toBe('This PR adds an awesome new feature');
        expect(result.sourceRefName).toBe('refs/heads/feature/awesome-feature');
        expect(result.targetRefName).toBe('refs/heads/main');
      }
    });

    it('should create a draft pull request', async () => {
      const draftRequest: CreatePullRequestRequest = {
        sourceRefName: 'refs/heads/feature/work-in-progress',
        targetRefName: 'refs/heads/main',
        title: 'WIP: Work in progress feature',
        description: 'This is still work in progress',
        isDraft: true
      };

      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply((config) => {
        const body = JSON.parse(config.data);
        expect(body.isDraft).toBe(true);
        return [200, { ...mockPullRequest, isDraft: true }];
      });

      const result = await client.createPullRequest(repositoryId, draftRequest);

      expect(isAdoError(result)).toBe(false);
      if ('isDraft' in result) {
        expect(result.isDraft).toBe(true);
      }
    });

    it('should handle creation errors', async () => {
      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(400, {
        message: 'Source branch does not exist',
        errorCode: 400
      });

      const result = await client.createPullRequest(repositoryId, {
        sourceRefName: 'refs/heads/non-existent-branch',
        targetRefName: 'refs/heads/main',
        title: 'Invalid PR'
      });

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('Source branch does not exist');
      }
    });
  });

  describe('getPullRequestThreads', () => {
    it('should get pull request comment threads', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/threads/).reply(200, mockCommentThreadsResponse);

      const result = await client.getPullRequestThreads(repositoryId, 123);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.value![0].id).toBe(1);
        expect(result.value![0].comments).toHaveLength(1);
        expect(result.value![0].threadContext?.filePath).toBe('/src/newFeature.ts');
      }
    });

    it('should handle iteration parameters', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/threads/).reply((config) => {
        expect(config.params).toEqual({
          iteration: 2,
          baseIteration: 1,
          'api-version': '7.1-preview.3'
        });
        return [200, mockCommentThreadsResponse];
      });

      await client.getPullRequestThreads(repositoryId, 123, {
        iteration: 2,
        baseIteration: 1
      });
    });
  });

  describe('createPullRequestComment', () => {
    it('should successfully reply to a comment thread', async () => {
      const replyComment = {
        content: 'Thanks for the review! I\'ve addressed your feedback.',
        commentType: CommentType.Text
      };

      const createdComment = {
        ...mockComment,
        id: 2,
        content: replyComment.content,
        commentType: CommentType.Text
      };

      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/threads\/1\/comments/).reply(200, createdComment);

      const result = await client.createPullRequestComment(repositoryId, 123, 1, replyComment);

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(2);
        expect(result.content).toBe('Thanks for the review! I\'ve addressed your feedback.');
        expect(result.commentType).toBe(CommentType.Text);
      }
    });

    it('should handle comment creation errors', async () => {
      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/threads\/999\/comments/).reply(404, {
        message: 'Thread not found',
        errorCode: 404
      });

      const result = await client.createPullRequestComment(repositoryId, 123, 999, {
        content: 'Reply to non-existent thread',
        commentType: CommentType.Text
      });

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toContain('Thread not found');
      }
    });
  });

  describe('getPullRequestCommits', () => {
    it('should get all commits in a pull request', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/commits/).reply(200, mockCommitsResponse);

      const result = await client.getPullRequestCommits(repositoryId, 123);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.value![0].commitId).toBe('abc123def456');
        expect(result.value![0].comment).toBe('Add new feature implementation');
        expect(result.value![0].changeCounts).toBeDefined();
        expect(result.value![0].changeCounts!.add).toBe(5);
        expect(result.value![0].changeCounts!.edit).toBe(2);
        expect(result.value![0].changeCounts!.delete).toBe(1);
      }
    });

    it('should handle pagination for commits', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/commits/).reply((config) => {
        expect(config.params).toEqual({
          top: 50,
          skip: 10,
          'api-version': '7.1-preview.3'
        });
        return [200, mockCommitsResponse];
      });

      await client.getPullRequestCommits(repositoryId, 123, {
        top: 50,
        skip: 10
      });
    });

    it('should get commit changes and diff information', async () => {
      const commitWithChanges = {
        ...mockGitCommit,
        changes: [
          {
            changeType: 'add',
            item: {
              path: '/src/newFeature.ts',
              gitObjectType: 'blob'
            }
          },
          {
            changeType: 'edit',
            item: {
              path: '/src/existingFile.ts',
              gitObjectType: 'blob'
            }
          },
          {
            changeType: 'delete',
            item: {
              path: '/src/oldFile.ts',
              gitObjectType: 'blob'
            }
          }
        ]
      };

      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/commits/).reply(200, {
        value: [commitWithChanges],
        count: 1
      });

      const result = await client.getPullRequestCommits(repositoryId, 123);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result && result.value![0].changes) {
        const changes = result.value![0].changes;
        expect(changes).toHaveLength(3);
        
        const addedFiles = changes.filter(c => c.changeType === 'add');
        const editedFiles = changes.filter(c => c.changeType === 'edit');
        const deletedFiles = changes.filter(c => c.changeType === 'delete');
        
        expect(addedFiles).toHaveLength(1);
        expect(editedFiles).toHaveLength(1);
        expect(deletedFiles).toHaveLength(1);
        
        expect(addedFiles[0].item?.path).toBe('/src/newFeature.ts');
        expect(editedFiles[0].item?.path).toBe('/src/existingFile.ts');
        expect(deletedFiles[0].item?.path).toBe('/src/oldFile.ts');
      }
    });
  });

  describe('getPullRequestWorkItems', () => {
    it('should get all related work items for a pull request', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/workitems/).reply(200, mockAssociatedWorkItemsResponse);

      const result = await client.getPullRequestWorkItems(repositoryId, 123);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.value![0].id).toBe('12345');
        expect(result.value![0].title).toBe('Test Work Item');
        expect(result.value![0].workItemType).toBe('Task');
        expect(result.value![0].state).toBe('New');
        expect(result.value![0].assignedTo).toBe('john.doe@company.com');
      }
    });

    it('should handle pull request with no related work items', async () => {
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/workitems/).reply(200, {
        value: [],
        count: 0
      });

      const result = await client.getPullRequestWorkItems(repositoryId, 123);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(0);
        expect(result.count).toBe(0);
      }
    });
  });

  describe('Integration scenarios', () => {
    it('should get complete pull request information with all related data', async () => {
      // Setup mocks for comprehensive PR data
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123$/).reply(200, mockPullRequest);
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/workitems/).reply(200, mockAssociatedWorkItemsResponse);
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/commits/).reply(200, mockCommitsResponse);
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/threads/).reply(200, mockCommentThreadsResponse);

      // Get PR details
      const pr = await client.getPullRequest(repositoryId, 123, {
        includeCommits: true,
        includeWorkItemRefs: true
      });

      expect(isAdoError(pr)).toBe(false);
      if ('pullRequestId' in pr) {
        // Get related work items
        const workItems = await client.getPullRequestWorkItems(repositoryId, pr.pullRequestId!);
        expect(isAdoResponse(workItems)).toBe(true);
        if ('value' in workItems) {
          expect(workItems.value).toHaveLength(1);
        }

        // Get commits and changes
        const commits = await client.getPullRequestCommits(repositoryId, pr.pullRequestId!);
        expect(isAdoResponse(commits)).toBe(true);
        if ('value' in commits) {
          expect(commits.value).toHaveLength(1);
          expect(commits.value![0].changeCounts).toBeDefined();
        }

        // Get comments and files changed
        const threads = await client.getPullRequestThreads(repositoryId, pr.pullRequestId!);
        expect(isAdoResponse(threads)).toBe(true);
        if ('value' in threads) {
          expect(threads.value).toHaveLength(1);
          expect(threads.value![0].threadContext?.filePath).toBe('/src/newFeature.ts');
        }
      }
    });

    it('should create PR and add comment flow', async () => {
      // Create PR
      const createRequest: CreatePullRequestRequest = {
        sourceRefName: 'refs/heads/feature/test-feature',
        targetRefName: 'refs/heads/main',
        title: 'Test Feature PR',
        description: 'Adding test feature'
      };

      const createdPR = { ...mockPullRequest, pullRequestId: 125 };
      mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests/).reply(200, createdPR);

      const pr = await client.createPullRequest(repositoryId, createRequest);
      expect(isAdoError(pr)).toBe(false);

      if ('pullRequestId' in pr) {
        // Create comment thread (would normally be done through createPullRequestThread, 
        // but we're testing the comment creation part)
        const comment = {
          content: 'Looks good! Just a few minor suggestions.',
          commentType: CommentType.Text
        };

        const createdComment = { ...mockComment, content: comment.content };
        mockAxios.onPost(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/125\/threads\/1\/comments/).reply(200, createdComment);

        const result = await client.createPullRequestComment(repositoryId, pr.pullRequestId!, 1, comment);
        expect(isAdoError(result)).toBe(false);
        if ('content' in result) {
          expect(result.content).toBe('Looks good! Just a few minor suggestions.');
        }
      }
    });

    it('should handle getting all data for a PR work item analysis', async () => {
      // Scenario: Given a work item ID, find all related PRs and analyze their changes
      const prId = 123;
      
      // Get PR
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123$/).reply(200, mockPullRequest);
      
      // Get commits to analyze changes
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/commits/).reply(200, mockCommitsResponse);
      
      // Get work items to see what features are being worked on
      mockAxios.onGet(/\/_apis\/git\/repositories\/repo-123\/pullrequests\/123\/workitems/).reply(200, mockAssociatedWorkItemsResponse);

      const pr = await client.getPullRequest(repositoryId, prId);
      const commits = await client.getPullRequestCommits(repositoryId, prId);
      const workItems = await client.getPullRequestWorkItems(repositoryId, prId);

      // Verify we can analyze the complete picture
      expect(isAdoError(pr)).toBe(false);
      expect(isAdoResponse(commits)).toBe(true);
      expect(isAdoResponse(workItems)).toBe(true);

      if ('value' in commits && 'value' in workItems) {
        // Should be able to correlate commits to work items
        expect(commits.value![0].changeCounts).toBeDefined();
        expect(workItems.value![0].id).toBeDefined();
      }
    });
  });
});