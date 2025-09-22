import axios, { AxiosInstance, AxiosResponse } from 'axios';
import {
  AdoClientConfig,
  AdoError,
  AdoResponse,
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
  CreateWorkItemRequest,
  CreatePullRequestRequest,
} from './types';

export class AdoClient {
  private axiosInstance: AxiosInstance;
  private organization: string;
  private project: string;
  private apiVersion: string;

  constructor(config: AdoClientConfig = {}, customAxiosInstance?: AxiosInstance) {
    // Get values from config, environment variables, or defaults
    this.organization = config.organization || process.env.ADO_ORGANIZATION || 'Skype';
    const personalAccessToken = config.personalAccessToken || process.env.ADO_PAT;
    this.project = config.project || process.env.ADO_PROJECT || 'SPOOL';
    this.apiVersion = config.apiVersion || '7.0';

    // Validate required PAT token
    if (!personalAccessToken) {
      throw new Error('Personal Access Token is required. Provide it via config.personalAccessToken or ADO_PAT environment variable.');
    }

    this.axiosInstance = customAxiosInstance || axios.create({
      baseURL: `https://dev.azure.com/${this.organization}`,
      headers: {
        'Authorization': `Basic ${Buffer.from(`:${personalAccessToken}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
    });
  }

  // Getter methods for accessing configuration
  getOrganization(): string {
    return this.organization;
  }

  getProject(): string {
    return this.project;
  }

  getApiVersion(): string {
    return this.apiVersion;
  }

  // Work Item Operations
  async getAllWorkItems(options?: {
    ids?: string;
    fields?: string;
    asOf?: Date;
    expand?: string;
    errorPolicy?: string;
    project?: string;
  }): Promise<AdoResponse<WorkItem> | AdoError> {
    try {
      const project = options?.project || this.project;
      const response: AxiosResponse<AdoResponse<WorkItem>> = await this.axiosInstance.get(
        `/${project}/_apis/wit/workitems`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getWorkItem(
    id: number,
    options?: {
      fields?: string;
      asOf?: Date;
      expand?: string;
      project?: string;
    }
  ): Promise<WorkItem | AdoError> {
    try {
      const project = options?.project || this.project;
      const response: AxiosResponse<WorkItem> = await this.axiosInstance.get(
        `/${project}/_apis/wit/workitems/${id}`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      
      // Check if response is HTML (sign-in page) instead of JSON
      if (typeof response.data === 'string' && (response.data as string).includes('Sign In')) {
        return {
          message: 'Authentication required - received sign-in page instead of work item data. Please verify your PAT token.',
          errorCode: 401
        };
      }
      
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getWorkItemUpdates(
    id: number,
    options?: {
      top?: number;
      skip?: number;
      project?: string;
    }
  ): Promise<AdoResponse<WorkItemUpdate> | AdoError> {
    try {
      const project = options?.project || this.project;
      const response: AxiosResponse<AdoResponse<WorkItemUpdate>> = await this.axiosInstance.get(
        `/${project}/_apis/wit/workitems/${id}/updates`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async createWorkItem(
    type: string,
    operations: CreateWorkItemRequest[],
    options?: {
      project?: string;
    }
  ): Promise<WorkItem | AdoError> {
    try {
      const project = options?.project || this.project;
      const response: AxiosResponse<WorkItem> = await this.axiosInstance.post(
        `/${project}/_apis/wit/workitems/$${type}`,
        operations,
        {
          headers: {
            'Content-Type': 'application/json-patch+json',
          },
          params: {
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async updateWorkItem(
    id: number,
    operations: CreateWorkItemRequest[],
    options?: {
      project?: string;
    }
  ): Promise<WorkItem | AdoError> {
    try {
      const project = options?.project || this.project;
      const response: AxiosResponse<WorkItem> = await this.axiosInstance.patch(
        `/${project}/_apis/wit/workitems/${id}`,
        operations,
        {
          headers: {
            'Content-Type': 'application/json-patch+json',
          },
          params: {
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async deleteWorkItem(
    id: number, 
    options?: {
      destroy?: boolean;
      project?: string;
    }
  ): Promise<WorkItem | AdoError> {
    try {
      const project = options?.project || this.project;
      const response: AxiosResponse<WorkItem> = await this.axiosInstance.delete(
        `/${project}/_apis/wit/workitems/${id}`,
        {
          params: {
            destroy: options?.destroy,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  // Convenience methods for work item operations
  async getWorkItemById(workItemId: number, project?: string): Promise<WorkItem | AdoError> {
    return this.getWorkItem(workItemId, { project });
  }

  async getWorkItemUpdatesById(workItemId: number, project?: string): Promise<AdoResponse<WorkItemUpdate> | AdoError> {
    return this.getWorkItemUpdates(workItemId, { project });
  }

  async updateWorkItemById(
    workItemId: number, 
    operations: CreateWorkItemRequest[], 
    project?: string
  ): Promise<WorkItem | AdoError> {
    return this.updateWorkItem(workItemId, operations, { project });
  }

  async deleteWorkItemById(
    workItemId: number, 
    destroy?: boolean, 
    project?: string
  ): Promise<WorkItem | AdoError> {
    return this.deleteWorkItem(workItemId, { destroy, project });
  }

  // Utility method to format work item output
  formatWorkItem(workItem: WorkItem): string {
    const fields = workItem.fields || {};
    const lines: string[] = [];
    
    lines.push('Work Item Retrieved:');
    lines.push(`  - ID: ${workItem.id || 'N/A'}`);
    
    const title = fields['System.Title'];
    lines.push(`  - Title: ${title ? `"${title}"` : 'N/A'}`);
    
    const workItemType = fields['System.WorkItemType'];
    lines.push(`  - Type: ${workItemType || 'N/A'}`);
    
    const state = fields['System.State'];
    lines.push(`  - State: ${state || 'N/A'}`);
    
    const priority = fields['Microsoft.VSTS.Common.Priority'] || fields['System.Priority'];
    if (priority) {
      lines.push(`  - Priority: ${priority}`);
    }
    
    const assignedTo = fields['System.AssignedTo'] as any;
    if (assignedTo) {
      const assignedName = assignedTo.displayName || assignedTo.uniqueName || assignedTo;
      lines.push(`  - Assigned: ${assignedName}`);
    }
    
    const storyPoints = fields['Microsoft.VSTS.Scheduling.StoryPoints'];
    if (storyPoints) {
      lines.push(`  - Story Points: ${storyPoints}`);
    }
    
    const effort = fields['Microsoft.VSTS.Scheduling.Effort'];
    if (effort) {
      lines.push(`  - Effort: ${effort}`);
    }
    
    const severity = fields['Microsoft.VSTS.Common.Severity'];
    if (severity) {
      lines.push(`  - Severity: ${severity}`);
    }
    
    const areaPath = fields['System.AreaPath'];
    if (areaPath && areaPath !== 'SPOOL') {
      lines.push(`  - Area: ${areaPath}`);
    }
    
    const iterationPath = fields['System.IterationPath'];
    if (iterationPath && iterationPath !== 'SPOOL') {
      lines.push(`  - Iteration: ${iterationPath}`);
    }
    
    const tags = fields['System.Tags'];
    if (tags) {
      lines.push(`  - Tags: ${tags}`);
    }
    
    const reason = fields['System.Reason'];
    if (reason && reason !== state) {
      lines.push(`  - Reason: ${reason}`);
    }
    
    return lines.join('\n');
  }

  // Pull Request Operations
  async getAllPullRequests(
    repositoryId: string,
    options?: {
      searchCriteria?: string;
      maxCommentLength?: number;
      skip?: number;
      top?: number;
      project?: string;
    }
  ): Promise<AdoResponse<GitPullRequest> | AdoError> {
    try {
      const project = options?.project || this.project;
      const response: AxiosResponse<AdoResponse<GitPullRequest>> = await this.axiosInstance.get(
        `/${project}/_apis/git/repositories/${repositoryId}/pullrequests`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getPullRequest(
    repositoryId: string,
    pullRequestId: number,
    options?: {
      maxCommentLength?: number;
      skip?: number;
      top?: number;
      includeCommits?: boolean;
      includeWorkItemRefs?: boolean;
    }
  ): Promise<GitPullRequest | AdoError> {
    try {
      const response: AxiosResponse<GitPullRequest> = await this.axiosInstance.get(
        `/_apis/git/repositories/${repositoryId}/pullrequests/${pullRequestId}`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async createPullRequest(
    repositoryId: string,
    pullRequest: CreatePullRequestRequest
  ): Promise<GitPullRequest | AdoError> {
    try {
      const response: AxiosResponse<GitPullRequest> = await this.axiosInstance.post(
        `/_apis/git/repositories/${repositoryId}/pullrequests`,
        pullRequest,
        {
          params: {
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getPullRequestThreads(
    repositoryId: string,
    pullRequestId: number,
    options?: {
      iteration?: number;
      baseIteration?: number;
    }
  ): Promise<AdoResponse<CommentThread> | AdoError> {
    try {
      const response: AxiosResponse<AdoResponse<CommentThread>> = await this.axiosInstance.get(
        `/_apis/git/repositories/${repositoryId}/pullrequests/${pullRequestId}/threads`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async createPullRequestComment(
    repositoryId: string,
    pullRequestId: number,
    threadId: number,
    comment: Comment
  ): Promise<Comment | AdoError> {
    try {
      const response: AxiosResponse<Comment> = await this.axiosInstance.post(
        `/_apis/git/repositories/${repositoryId}/pullrequests/${pullRequestId}/threads/${threadId}/comments`,
        comment,
        {
          params: {
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getPullRequestCommits(
    repositoryId: string,
    pullRequestId: number,
    options?: {
      top?: number;
      skip?: number;
    }
  ): Promise<AdoResponse<GitCommitRef> | AdoError> {
    try {
      const response: AxiosResponse<AdoResponse<GitCommitRef>> = await this.axiosInstance.get(
        `/_apis/git/repositories/${repositoryId}/pullrequests/${pullRequestId}/commits`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getPullRequestWorkItems(
    repositoryId: string,
    pullRequestId: number
  ): Promise<AdoResponse<AssociatedWorkItem> | AdoError> {
    try {
      const response: AxiosResponse<AdoResponse<AssociatedWorkItem>> = await this.axiosInstance.get(
        `/_apis/git/repositories/${repositoryId}/pullrequests/${pullRequestId}/workitems`,
        {
          params: {
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  // Build Operations
  async getAllBuilds(options?: {
    definitions?: string;
    queues?: string;
    buildNumber?: string;
    minTime?: Date;
    maxTime?: Date;
    requestedFor?: string;
    reasonFilter?: string;
    statusFilter?: string;
    resultFilter?: string;
    tagFilters?: string;
    properties?: string;
    top?: number;
    continuationToken?: string;
    maxBuildsPerDefinition?: number;
    deletedFilter?: string;
    queryOrder?: string;
    branchName?: string;
    buildIds?: string;
    repositoryId?: string;
    repositoryType?: string;
  }): Promise<AdoResponse<Build> | AdoError> {
    try {
      const response: AxiosResponse<AdoResponse<Build>> = await this.axiosInstance.get(
        `/_apis/build/builds`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getBuild(
    buildId: number,
    options?: {
      propertyFilters?: string;
    }
  ): Promise<Build | AdoError> {
    try {
      const response: AxiosResponse<Build> = await this.axiosInstance.get(
        `/_apis/build/builds/${buildId}`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getBuildLogs(buildId: number): Promise<AdoResponse<BuildLogReference> | AdoError> {
    try {
      const response: AxiosResponse<AdoResponse<BuildLogReference>> = await this.axiosInstance.get(
        `/_apis/build/builds/${buildId}/logs`,
        {
          params: {
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async queueBuild(
    build: Build,
    options?: {
      ignoreWarnings?: boolean;
      checkInTicket?: string;
      sourceBuildId?: number;
    }
  ): Promise<Build | AdoError> {
    try {
      const response: AxiosResponse<Build> = await this.axiosInstance.post(
        `/_apis/build/builds`,
        build,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async retainBuild(buildId: number): Promise<void | AdoError> {
    try {
      await this.axiosInstance.post(
        `/_apis/build/builds/${buildId}/retain`,
        {},
        {
          params: {
            'api-version': this.apiVersion,
          },
        }
      );
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  async getBuildDefinitions(options?: {
    name?: string;
    repositoryId?: string;
    repositoryType?: string;
    queryOrder?: string;
    top?: number;
    continuationToken?: string;
    minMetricsTime?: Date;
    definitionIds?: string;
    path?: string;
    builtAfter?: Date;
    notBuiltAfter?: Date;
    includeAllProperties?: boolean;
    includeLatestBuilds?: boolean;
    taskIdFilter?: string;
    processType?: number;
    yamlFilename?: string;
  }): Promise<AdoResponse<BuildDefinitionReference> | AdoError> {
    try {
      const response: AxiosResponse<AdoResponse<BuildDefinitionReference>> = await this.axiosInstance.get(
        `/_apis/build/definitions`,
        {
          params: {
            ...options,
            'api-version': this.apiVersion,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      return this.handleError(error);
    }
  }

  private handleError(error: any): AdoError {
    if (error.response) {
      let message = error.message;
      
      // Try to extract meaningful error message from response
      if (error.response.data) {
        if (typeof error.response.data === 'string') {
          // Handle HTML responses (like sign-in pages)
          if (error.response.data.includes('Sign In')) {
            message = 'Authentication required - please verify your PAT token';
          } else if (error.response.data.includes('Access Denied')) {
            message = 'Access denied - insufficient permissions';
          } else {
            message = `Request failed with status code ${error.response.status}`;
          }
        } else if (error.response.data.message) {
          // Handle JSON error responses
          message = error.response.data.message;
        } else {
          message = `Request failed with status code ${error.response.status}`;
        }
      }

      return {
        message,
        errorCode: error.response.status,
      };
    }
    return {
      message: error.message || 'Unknown error occurred',
    };
  }
}