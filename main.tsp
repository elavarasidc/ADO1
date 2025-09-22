import "@typespec/http";
import "@typespec/rest";

using TypeSpec.Http;
using TypeSpec.Rest;

@service({
  title: "Azure DevOps API Client",
})
@server("https://dev.azure.com/{organization}", "Azure DevOps Server", {
  organization: string,
})
namespace AdoClient;

// Common models
model AdoError {
  message: string;
  typeKey?: string;
  errorCode?: int32;
}

model AdoResponse<T> {
  value?: T[];
  count?: int32;
}

// Work Item models
model WorkItem {
  id?: int32;
  rev?: int32;
  fields?: Record<unknown>;
  relations?: WorkItemRelation[];
  url?: string;
  _links?: Record<unknown>;
}

model WorkItemRelation {
  rel?: string;
  url?: string;
  attributes?: Record<unknown>;
}

model WorkItemType {
  name: string;
  description?: string;
  xmlForm?: string;
  fieldInstances?: WorkItemTypeFieldInstance[];
  transitions?: Record<unknown>;
  states?: WorkItemStateColor[];
}

model WorkItemTypeFieldInstance {
  field?: WorkItemFieldReference;
  alwaysRequired?: boolean;
  dependentFields?: WorkItemTypeFieldInstance[];
  helpText?: string;
}

model WorkItemFieldReference {
  name?: string;
  referenceName?: string;
  url?: string;
}

model WorkItemStateColor {
  name?: string;
  color?: string;
  category?: string;
}

model WorkItemUpdate {
  id?: int32;
  workItemId?: int32;
  rev?: int32;
  revisedBy?: IdentityRef;
  revisedDate?: utcDateTime;
  fields?: Record<unknown>;
  relations?: WorkItemRelationUpdates;
}

model WorkItemRelationUpdates {
  added?: WorkItemRelation[];
  removed?: WorkItemRelation[];
  updated?: WorkItemRelation[];
}

model IdentityRef {
  displayName?: string;
  url?: string;
  id?: string;
  uniqueName?: string;
  imageUrl?: string;
  descriptor?: string;
}

// Pull Request models
model GitPullRequest {
  pullRequestId?: int32;
  codeReviewId?: int32;
  status?: PullRequestStatus;
  createdBy?: IdentityRef;
  creationDate?: utcDateTime;
  title?: string;
  description?: string;
  sourceRefName?: string;
  targetRefName?: string;
  mergeStatus?: PullRequestAsyncStatus;
  isDraft?: boolean;
  mergeId?: string;
  lastMergeSourceCommit?: GitCommitRef;
  lastMergeTargetCommit?: GitCommitRef;
  lastMergeCommit?: GitCommitRef;
  reviewers?: IdentityRefWithVote[];
  commits?: GitCommitRef[];
  url?: string;
  _links?: Record<unknown>;
  repository?: GitRepository;
}

enum PullRequestStatus {
  NotSet: "notSet",
  Active: "active",
  Abandoned: "abandoned",
  Completed: "completed",
  All: "all",
}

enum PullRequestAsyncStatus {
  NotSet: "notSet",
  Queued: "queued",
  Conflicts: "conflicts",
  Succeeded: "succeeded",
  RejectedByPolicy: "rejectedByPolicy",
  Failure: "failure",
}

model GitCommitRef {
  commitId?: string;
  url?: string;
  author?: GitUserDate;
  committer?: GitUserDate;
  comment?: string;
  changeCounts?: ChangeCountDictionary;
  changes?: GitChange[];
  parents?: string[];
  remoteUrl?: string;
}

model GitUserDate {
  name?: string;
  email?: string;
  date?: utcDateTime;
  imageUrl?: string;
}

model ChangeCountDictionary {
  add?: int32;
  edit?: int32;
  delete?: int32;
}

model GitChange {
  changeType?: VersionControlChangeType;
  item?: GitItem;
  newContent?: ItemContent;
  sourceServerItem?: string;
  url?: string;
}

