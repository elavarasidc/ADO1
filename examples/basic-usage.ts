import { AdoClient } from '../src';

// Example configuration
const client = new AdoClient({
  organization: 'your-organization-name',
  personalAccessToken: 'your-personal-access-token',
  apiVersion: '7.1-preview.3'
});

async function demonstrateWorkItemOperations() {
  console.log('=== Work Item Operations ===');
  
  // 1. Get all work items
  console.log('1. Getting work items...');
  const workItems = await client.getAllWorkItems({
    ids: '1,2,3',
    fields: 'System.Id,System.Title,System.State,System.WorkItemType'
  });
  
  if ('value' in workItems) {
    console.log(`Found ${workItems.count} work items`);
    workItems.value?.forEach(item => {
      console.log(`  - ${item.id}: ${item.fields?.['System.Title']}`);
    });
  }

  // 2. Get specific work item with parent items
  console.log('\n2. Getting work item with relations...');
  const workItem = await client.getWorkItem(12345, {
    expand: 'relations'
  });
  
  if ('id' in workItem) {
    console.log(`Work Item: ${workItem.fields?.['System.Title']}`);
    console.log(`State: ${workItem.fields?.['System.State']}`);
    
    // Find parent items
    const parentRelations = workItem.relations?.filter(
      rel => rel.rel === 'System.LinkTypes.Hierarchy-Reverse'
    ) || [];
    
    console.log(`Found ${parentRelations.length} parent items`);
  }

  // 3. Create a new work item
  console.log('\n3. Creating new work item...');
  const newWorkItem = await client.createWorkItem('Task', [
    {
      op: 'add',
      path: '/fields/System.Title',
      value: 'Example Task from ADO Client'
    },
    {
      op: 'add',
      path: '/fields/System.Description',
      value: 'This task was created using the ADO TypeScript client'
    },
    {
      op: 'add',
      path: '/fields/System.Tags',
      value: 'automation; typescript; example'
    }
  ]);
  
  if ('id' in newWorkItem) {
    console.log(`Created work item: ${newWorkItem.id}`);
  }

  // 4. Create a child work item
  if ('id' in newWorkItem) {
    const childWorkItem = await client.createWorkItem('Task', [
      {
        op: 'add',
        path: '/fields/System.Title',
        value: 'Child Task'
      },
      {
        op: 'add',
        path: '/relations/-',
        value: {
          rel: 'System.LinkTypes.Hierarchy-Forward',
          url: `https://dev.azure.com/your-organization/_apis/wit/workItems/${newWorkItem.id}`,
          attributes: {
            comment: 'Parent work item'
          }
        }
      }
    ]);
    
    if ('id' in childWorkItem) {
      console.log(`Created child work item: ${childWorkItem.id}`);
    }
  }
}

