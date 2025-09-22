// Generated from TypeSpec - Common types
export interface AdoClientConfig {
  organization?: string;
  personalAccessToken?: string;
  project?: string;
  apiVersion?: string;
}

export interface AdoError {
  message: string;
  typeKey?: string;
  errorCode?: number;
}

export interface AdoResponse<T> {
  value?: T[];
  count?: number;
}

// Generated from TypeSpec - Work Item types
export interface WorkItem {
  id?: number;
  rev?: number;
  fields?: Record<string, unknown>;
  relations?: WorkItemRelation[];
  url?: string;
  _links?: Record<string, unknown>;
}

export interface WorkItemRelation {
  rel?: string;
  url?: string;
  attributes?: Record<string, unknown>;
}

export interface WorkItemUpdate {
  id?: number;
  workItemId?: number;
  rev?: number;
  revisedBy?: IdentityRef;
  revisedDate?: Date;
  fields?: Record<string, unknown>;
  relations?: WorkItemRelationUpdates;
}

export interface WorkItemRelationUpdates {
  added?: WorkItemRelation[];
  removed?: WorkItemRelation[];
  updated?: WorkItemRelation[];
}

export interface IdentityRef {
  displayName?: string;
  url?: string;
  id?: string;
  uniqueName?: string;
  imageUrl?: string;
  descriptor?: string;
}

// Pull Request types
export interface GitPullRequest {
  pullRequestId?: number;
  codeReviewId?: number;
  status?: PullRequestStatus;
  createdBy?: IdentityRef;
  creationDate?: Date;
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
  _links?: Record<string, unknown>;
  repository?: GitRepository;
}

export enum PullRequestStatus {
  NotSet = 'notSet',
  Active = 'active',
  Abandoned = 'abandoned',
  Completed = 'completed',
  All = 'all',
}

export enum PullRequestAsyncStatus {
  NotSet = 'notSet',
  Queued = 'queued',
  Conflicts = 'conflicts',
  Succeeded = 'succeeded',
  RejectedByPolicy = 'rejectedByPolicy',
  Failure = 'failure',
}