enum VersionControlChangeType {
  None: "none",
  Add: "add",
  Edit: "edit",
  Encoding: "encoding",
  Rename: "rename",
  Delete: "delete",
  Undelete: "undelete",
  Branch: "branch",
  Merge: "merge",
  Lock: "lock",
  Rollback: "rollback",
  SourceRename: "sourceRename",
  TargetRename: "targetRename",
  Property: "property",
  All: "all",
}

model GitItem {
  gitObjectType?: GitObjectType;
  path?: string;
  url?: string;
  _links?: Record<unknown>;
  content?: string;
  contentMetadata?: FileContentMetadata;
  isFolder?: boolean;
  isSymLink?: boolean;
  objectId?: string;
}

enum GitObjectType {
  Bad: "bad",
  Commit: "commit",
  Tree: "tree",
  Blob: "blob",
  Tag: "tag",
  Ext2: "ext2",
  OfsDelta: "ofsDelta",
  RefDelta: "refDelta",
}

model ItemContent {
  content?: string;
  contentType?: ItemContentType;
}

enum ItemContentType {
  RawText: "rawText",
  Base64Encoded: "base64Encoded",
}

model FileContentMetadata {
  encoding?: int32;
  contentType?: string;
  fileName?: string;
  extension?: string;
  vsLink?: string;
}

model IdentityRefWithVote {
  vote?: int32;
  hasDeclined?: boolean;
  isFlagged?: boolean;
  isRequired?: boolean;
  displayName?: string;
  url?: string;
  id?: string;
  uniqueName?: string;
  imageUrl?: string;
  descriptor?: string;
}

model GitRepository {
  id?: string;
  name?: string;
  url?: string;
  project?: TeamProjectReference;
  defaultBranch?: string;
  size?: int64;
  remoteUrl?: string;
  sshUrl?: string;
  webUrl?: string;
  _links?: Record<unknown>;
}

model TeamProjectReference {
  id?: string;
  name?: string;
  description?: string;
  url?: string;
  state?: ProjectState;
  revision?: int64;
  visibility?: ProjectVisibility;
  lastUpdateTime?: utcDateTime;
}

enum ProjectState {
  Deleting: "deleting",
  New: "new",
  WellFormed: "wellFormed",
  CreatePending: "createPending",
  All: "all",
  Unchanged: "unchanged",
  DeletePending: "deletePending",
}

enum ProjectVisibility {
  Private: "private",
  Public: "public",
}

// Comment models
model Comment {
  id?: int32;
  parentCommentId?: int32;
  author?: IdentityRef;
  content?: string;
  publishedDate?: utcDateTime;
  lastUpdatedDate?: utcDateTime;
  lastContentUpdatedDate?: utcDateTime;
  commentType?: CommentType;
  usersLiked?: IdentityRef[];
  _links?: Record<unknown>;
  threadContext?: CommentThreadContext;
}

enum CommentType {
  Unknown: "unknown",
  Text: "text",
  CodeChange: "codeChange",
  System: "system",
}

model CommentThreadContext {
  filePath?: string;
  leftFileStart?: CommentPosition;
  leftFileEnd?: CommentPosition;
  rightFileStart?: CommentPosition;
  rightFileEnd?: CommentPosition;
}

model CommentPosition {
  line?: int32;
  offset?: int32;
}

model CommentThread {
  id?: int32;
  publishedDate?: utcDateTime;
  lastUpdatedDate?: utcDateTime;
  comments?: Comment[];
  status?: CommentThreadStatus;
  threadContext?: CommentThreadContext;
  properties?: Record<unknown>;
  identities?: Record<IdentityRef>;
  isDeleted?: boolean;
  _links?: Record<unknown>;
  pullRequestThreadContext?: PullRequestCommentThreadContext;
}

enum CommentThreadStatus {
  Unknown: "unknown",
  Active: "active",
  Fixed: "fixed",
  WontFix: "wontFix",
  Closed: "closed",
  ByDesign: "byDesign",
  Pending: "pending",
}