async function demonstratePullRequestOperations() {
  console.log('\n=== Pull Request Operations ===');
  const repositoryId = 'your-repository-id';
  
  // 1. Get all pull requests
  console.log('1. Getting all pull requests...');
  const pullRequests = await client.getAllPullRequests(repositoryId, {
    top: 10
  });
  
  if ('value' in pullRequests) {
    console.log(`Found ${pullRequests.value?.length} pull requests`);
    pullRequests.value?.forEach(pr => {
      console.log(`  - PR ${pr.pullRequestId}: ${pr.title} (${pr.status})`);
    });
  }

  // 2. Get specific pull request with related data
  console.log('\n2. Getting pull request details...');
  const pr = await client.getPullRequest(repositoryId, 123, {
    includeCommits: true,
    includeWorkItemRefs: true
  });
  
  if ('pullRequestId' in pr) {
    console.log(`PR: ${pr.title}`);
    console.log(`Status: ${pr.status}`);
    console.log(`Created by: ${pr.createdBy?.displayName}`);
    
    // 3. Get related work items
    const workItems = await client.getPullRequestWorkItems(repositoryId, pr.pullRequestId!);
    if ('value' in workItems) {
      console.log(`Related work items: ${workItems.value?.length}`);
    }

    // 4. Get commits
    const commits = await client.getPullRequestCommits(repositoryId, pr.pullRequestId!);
    if ('value' in commits) {
      console.log(`Commits: ${commits.value?.length}`);
      commits.value?.forEach(commit => {
        console.log(`  - ${commit.commitId?.substring(0, 8)}: ${commit.comment}`);
      });
    }

    // 5. Get comments and files changed
    const threads = await client.getPullRequestThreads(repositoryId, pr.pullRequestId!);
    if ('value' in threads) {
      console.log(`Comment threads: ${threads.value?.length}`);
      threads.value?.forEach(thread => {
        console.log(`  - Thread ${thread.id}: ${thread.comments?.length} comments`);
        if (thread.threadContext?.filePath) {
          console.log(`    File: ${thread.threadContext.filePath}`);
        }
      });
    }
  }

  // 6. Create a new pull request
  console.log('\n6. Creating new pull request...');
  const newPR = await client.createPullRequest(repositoryId, {
    sourceRefName: 'refs/heads/feature/new-feature',
    targetRefName: 'refs/heads/main',
    title: 'Add new feature implementation',
    description: 'This PR implements the new feature as discussed in the requirements.',
    isDraft: false
  });
  
  if ('pullRequestId' in newPR) {
    console.log(`Created PR: ${newPR.pullRequestId}`);
    
    // 7. Reply to comments (example)
    const comment = await client.createPullRequestComment(
      repositoryId,
      newPR.pullRequestId!,
      1, // thread ID
      {
        content: 'Thank you for the review! I\'ll address these comments.',
        commentType: 'text'
      }
    );
    
    if ('id' in comment) {
      console.log(`Added comment: ${comment.id}`);
    }
  }
}

async function demonstrateBuildOperations() {
  console.log('\n=== Build Operations ===');
  
  // 1. Get all builds
  console.log('1. Getting recent builds...');
  const builds = await client.getAllBuilds({
    top: 10,
    statusFilter: 'completed',
    queryOrder: 'finishTimeDescending'
  });
  
  if ('value' in builds) {
    console.log(`Found ${builds.value?.length} builds`);
    builds.value?.forEach(build => {
      console.log(`  - Build ${build.id}: ${build.buildNumber} (${build.result})`);
    });
  }

  // 2. Get gating build status for a specific build
  console.log('\n2. Getting build details...');
  const build = await client.getBuild(12345);
  
  if ('id' in build) {
    console.log(`Build: ${build.buildNumber}`);
    console.log(`Status: ${build.status}`);
    console.log(`Result: ${build.result}`);
    console.log(`Reason: ${build.reason}`);
    
    // Get build logs
    const logs = await client.getBuildLogs(build.id!);
    if ('value' in logs) {
      console.log(`Build logs: ${logs.value?.length} log files`);
    }
  }

  // 3. Queue a new build (restart gating build)
  console.log('\n3. Queueing new build...');
  const newBuild = await client.queueBuild({
    definition: { id: 123 }, // Build definition ID
    sourceBranch: 'refs/heads/main',
    reason: 'manual'
  });
  
  if ('id' in newBuild) {
    console.log(`Queued build: ${newBuild.id}`);
    
    // Retain the build
    await client.retainBuild(newBuild.id!);
    console.log('Build marked for retention');
  }

  // 4. Get build definitions
  console.log('\n4. Getting build definitions...');
  const definitions = await client.getBuildDefinitions({
    includeLatestBuilds: true,
    top: 5
  });
  
  if ('value' in definitions) {
    console.log(`Found ${definitions.value?.length} build definitions`);
    definitions.value?.forEach(def => {
      console.log(`  - ${def.name} (ID: ${def.id})`);
    });
  }
}

async function main() {
  try {
    await demonstrateWorkItemOperations();
    await demonstratePullRequestOperations();
    await demonstrateBuildOperations();
    
    console.log('\n=== All operations completed successfully! ===');
  } catch (error) {
    console.error('Error during operations:', error);
  }
}

// Run the examples
if (require.main === module) {
  main();
}