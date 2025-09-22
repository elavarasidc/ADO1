"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdoClient = void 0;
var axios_1 = require("axios");
var AdoClient = /** @class */ (function () {
    function AdoClient(config, customAxiosInstance) {
        if (config === void 0) { config = {}; }
        // Get values from config, environment variables, or defaults
        this.organization = config.organization || process.env.ADO_ORGANIZATION || 'Skype';
        var personalAccessToken = config.personalAccessToken || process.env.ADO_PAT;
        this.project = config.project || process.env.ADO_PROJECT || 'SPOOL';
        this.apiVersion = config.apiVersion || '7.0';
        // Validate required PAT token
        if (!personalAccessToken) {
            throw new Error('Personal Access Token is required. Provide it via config.personalAccessToken or ADO_PAT environment variable.');
        }
        this.axiosInstance = customAxiosInstance || axios_1.default.create({
            baseURL: "https://dev.azure.com/".concat(this.organization),
            headers: {
                'Authorization': "Basic ".concat(Buffer.from(":".concat(personalAccessToken)).toString('base64')),
                'Content-Type': 'application/json',
            },
        });
    }
    // Getter methods for accessing configuration
    AdoClient.prototype.getOrganization = function () {
        return this.organization;
    };
    AdoClient.prototype.getProject = function () {
        return this.project;
    };
    AdoClient.prototype.getApiVersion = function () {
        return this.apiVersion;
    };
    // Work Item Operations
    AdoClient.prototype.getAllWorkItems = function (options) {
        return __awaiter(this, void 0, void 0, function () {
            var project, response, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        project = (options === null || options === void 0 ? void 0 : options.project) || this.project;
                        return [4 /*yield*/, this.axiosInstance.get("/".concat(project, "/_apis/wit/workitems"), {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_1 = _a.sent();
                        return [2 /*return*/, this.handleError(error_1)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getWorkItem = function (id, options) {
        return __awaiter(this, void 0, void 0, function () {
            var project, response, error_2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        project = (options === null || options === void 0 ? void 0 : options.project) || this.project;
                        return [4 /*yield*/, this.axiosInstance.get("/".concat(project, "/_apis/wit/workitems/").concat(id), {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        // Check if response is HTML (sign-in page) instead of JSON
                        if (typeof response.data === 'string' && response.data.includes('Sign In')) {
                            return [2 /*return*/, {
                                    message: 'Authentication required - received sign-in page instead of work item data. Please verify your PAT token.',
                                    errorCode: 401
                                }];
                        }
                        return [2 /*return*/, response.data];
                    case 2:
                        error_2 = _a.sent();
                        return [2 /*return*/, this.handleError(error_2)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getWorkItemUpdates = function (id, options) {
        return __awaiter(this, void 0, void 0, function () {
            var project, response, error_3;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        project = (options === null || options === void 0 ? void 0 : options.project) || this.project;
                        return [4 /*yield*/, this.axiosInstance.get("/".concat(project, "/_apis/wit/workitems/").concat(id, "/updates"), {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_3 = _a.sent();
                        return [2 /*return*/, this.handleError(error_3)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.createWorkItem = function (type, operations, options) {
        return __awaiter(this, void 0, void 0, function () {
            var project, response, error_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        project = (options === null || options === void 0 ? void 0 : options.project) || this.project;
                        return [4 /*yield*/, this.axiosInstance.post("/".concat(project, "/_apis/wit/workitems/$").concat(type), operations, {
                                headers: {
                                    'Content-Type': 'application/json-patch+json',
                                },
                                params: {
                                    'api-version': this.apiVersion,
                                },
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_4 = _a.sent();
                        return [2 /*return*/, this.handleError(error_4)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.updateWorkItem = function (id, operations, options) {
        return __awaiter(this, void 0, void 0, function () {
            var project, response, error_5;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        project = (options === null || options === void 0 ? void 0 : options.project) || this.project;
                        return [4 /*yield*/, this.axiosInstance.patch("/".concat(project, "/_apis/wit/workitems/").concat(id), operations, {
                                headers: {
                                    'Content-Type': 'application/json-patch+json',
                                },
                                params: {
                                    'api-version': this.apiVersion,
                                },
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_5 = _a.sent();
                        return [2 /*return*/, this.handleError(error_5)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.deleteWorkItem = function (id, options) {
        return __awaiter(this, void 0, void 0, function () {
            var project, response, error_6;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        project = (options === null || options === void 0 ? void 0 : options.project) || this.project;
                        return [4 /*yield*/, this.axiosInstance.delete("/".concat(project, "/_apis/wit/workitems/").concat(id), {
                                params: {
                                    destroy: options === null || options === void 0 ? void 0 : options.destroy,
                                    'api-version': this.apiVersion,
                                },
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_6 = _a.sent();
                        return [2 /*return*/, this.handleError(error_6)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    // Convenience methods for work item operations
    AdoClient.prototype.getWorkItemById = function (workItemId, project) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.getWorkItem(workItemId, { project: project })];
            });
        });
    };
    AdoClient.prototype.getWorkItemUpdatesById = function (workItemId, project) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.getWorkItemUpdates(workItemId, { project: project })];
            });
        });
    };
    AdoClient.prototype.updateWorkItemById = function (workItemId, operations, project) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.updateWorkItem(workItemId, operations, { project: project })];
            });
        });
    };
    AdoClient.prototype.deleteWorkItemById = function (workItemId, destroy, project) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.deleteWorkItem(workItemId, { destroy: destroy, project: project })];
            });
        });
    };
    // Utility method to format work item output
    AdoClient.prototype.formatWorkItem = function (workItem) {
        var fields = workItem.fields || {};
        var lines = [];
        lines.push('Work Item Retrieved:');
        lines.push("  - ID: ".concat(workItem.id || 'N/A'));
        var title = fields['System.Title'];
        lines.push("  - Title: ".concat(title ? "\"".concat(title, "\"") : 'N/A'));
        var workItemType = fields['System.WorkItemType'];
        lines.push("  - Type: ".concat(workItemType || 'N/A'));
        var state = fields['System.State'];
        lines.push("  - State: ".concat(state || 'N/A'));
        var priority = fields['Microsoft.VSTS.Common.Priority'] || fields['System.Priority'];
        if (priority) {
            lines.push("  - Priority: ".concat(priority));
        }
        var assignedTo = fields['System.AssignedTo'];
        if (assignedTo) {
            var assignedName = assignedTo.displayName || assignedTo.uniqueName || assignedTo;
            lines.push("  - Assigned: ".concat(assignedName));
        }
        var storyPoints = fields['Microsoft.VSTS.Scheduling.StoryPoints'];
        if (storyPoints) {
            lines.push("  - Story Points: ".concat(storyPoints));
        }
        var effort = fields['Microsoft.VSTS.Scheduling.Effort'];
        if (effort) {
            lines.push("  - Effort: ".concat(effort));
        }
        var severity = fields['Microsoft.VSTS.Common.Severity'];
        if (severity) {
            lines.push("  - Severity: ".concat(severity));
        }
        var areaPath = fields['System.AreaPath'];
        if (areaPath && areaPath !== 'SPOOL') {
            lines.push("  - Area: ".concat(areaPath));
        }
        var iterationPath = fields['System.IterationPath'];
        if (iterationPath && iterationPath !== 'SPOOL') {
            lines.push("  - Iteration: ".concat(iterationPath));
        }
        var tags = fields['System.Tags'];
        if (tags) {
            lines.push("  - Tags: ".concat(tags));
        }
        var reason = fields['System.Reason'];
        if (reason && reason !== state) {
            lines.push("  - Reason: ".concat(reason));
        }
        return lines.join('\n');
    };
    // Pull Request Operations
    AdoClient.prototype.getAllPullRequests = function (repositoryId, options) {
        return __awaiter(this, void 0, void 0, function () {
            var project, response, error_7;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        project = (options === null || options === void 0 ? void 0 : options.project) || this.project;
                        return [4 /*yield*/, this.axiosInstance.get("/".concat(project, "/_apis/git/repositories/").concat(repositoryId, "/pullrequests"), {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_7 = _a.sent();
                        return [2 /*return*/, this.handleError(error_7)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getPullRequest = function (repositoryId, pullRequestId, options) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_8;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.get("/_apis/git/repositories/".concat(repositoryId, "/pullrequests/").concat(pullRequestId), {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_8 = _a.sent();
                        return [2 /*return*/, this.handleError(error_8)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.createPullRequest = function (repositoryId, pullRequest) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_9;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.post("/_apis/git/repositories/".concat(repositoryId, "/pullrequests"), pullRequest, {
                                params: {
                                    'api-version': this.apiVersion,
                                },
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_9 = _a.sent();
                        return [2 /*return*/, this.handleError(error_9)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getPullRequestThreads = function (repositoryId, pullRequestId, options) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_10;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.get("/_apis/git/repositories/".concat(repositoryId, "/pullrequests/").concat(pullRequestId, "/threads"), {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_10 = _a.sent();
                        return [2 /*return*/, this.handleError(error_10)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.createPullRequestComment = function (repositoryId, pullRequestId, threadId, comment) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_11;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.post("/_apis/git/repositories/".concat(repositoryId, "/pullrequests/").concat(pullRequestId, "/threads/").concat(threadId, "/comments"), comment, {
                                params: {
                                    'api-version': this.apiVersion,
                                },
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_11 = _a.sent();
                        return [2 /*return*/, this.handleError(error_11)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getPullRequestCommits = function (repositoryId, pullRequestId, options) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_12;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.get("/_apis/git/repositories/".concat(repositoryId, "/pullrequests/").concat(pullRequestId, "/commits"), {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_12 = _a.sent();
                        return [2 /*return*/, this.handleError(error_12)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getPullRequestWorkItems = function (repositoryId, pullRequestId) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_13;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.get("/_apis/git/repositories/".concat(repositoryId, "/pullrequests/").concat(pullRequestId, "/workitems"), {
                                params: {
                                    'api-version': this.apiVersion,
                                },
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_13 = _a.sent();
                        return [2 /*return*/, this.handleError(error_13)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    // Build Operations
    AdoClient.prototype.getAllBuilds = function (options) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_14;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.get("/_apis/build/builds", {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_14 = _a.sent();
                        return [2 /*return*/, this.handleError(error_14)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getBuild = function (buildId, options) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_15;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.get("/_apis/build/builds/".concat(buildId), {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_15 = _a.sent();
                        return [2 /*return*/, this.handleError(error_15)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getBuildLogs = function (buildId) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_16;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.get("/_apis/build/builds/".concat(buildId, "/logs"), {
                                params: {
                                    'api-version': this.apiVersion,
                                },
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_16 = _a.sent();
                        return [2 /*return*/, this.handleError(error_16)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.queueBuild = function (build, options) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_17;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.post("/_apis/build/builds", build, {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_17 = _a.sent();
                        return [2 /*return*/, this.handleError(error_17)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.retainBuild = function (buildId) {
        return __awaiter(this, void 0, void 0, function () {
            var error_18;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.post("/_apis/build/builds/".concat(buildId, "/retain"), {}, {
                                params: {
                                    'api-version': this.apiVersion,
                                },
                            })];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 3];
                    case 2:
                        error_18 = _a.sent();
                        return [2 /*return*/, this.handleError(error_18)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.getBuildDefinitions = function (options) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_19;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, this.axiosInstance.get("/_apis/build/definitions", {
                                params: __assign(__assign({}, options), { 'api-version': this.apiVersion }),
                            })];
                    case 1:
                        response = _a.sent();
                        return [2 /*return*/, response.data];
                    case 2:
                        error_19 = _a.sent();
                        return [2 /*return*/, this.handleError(error_19)];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    AdoClient.prototype.handleError = function (error) {
        if (error.response) {
            var message = error.message;
            // Try to extract meaningful error message from response
            if (error.response.data) {
                if (typeof error.response.data === 'string') {
                    // Handle HTML responses (like sign-in pages)
                    if (error.response.data.includes('Sign In')) {
                        message = 'Authentication required - please verify your PAT token';
                    }
                    else if (error.response.data.includes('Access Denied')) {
                        message = 'Access denied - insufficient permissions';
                    }
                    else {
                        message = "Request failed with status code ".concat(error.response.status);
                    }
                }
                else if (error.response.data.message) {
                    // Handle JSON error responses
                    message = error.response.data.message;
                }
                else {
                    message = "Request failed with status code ".concat(error.response.status);
                }
            }
            return {
                message: message,
                errorCode: error.response.status,
            };
        }
        return {
            message: error.message || 'Unknown error occurred',
        };
    };
    return AdoClient;
}());
exports.AdoClient = AdoClient;