model PullRequestCommentThreadContext {
  changeTrackingId?: int32;
  iterationContext?: CommentIterationContext;
  trackingCriteria?: CommentTrackingCriteria;
}

model CommentIterationContext {
  firstComparingIteration?: int32;
  secondComparingIteration?: int32;
}

model CommentTrackingCriteria {
  firstComparingIteration?: int32;
  secondComparingIteration?: int32;
  origLeftFilePath?: string;
  origRightFilePath?: string;
}

// Build models
model Build {
  id?: int32;
  buildNumber?: string;
  status?: BuildStatus;
  result?: BuildResult;
  queueTime?: utcDateTime;
  startTime?: utcDateTime;
  finishTime?: utcDateTime;
  url?: string;
  definition?: BuildDefinitionReference;
  project?: TeamProjectReference;
  uri?: string;
  sourceBranch?: string;
  sourceVersion?: string;
  queue?: AgentPoolQueue;
  priority?: QueuePriority;
  reason?: BuildReason;
  requestedFor?: IdentityRef;
  requestedBy?: IdentityRef;
  lastChangedDate?: utcDateTime;
  lastChangedBy?: IdentityRef;
  orchestrationPlan?: TaskOrchestrationPlanReference;
  logs?: BuildLogReference;
  repository?: BuildRepository;
  keepForever?: boolean;
  retainedByRelease?: boolean;
  triggeredByBuild?: Build;
  _links?: Record<unknown>;
}

enum BuildStatus {
  None: "none",
  InProgress: "inProgress",
  Completed: "completed",
  Cancelling: "cancelling",
  Postponed: "postponed",
  NotStarted: "notStarted",
  All: "all",
}

enum BuildResult {
  None: "none",
  Succeeded: "succeeded",
  PartiallySucceeded: "partiallySucceeded",
  Failed: "failed",
  Canceled: "canceled",
}

enum QueuePriority {
  Low: "low",
  BelowNormal: "belowNormal",
  Normal: "normal",
  AboveNormal: "aboveNormal",
  High: "high",
}

enum BuildReason {
  None: "none",
  Manual: "manual",
  IndividualCI: "individualCI",
  BatchedCI: "batchedCI",
  Schedule: "schedule",
  ScheduleForced: "scheduleForced",
  UserCreated: "userCreated",
  ValidateShelveset: "validateShelveset",
  CheckInShelveset: "checkInShelveset",
  PullRequest: "pullRequest",
  BuildCompletion: "buildCompletion",
  ResourceTrigger: "resourceTrigger",
  Triggered: "triggered",
  All: "all",
}

model BuildDefinitionReference {
  id?: int32;
  name?: string;
  url?: string;
  uri?: string;
  path?: string;
  type?: DefinitionType;
  queueStatus?: DefinitionQueueStatus;
  revision?: int32;
  project?: TeamProjectReference;
}

enum DefinitionType {
  Xaml: "xaml",
  Build: "build",
}

enum DefinitionQueueStatus {
  Enabled: "enabled",
  Paused: "paused",
  Disabled: "disabled",
}

model AgentPoolQueue {
  id?: int32;
  name?: string;
  pool?: TaskAgentPoolReference;
}

model TaskAgentPoolReference {
  id?: int32;
  name?: string;
  scope?: string;
  poolType?: TaskAgentPoolType;
  size?: int32;
  isHosted?: boolean;
  isLegacy?: boolean;
}

enum TaskAgentPoolType {
  Automation: "automation",
  Deployment: "deployment",
}

model TaskOrchestrationPlanReference {
  planId?: string;
  orchestrationType?: int32;
}

model BuildLogReference {
  id?: int32;
  type?: string;
  url?: string;
}

model BuildRepository {
  id?: string;
  type?: string;
  name?: string;
  url?: string;
  clean?: string;
  checkoutSubmodules?: boolean;
  fetchDepth?: int32;
  properties?: Record<unknown>;
  rootFolder?: string;
}

// Request/Response models for creating items
model CreateWorkItemRequest {
  operation: string;
  path: string;
  value: unknown;
}

