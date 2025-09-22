"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskAgentPoolType = exports.DefinitionQueueStatus = exports.DefinitionType = exports.BuildReason = exports.QueuePriority = exports.BuildResult = exports.BuildStatus = exports.CommentThreadStatus = exports.CommentType = exports.ProjectVisibility = exports.ProjectState = exports.ItemContentType = exports.GitObjectType = exports.VersionControlChangeType = exports.PullRequestAsyncStatus = exports.PullRequestStatus = void 0;
var PullRequestStatus;
(function (PullRequestStatus) {
    PullRequestStatus["NotSet"] = "notSet";
    PullRequestStatus["Active"] = "active";
    PullRequestStatus["Abandoned"] = "abandoned";
    PullRequestStatus["Completed"] = "completed";
    PullRequestStatus["All"] = "all";
})(PullRequestStatus || (exports.PullRequestStatus = PullRequestStatus = {}));
var PullRequestAsyncStatus;
(function (PullRequestAsyncStatus) {
    PullRequestAsyncStatus["NotSet"] = "notSet";
    PullRequestAsyncStatus["Queued"] = "queued";
    PullRequestAsyncStatus["Conflicts"] = "conflicts";
    PullRequestAsyncStatus["Succeeded"] = "succeeded";
    PullRequestAsyncStatus["RejectedByPolicy"] = "rejectedByPolicy";
    PullRequestAsyncStatus["Failure"] = "failure";
})(PullRequestAsyncStatus || (exports.PullRequestAsyncStatus = PullRequestAsyncStatus = {}));
var VersionControlChangeType;
(function (VersionControlChangeType) {
    VersionControlChangeType["None"] = "none";
    VersionControlChangeType["Add"] = "add";
    VersionControlChangeType["Edit"] = "edit";
    VersionControlChangeType["Encoding"] = "encoding";
    VersionControlChangeType["Rename"] = "rename";
    VersionControlChangeType["Delete"] = "delete";
    VersionControlChangeType["Undelete"] = "undelete";
    VersionControlChangeType["Branch"] = "branch";
    VersionControlChangeType["Merge"] = "merge";
    VersionControlChangeType["Lock"] = "lock";
    VersionControlChangeType["Rollback"] = "rollback";
    VersionControlChangeType["SourceRename"] = "sourceRename";
    VersionControlChangeType["TargetRename"] = "targetRename";
    VersionControlChangeType["Property"] = "property";
    VersionControlChangeType["All"] = "all";
})(VersionControlChangeType || (exports.VersionControlChangeType = VersionControlChangeType = {}));
var GitObjectType;
(function (GitObjectType) {
    GitObjectType["Bad"] = "bad";
    GitObjectType["Commit"] = "commit";
    GitObjectType["Tree"] = "tree";
    GitObjectType["Blob"] = "blob";
    GitObjectType["Tag"] = "tag";
    GitObjectType["Ext2"] = "ext2";
    GitObjectType["OfsDelta"] = "ofsDelta";
    GitObjectType["RefDelta"] = "refDelta";
})(GitObjectType || (exports.GitObjectType = GitObjectType = {}));
var ItemContentType;
(function (ItemContentType) {
    ItemContentType["RawText"] = "rawText";
    ItemContentType["Base64Encoded"] = "base64Encoded";
})(ItemContentType || (exports.ItemContentType = ItemContentType = {}));
var ProjectState;
(function (ProjectState) {
    ProjectState["Deleting"] = "deleting";
    ProjectState["New"] = "new";
    ProjectState["WellFormed"] = "wellFormed";
    ProjectState["CreatePending"] = "createPending";
    ProjectState["All"] = "all";
    ProjectState["Unchanged"] = "unchanged";
    ProjectState["DeletePending"] = "deletePending";
})(ProjectState || (exports.ProjectState = ProjectState = {}));
var ProjectVisibility;
(function (ProjectVisibility) {
    ProjectVisibility["Private"] = "private";
    ProjectVisibility["Public"] = "public";
})(ProjectVisibility || (exports.ProjectVisibility = ProjectVisibility = {}));
var CommentType;
(function (CommentType) {
    CommentType["Unknown"] = "unknown";
    CommentType["Text"] = "text";
    CommentType["CodeChange"] = "codeChange";
    CommentType["System"] = "system";
})(CommentType || (exports.CommentType = CommentType = {}));
var CommentThreadStatus;
(function (CommentThreadStatus) {
    CommentThreadStatus["Unknown"] = "unknown";
    CommentThreadStatus["Active"] = "active";
    CommentThreadStatus["Fixed"] = "fixed";
    CommentThreadStatus["WontFix"] = "wontFix";
    CommentThreadStatus["Closed"] = "closed";
    CommentThreadStatus["ByDesign"] = "byDesign";
    CommentThreadStatus["Pending"] = "pending";
})(CommentThreadStatus || (exports.CommentThreadStatus = CommentThreadStatus = {}));
var BuildStatus;
(function (BuildStatus) {
    BuildStatus["None"] = "none";
    BuildStatus["InProgress"] = "inProgress";
    BuildStatus["Completed"] = "completed";
    BuildStatus["Cancelling"] = "cancelling";
    BuildStatus["Postponed"] = "postponed";
    BuildStatus["NotStarted"] = "notStarted";
    BuildStatus["All"] = "all";
})(BuildStatus || (exports.BuildStatus = BuildStatus = {}));
var BuildResult;
(function (BuildResult) {
    BuildResult["None"] = "none";
    BuildResult["Succeeded"] = "succeeded";
    BuildResult["PartiallySucceeded"] = "partiallySucceeded";
    BuildResult["Failed"] = "failed";
    BuildResult["Canceled"] = "canceled";
})(BuildResult || (exports.BuildResult = BuildResult = {}));
var QueuePriority;
(function (QueuePriority) {
    QueuePriority["Low"] = "low";
    QueuePriority["BelowNormal"] = "belowNormal";
    QueuePriority["Normal"] = "normal";
    QueuePriority["AboveNormal"] = "aboveNormal";
    QueuePriority["High"] = "high";
})(QueuePriority || (exports.QueuePriority = QueuePriority = {}));
var BuildReason;
(function (BuildReason) {
    BuildReason["None"] = "none";
    BuildReason["Manual"] = "manual";
    BuildReason["IndividualCI"] = "individualCI";
    BuildReason["BatchedCI"] = "batchedCI";
    BuildReason["Schedule"] = "schedule";
    BuildReason["ScheduleForced"] = "scheduleForced";
    BuildReason["UserCreated"] = "userCreated";
    BuildReason["ValidateShelveset"] = "validateShelveset";
    BuildReason["CheckInShelveset"] = "checkInShelveset";
    BuildReason["PullRequest"] = "pullRequest";
    BuildReason["BuildCompletion"] = "buildCompletion";
    BuildReason["ResourceTrigger"] = "resourceTrigger";
    BuildReason["Triggered"] = "triggered";
    BuildReason["All"] = "all";
})(BuildReason || (exports.BuildReason = BuildReason = {}));
var DefinitionType;
(function (DefinitionType) {
    DefinitionType["Xaml"] = "xaml";
    DefinitionType["Build"] = "build";
})(DefinitionType || (exports.DefinitionType = DefinitionType = {}));
var DefinitionQueueStatus;
(function (DefinitionQueueStatus) {
    DefinitionQueueStatus["Enabled"] = "enabled";
    DefinitionQueueStatus["Paused"] = "paused";
    DefinitionQueueStatus["Disabled"] = "disabled";
})(DefinitionQueueStatus || (exports.DefinitionQueueStatus = DefinitionQueueStatus = {}));
var TaskAgentPoolType;
(function (TaskAgentPoolType) {
    TaskAgentPoolType["Automation"] = "automation";
    TaskAgentPoolType["Deployment"] = "deployment";
})(TaskAgentPoolType || (exports.TaskAgentPoolType = TaskAgentPoolType = {}));
