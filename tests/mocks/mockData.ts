import {
  WorkItem,
  WorkItemUpdate,
  GitPullRequest,
  CommentThread,
  Comment,
  GitCommitRef,
  Build,
  BuildDefinitionReference,
  BuildLogReference,
  AssociatedWorkItem,
  AdoResponse,
  IdentityRef,
  GitRepository,
  TeamProjectReference,
  PullRequestStatus,
  BuildStatus,
  BuildResult,
  CommentType,
  CommentThreadStatus,
  ProjectState,
  ProjectVisibility,
  VersionControlChangeType,
  GitObjectType,
  DefinitionType,
  DefinitionQueueStatus,
  BuildReason
} from '../../src/types';

// Mock Identity
export const mockIdentity: IdentityRef = {
  id: 'user-123',
  displayName: 'John Doe',
  uniqueName: 'john.doe@company.com',
  imageUrl: 'https://example.com/avatar.jpg',
  url: 'https://dev.azure.com/_apis/Identities/user-123'
};

// Mock Team Project
export const mockProject: TeamProjectReference = {
  id: 'project-123',
  name: 'Test Project',
  description: 'Test project description',
  url: 'https://dev.azure.com/org/_apis/projects/project-123',
  state: ProjectState.WellFormed,
  visibility: ProjectVisibility.Private
};

// Mock Repository
export const mockRepository: GitRepository = {
  id: 'repo-123',
  name: 'test-repo',
  url: 'https://dev.azure.com/org/project/_apis/git/repositories/repo-123',
  project: mockProject,
  defaultBranch: 'refs/heads/main',
  size: 1024000,
  remoteUrl: 'https://dev.azure.com/org/project/_git/test-repo',
  webUrl: 'https://dev.azure.com/org/project/_git/test-repo'
};

// Mock Work Items
export const mockWorkItem: WorkItem = {
  id: 12345,
  rev: 1,
  fields: {
    'System.Id': 12345,
    'System.Title': 'Test Work Item',
    'System.Description': 'This is a test work item',
    'System.WorkItemType': 'Task',
    'System.State': 'New',
    'System.AssignedTo': 'john.doe@company.com',
    'System.CreatedBy': 'john.doe@company.com',
    'System.CreatedDate': '2024-01-01T10:00:00Z',
    'System.Tags': 'test; automation'
  },
  relations: [
    {
      rel: 'System.LinkTypes.Hierarchy-Reverse',
      url: 'https://dev.azure.com/org/_apis/wit/workItems/12344',
      attributes: {
        comment: 'Parent work item'
      }
    }
  ],
  url: 'https://dev.azure.com/org/_apis/wit/workItems/12345'
};

export const mockParentWorkItem: WorkItem = {
  id: 12344,
  rev: 2,
  fields: {
    'System.Id': 12344,
    'System.Title': 'Parent Work Item',
    'System.Description': 'This is a parent work item',
    'System.WorkItemType': 'Epic',
    'System.State': 'Active',
    'System.AssignedTo': 'jane.doe@company.com'
  },
  url: 'https://dev.azure.com/org/_apis/wit/workItems/12344'
};

export const mockChildWorkItem: WorkItem = {
  id: 12346,
  rev: 1,
  fields: {
    'System.Id': 12346,
    'System.Title': 'Child Work Item',
    'System.Description': 'This is a child work item',
    'System.WorkItemType': 'Task',
    'System.State': 'New',
    'System.AssignedTo': 'john.doe@company.com'
  },
  relations: [
    {
      rel: 'System.LinkTypes.Hierarchy-Forward',
      url: 'https://dev.azure.com/org/_apis/wit/workItems/12345',
      attributes: {
        comment: 'Parent work item'
      }
    }
  ],
  url: 'https://dev.azure.com/org/_apis/wit/workItems/12346'
};

export const mockWorkItemUpdate: WorkItemUpdate = {
  id: 1,
  workItemId: 12345,
  rev: 2,
  revisedBy: mockIdentity,
  revisedDate: new Date('2024-01-02T10:00:00Z'),
  fields: {
    'System.State': {
      oldValue: 'New',
      newValue: 'Active'
    }
  }
};

export const mockWorkItemsResponse: AdoResponse<WorkItem> = {
  value: [mockWorkItem, mockParentWorkItem, mockChildWorkItem],
  count: 3
};

// Mock Git Commits
export const mockGitCommit: GitCommitRef = {
  commitId: 'abc123def456',
  url: 'https://dev.azure.com/org/project/_apis/git/repositories/repo-123/commits/abc123def456',
  author: {
    name: 'John Doe',
    email: 'john.doe@company.com',
    date: new Date('2024-01-01T10:00:00Z')
  },
  committer: {
    name: 'John Doe',
    email: 'john.doe@company.com',
    date: new Date('2024-01-01T10:00:00Z')
  },
  comment: 'Add new feature implementation',
  changeCounts: {
    add: 5,
    edit: 2,
    delete: 1
  },
  changes: [
    {
      changeType: VersionControlChangeType.Add,
      item: {
        path: '/src/newFeature.ts',
        gitObjectType: GitObjectType.Blob
      }
    },
    {
      changeType: VersionControlChangeType.Edit,
      item: {
        path: '/src/existingFile.ts',
        gitObjectType: GitObjectType.Blob
      }
    }
  ]
};