model CreatePullRequestRequest {
  sourceRefName: string;
  targetRefName: string;
  title: string;
  description?: string;
  reviewers?: IdentityRef[];
  isDraft?: boolean;
}

// Work Item Operations
@route("/wit/workitems")
interface WorkItemOperations {
  @get
  @route("")
  getAllWorkItems(
    @query ids?: string,
    @query fields?: string,
    @query asOf?: utcDateTime,
    @query expand?: string,
    @query errorPolicy?: string
  ): AdoResponse<WorkItem> | AdoError;

  @get
  @route("/{id}")
  getWorkItem(
    @path id: int32,
    @query fields?: string,
    @query asOf?: utcDateTime,
    @query expand?: string
  ): WorkItem | AdoError;

  @get
  @route("/{id}/updates")
  getWorkItemUpdates(
    @path id: int32,
    @query top?: int32,
    @query skip?: int32
  ): AdoResponse<WorkItemUpdate> | AdoError;

  @get
  @route("/{id}/revisions")
  getWorkItemRevisions(
    @path id: int32,
    @query top?: int32,
    @query skip?: int32,
    @query expand?: string
  ): AdoResponse<WorkItem> | AdoError;

  @post
  @route("/{type}")
  createWorkItem(
    @path type: string,
    @header("Content-Type") contentType: "application/json-patch+json",
    @body operations: CreateWorkItemRequest
  ): WorkItem | AdoError;

  @patch
  @route("/{id}")
  updateWorkItem(
    @path id: int32,
    @header("Content-Type") contentType: "application/json-patch+json",
    @body operations: CreateWorkItemRequest
  ): WorkItem | AdoError;

  @delete
  @route("/{id}")
  deleteWorkItem(
    @path id: int32,
    @query destroy?: boolean
  ): WorkItem | AdoError;
}

// Pull Request Operations
@route("/git/repositories/{repositoryId}/pullrequests")
interface PullRequestOperations {
  @get
  @route("")
  getAllPullRequests(
    @path repositoryId: string,
    @query searchCriteria?: string,
    @query maxCommentLength?: int32,
    @query skip?: int32,
    @query top?: int32
  ): AdoResponse<GitPullRequest> | AdoError;

  @get
  @route("/{pullRequestId}")
  getPullRequest(
    @path repositoryId: string,
    @path pullRequestId: int32,
    @query maxCommentLength?: int32,
    @query skip?: int32,
    @query top?: int32,
    @query includeCommits?: boolean,
    @query includeWorkItemRefs?: boolean
  ): GitPullRequest | AdoError;

  @post
  @route("")
  createPullRequest(
    @path repositoryId: string,
    @body pullRequest: CreatePullRequestRequest
  ): GitPullRequest | AdoError;

  @patch
  @route("/{pullRequestId}")
  updatePullRequest(
    @path repositoryId: string,
    @path pullRequestId: int32,
    @body pullRequest: GitPullRequest
  ): GitPullRequest | AdoError;

  @get
  @route("/{pullRequestId}/threads")
  getPullRequestThreads(
    @path repositoryId: string,
    @path pullRequestId: int32,
    @query iteration?: int32,
    @query baseIteration?: int32
  ): AdoResponse<CommentThread> | AdoError;

  @post
  @route("/{pullRequestId}/threads")
  createPullRequestThread(
    @path repositoryId: string,
    @path pullRequestId: int32,
    @body thread: CommentThread
  ): CommentThread | AdoError;

  @get
  @route("/{pullRequestId}/threads/{threadId}/comments")
  getPullRequestComments(
    @path repositoryId: string,
    @path pullRequestId: int32,
    @path threadId: int32
  ): AdoResponse<Comment> | AdoError;

  @post
  @route("/{pullRequestId}/threads/{threadId}/comments")
  createPullRequestComment(
    @path repositoryId: string,
    @path pullRequestId: int32,
    @path threadId: int32,
    @body comment: Comment
  ): Comment | AdoError;

