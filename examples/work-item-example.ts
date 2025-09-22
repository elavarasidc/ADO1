import { AdoClient } from '../src/client';

// Example 1: Using environment variables
// Set ADO_PAT, ADO_ORGANIZATION (defaults to 'microsoft'), and ADO_PROJECT (defaults to 'SPOOL')
const clientWithEnvVars = new AdoClient();

// Example 2: Using configuration parameters
const clientWithConfig = new AdoClient({
  personalAccessToken: 'your-pat-token',
  organization: 'your-org',      // Optional, defaults to 'microsoft'
  project: 'your-project',       // Optional, defaults to 'SPOOL'
});

// Example 3: Mixed approach - some from env, some from config
const clientMixed = new AdoClient({
  organization: 'custom-org',    // Override default
  // PAT and project will come from environment variables or defaults
});

async function demonstrateWorkItemOperations() {
  try {
    const client = new AdoClient(); // Uses env vars and defaults

    // Get work item by ID (uses default project)
    const workItem = await client.getWorkItemById(12345);
    console.log('Work Item:', workItem);

    // Get work item from specific project
    const workItemFromProject = await client.getWorkItemById(12345, 'MyProject');
    console.log('Work Item from MyProject:', workItemFromProject);

    // Get work item updates
    const updates = await client.getWorkItemUpdatesById(12345);
    console.log('Work Item Updates:', updates);

    // Update a work item
    const updateOperations = [
      {
        op: 'add' as const,
        path: '/fields/System.State',
        value: 'Active'
      },
      {
        op: 'add' as const,
        path: '/fields/System.AssignedTo',
        value: 'user@company.com'
      }
    ];

    const updatedWorkItem = await client.updateWorkItemById(12345, updateOperations);
    console.log('Updated Work Item:', updatedWorkItem);

    // Get client configuration
    console.log('Organization:', client.getOrganization());
    console.log('Project:', client.getProject());
    console.log('API Version:', client.getApiVersion());

  } catch (error) {
    console.error('Error:', error);
  }
}

// Environment Variables Setup Example:
// export ADO_PAT="your-personal-access-token"
// export ADO_ORGANIZATION="microsoft"  # Optional, defaults to 'microsoft'
// export ADO_PROJECT="SPOOL"           # Optional, defaults to 'SPOOL'

export { demonstrateWorkItemOperations };