// Mock Pull Request
export const mockPullRequest: GitPullRequest = {
  pullRequestId: 123,
  title: 'Add new feature',
  description: 'This PR adds a new feature to the application',
  status: PullRequestStatus.Active,
  createdBy: mockIdentity,
  creationDate: new Date('2024-01-01T10:00:00Z'),
  sourceRefName: 'refs/heads/feature/new-feature',
  targetRefName: 'refs/heads/main',
  isDraft: false,
  repository: mockRepository,
  reviewers: [
    {
      ...mockIdentity,
      vote: 0,
      isRequired: true
    }
  ],
  commits: [mockGitCommit],
  url: 'https://dev.azure.com/org/project/_apis/git/repositories/repo-123/pullrequests/123'
};

export const mockPullRequestsResponse: AdoResponse<GitPullRequest> = {
  value: [mockPullRequest],
  count: 1
};

// Mock Comments
export const mockComment: Comment = {
  id: 1,
  author: mockIdentity,
  content: 'This looks good to me!',
  publishedDate: new Date('2024-01-01T11:00:00Z'),
  commentType: CommentType.Text
};

export const mockCommentThread: CommentThread = {
  id: 1,
  publishedDate: new Date('2024-01-01T11:00:00Z'),
  comments: [mockComment],
  status: CommentThreadStatus.Active,
  threadContext: {
    filePath: '/src/newFeature.ts',
    rightFileStart: { line: 10, offset: 0 },
    rightFileEnd: { line: 15, offset: 0 }
  }
};

export const mockCommentThreadsResponse: AdoResponse<CommentThread> = {
  value: [mockCommentThread],
  count: 1
};

// Mock Associated Work Items
export const mockAssociatedWorkItem: AssociatedWorkItem = {
  id: '12345',
  title: 'Test Work Item',
  workItemType: 'Task',
  state: 'New',
  assignedTo: 'john.doe@company.com',
  url: 'https://dev.azure.com/org/_apis/wit/workItems/12345'
};

export const mockAssociatedWorkItemsResponse: AdoResponse<AssociatedWorkItem> = {
  value: [mockAssociatedWorkItem],
  count: 1
};

// Mock Build Definition
export const mockBuildDefinition: BuildDefinitionReference = {
  id: 456,
  name: 'CI Build',
  url: 'https://dev.azure.com/org/project/_apis/build/definitions/456',
  path: '\\',
  type: DefinitionType.Build,
  queueStatus: DefinitionQueueStatus.Enabled,
  project: mockProject
};

// Mock Build
export const mockBuild: Build = {
  id: 789,
  buildNumber: '20240101.1',
  status: BuildStatus.Completed,
  result: BuildResult.Succeeded,
  queueTime: new Date('2024-01-01T09:00:00Z'),
  startTime: new Date('2024-01-01T09:05:00Z'),
  finishTime: new Date('2024-01-01T09:15:00Z'),
  definition: mockBuildDefinition,
  project: mockProject,
  sourceBranch: 'refs/heads/main',
  sourceVersion: 'abc123def456',
  reason: BuildReason.Manual,
  requestedFor: mockIdentity,
  requestedBy: mockIdentity,
  url: 'https://dev.azure.com/org/project/_apis/build/builds/789'
};

export const mockBuildsResponse: AdoResponse<Build> = {
  value: [mockBuild],
  count: 1
};

export const mockBuildDefinitionsResponse: AdoResponse<BuildDefinitionReference> = {
  value: [mockBuildDefinition],
  count: 1
};

// Mock Build Logs
export const mockBuildLogReference: BuildLogReference = {
  id: 1,
  type: 'Container',
  url: 'https://dev.azure.com/org/project/_apis/build/builds/789/logs/1'
};

export const mockBuildLogsResponse: AdoResponse<BuildLogReference> = {
  value: [mockBuildLogReference],
  count: 1
};

export const mockBuildLogContent = `
2024-01-01T09:05:00.123Z Starting build...
2024-01-01T09:05:01.456Z Initializing agent...
2024-01-01T09:05:02.789Z Downloading source code...
2024-01-01T09:05:10.012Z Running tests...
2024-01-01T09:05:12.345Z All tests passed!
2024-01-01T09:05:13.678Z Build completed successfully.
`;

// Mock Commits Response
export const mockCommitsResponse: AdoResponse<GitCommitRef> = {
  value: [mockGitCommit],
  count: 1
};

// Error responses
export const mockAdoError = {
  message: 'Work item not found',
  errorCode: 404,
  typeKey: 'WorkItemNotFoundException'
};

export const mockNetworkError = {
  message: 'Network error occurred',
  errorCode: 500
};