  @patch
  @route("/{pullRequestId}/threads/{threadId}/comments/{commentId}")
  updatePullRequestComment(
    @path repositoryId: string,
    @path pullRequestId: int32,
    @path threadId: int32,
    @path commentId: int32,
    @body comment: Comment
  ): Comment | AdoError;

  @get
  @route("/{pullRequestId}/commits")
  getPullRequestCommits(
    @path repositoryId: string,
    @path pullRequestId: int32,
    @query top?: int32,
    @query skip?: int32
  ): AdoResponse<GitCommitRef> | AdoError;

  @get
  @route("/{pullRequestId}/workitems")
  getPullRequestWorkItems(
    @path repositoryId: string,
    @path pullRequestId: int32
  ): AdoResponse<AssociatedWorkItem> | AdoError;
}

model AssociatedWorkItem {
  id?: string;
  title?: string;
  workItemType?: string;
  state?: string;
  assignedTo?: string;
  url?: string;
}

// Build Operations
@route("/build/builds")
interface BuildOperations {
  @get
  @route("")
  getAllBuilds(
    @query definitions?: string,
    @query queues?: string,
    @query buildNumber?: string,
    @query minTime?: utcDateTime,
    @query maxTime?: utcDateTime,
    @query requestedFor?: string,
    @query reasonFilter?: BuildReason,
    @query statusFilter?: BuildStatus,
    @query resultFilter?: BuildResult,
    @query tagFilters?: string,
    @query properties?: string,
    @query top?: int32,
    @query continuationToken?: string,
    @query maxBuildsPerDefinition?: int32,
    @query deletedFilter?: string,
    @query queryOrder?: string,
    @query branchName?: string,
    @query buildIds?: string,
    @query repositoryId?: string,
    @query repositoryType?: string
  ): AdoResponse<Build> | AdoError;

  @get
  @route("/{buildId}")
  getBuild(
    @path buildId: int32,
    @query propertyFilters?: string
  ): Build | AdoError;

  @get
  @route("/{buildId}/logs")
  getBuildLogs(
    @path buildId: int32
  ): AdoResponse<BuildLogReference> | AdoError;

  @get
  @route("/{buildId}/logs/{logId}")
  getBuildLog(
    @path buildId: int32,
    @path logId: int32,
    @query startLine?: int64,
    @query endLine?: int64
  ): string | AdoError;

  @patch
  @route("/{buildId}")
  updateBuild(
    @path buildId: int32,
    @body build: Build
  ): Build | AdoError;

  @delete
  @route("/{buildId}")
  deleteBuild(
    @path buildId: int32
  ): void | AdoError;

  @post
  @route("")
  queueBuild(
    @query ignoreWarnings?: boolean,
    @query checkInTicket?: string,
    @query sourceBuildId?: int32,
    @body build: Build
  ): Build | AdoError;

  @post
  @route("/{buildId}/retain")
  retainBuild(
    @path buildId: int32
  ): void | AdoError;

  @delete
  @route("/{buildId}/retain")
  stopRetainingBuild(
    @path buildId: int32
  ): void | AdoError;
}

@route("/build/definitions")
interface BuildDefinitionOperations {
  @get
  @route("")
  getBuildDefinitions(
    @query name?: string,
    @query repositoryId?: string,
    @query repositoryType?: string,
    @query queryOrder?: string,
    @query top?: int32,
    @query continuationToken?: string,
    @query minMetricsTime?: utcDateTime,
    @query definitionIds?: string,
    @query path?: string,
    @query builtAfter?: utcDateTime,
    @query notBuiltAfter?: utcDateTime,
    @query includeAllProperties?: boolean,
    @query includeLatestBuilds?: boolean,
    @query taskIdFilter?: string,
    @query processType?: int32,
    @query yamlFilename?: string
  ): AdoResponse<BuildDefinitionReference> | AdoError;

  @get
  @route("/{definitionId}")
  getBuildDefinition(
    @path definitionId: int32,
    @query revision?: int32,
    @query minMetricsTime?: utcDateTime,
    @query propertyFilters?: string,
    @query includeLatestBuilds?: boolean
  ): BuildDefinitionReference | AdoError;
}