export interface GitCommitRef {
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

export interface GitUserDate {
  name?: string;
  email?: string;
  date?: Date;
  imageUrl?: string;
}

export interface ChangeCountDictionary {
  add?: number;
  edit?: number;
  delete?: number;
}

export interface GitChange {
  changeType?: VersionControlChangeType;
  item?: GitItem;
  newContent?: ItemContent;
  sourceServerItem?: string;
  url?: string;
}

export enum VersionControlChangeType {
  None = 'none',
  Add = 'add',
  Edit = 'edit',
  Encoding = 'encoding',
  Rename = 'rename',
  Delete = 'delete',
  Undelete = 'undelete',
  Branch = 'branch',
  Merge = 'merge',
  Lock = 'lock',
  Rollback = 'rollback',
  SourceRename = 'sourceRename',
  TargetRename = 'targetRename',
  Property = 'property',
  All = 'all',
}

export interface GitItem {
  gitObjectType?: GitObjectType;
  path?: string;
  url?: string;
  _links?: Record<string, unknown>;
  content?: string;
  contentMetadata?: FileContentMetadata;
  isFolder?: boolean;
  isSymLink?: boolean;
  objectId?: string;
}

export enum GitObjectType {
  Bad = 'bad',
  Commit = 'commit',
  Tree = 'tree',
  Blob = 'blob',
  Tag = 'tag',
  Ext2 = 'ext2',
  OfsDelta = 'ofsDelta',
  RefDelta = 'refDelta',
}

export interface ItemContent {
  content?: string;
  contentType?: ItemContentType;
}

export enum ItemContentType {
  RawText = 'rawText',
  Base64Encoded = 'base64Encoded',
}

export interface FileContentMetadata {
  encoding?: number;
  contentType?: string;
  fileName?: string;
  extension?: string;
  vsLink?: string;
}

export interface IdentityRefWithVote {
  vote?: number;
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

export interface GitRepository {
  id?: string;
  name?: string;
  url?: string;
  project?: TeamProjectReference;
  defaultBranch?: string;
  size?: number;
  remoteUrl?: string;
  sshUrl?: string;
  webUrl?: string;
  _links?: Record<string, unknown>;
}

export interface TeamProjectReference {
  id?: string;
  name?: string;
  description?: string;
  url?: string;
  state?: ProjectState;
  revision?: number;
  visibility?: ProjectVisibility;
  lastUpdateTime?: Date;
}

export enum ProjectState {
  Deleting = 'deleting',
  New = 'new',
  WellFormed = 'wellFormed',
  CreatePending = 'createPending',
  All = 'all',
  Unchanged = 'unchanged',
  DeletePending = 'deletePending',
}

export enum ProjectVisibility {
  Private = 'private',
  Public = 'public',
}

// Comment types
export interface Comment {
  id?: number;
  parentCommentId?: number;
  author?: IdentityRef;
  content?: string;
  publishedDate?: Date;
  lastUpdatedDate?: Date;
  lastContentUpdatedDate?: Date;
  commentType?: CommentType;
  usersLiked?: IdentityRef[];
  _links?: Record<string, unknown>;
  threadContext?: CommentThreadContext;
}

export enum CommentType {
  Unknown = 'unknown',
  Text = 'text',
  CodeChange = 'codeChange',
  System = 'system',
}

export interface CommentThreadContext {
  filePath?: string;
  leftFileStart?: CommentPosition;
  leftFileEnd?: CommentPosition;
  rightFileStart?: CommentPosition;
  rightFileEnd?: CommentPosition;
}

export interface CommentPosition {
  line?: number;
  offset?: number;
}

export interface CommentThread {
  id?: number;
  publishedDate?: Date;
  lastUpdatedDate?: Date;
  comments?: Comment[];
  status?: CommentThreadStatus;
  threadContext?: CommentThreadContext;
  properties?: Record<string, unknown>;
  identities?: Record<string, IdentityRef>;
  isDeleted?: boolean;
  _links?: Record<string, unknown>;
  pullRequestThreadContext?: PullRequestCommentThreadContext;
}

export enum CommentThreadStatus {
  Unknown = 'unknown',
  Active = 'active',
  Fixed = 'fixed',
  WontFix = 'wontFix',
  Closed = 'closed',
  ByDesign = 'byDesign',
  Pending = 'pending',
}

export interface PullRequestCommentThreadContext {
  changeTrackingId?: number;
  iterationContext?: CommentIterationContext;
  trackingCriteria?: CommentTrackingCriteria;
}

export interface CommentIterationContext {
  firstComparingIteration?: number;
  secondComparingIteration?: number;
}

export interface CommentTrackingCriteria {
  firstComparingIteration?: number;
  secondComparingIteration?: number;
  origLeftFilePath?: string;
  origRightFilePath?: string;
}

// Build types
export interface Build {
  id?: number;
  buildNumber?: string;
  status?: BuildStatus;
  result?: BuildResult;
  queueTime?: Date;
  startTime?: Date;
  finishTime?: Date;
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
  lastChangedDate?: Date;
  lastChangedBy?: IdentityRef;
  orchestrationPlan?: TaskOrchestrationPlanReference;
  logs?: BuildLogReference;
  repository?: BuildRepository;
  keepForever?: boolean;
  retainedByRelease?: boolean;
  triggeredByBuild?: Build;
  _links?: Record<string, unknown>;
}

export enum BuildStatus {
  None = 'none',
  InProgress = 'inProgress',
  Completed = 'completed',
  Cancelling = 'cancelling',
  Postponed = 'postponed',
  NotStarted = 'notStarted',
  All = 'all',
}

export enum BuildResult {
  None = 'none',
  Succeeded = 'succeeded',
  PartiallySucceeded = 'partiallySucceeded',
  Failed = 'failed',
  Canceled = 'canceled',
}

export enum QueuePriority {
  Low = 'low',
  BelowNormal = 'belowNormal',
  Normal = 'normal',
  AboveNormal = 'aboveNormal',
  High = 'high',
}

export enum BuildReason {
  None = 'none',
  Manual = 'manual',
  IndividualCI = 'individualCI',
  BatchedCI = 'batchedCI',
  Schedule = 'schedule',
  ScheduleForced = 'scheduleForced',
  UserCreated = 'userCreated',
  ValidateShelveset = 'validateShelveset',
  CheckInShelveset = 'checkInShelveset',
  PullRequest = 'pullRequest',
  BuildCompletion = 'buildCompletion',
  ResourceTrigger = 'resourceTrigger',
  Triggered = 'triggered',
  All = 'all',
}

export interface BuildDefinitionReference {
  id?: number;
  name?: string;
  url?: string;
  uri?: string;
  path?: string;
  type?: DefinitionType;
  queueStatus?: DefinitionQueueStatus;
  revision?: number;
  project?: TeamProjectReference;
}

export enum DefinitionType {
  Xaml = 'xaml',
  Build = 'build',
}

export enum DefinitionQueueStatus {
  Enabled = 'enabled',
  Paused = 'paused',
  Disabled = 'disabled',
}

export interface AgentPoolQueue {
  id?: number;
  name?: string;
  pool?: TaskAgentPoolReference;
}

export interface TaskAgentPoolReference {
  id?: number;
  name?: string;
  scope?: string;
  poolType?: TaskAgentPoolType;
  size?: number;
  isHosted?: boolean;
  isLegacy?: boolean;
}

export enum TaskAgentPoolType {
  Automation = 'automation',
  Deployment = 'deployment',
}

export interface TaskOrchestrationPlanReference {
  planId?: string;
  orchestrationType?: number;
}

export interface BuildLogReference {
  id?: number;
  type?: string;
  url?: string;
}

export interface BuildRepository {
  id?: string;
  type?: string;
  name?: string;
  url?: string;
  clean?: string;
  checkoutSubmodules?: boolean;
  fetchDepth?: number;
  properties?: Record<string, unknown>;
  rootFolder?: string;
}

export interface AssociatedWorkItem {
  id?: string;
  title?: string;
  workItemType?: string;
  state?: string;
  assignedTo?: string;
  url?: string;
}

// Request types  
export interface CreateWorkItemRequest {
  op: 'add';
  path: string;
  value: unknown;
}

export interface CreatePullRequestRequest {
  sourceRefName: string;
  targetRefName: string;
  title: string;
  description?: string;
  reviewers?: IdentityRef[];
  isDraft?: boolean;
}