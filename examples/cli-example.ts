#!/usr/bin/env node

import { AdoClient } from '../src/client';

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log('Usage:');
    console.log('  node cli-example.js <command> [arguments]');
    console.log('');
    console.log('Commands:');
    console.log('  get-work-item <id> [project]     - Get work item by ID');
    console.log('  get-work-item-updates <id>       - Get work item updates');
    console.log('  update-work-item <id> <state>    - Update work item state');
    console.log('');
    console.log('Environment Variables:');
    console.log('  ADO_PAT          - Personal Access Token (required)');
    console.log('  ADO_ORGANIZATION - Organization (optional, defaults to "microsoft")');
    console.log('  ADO_PROJECT      - Project (optional, defaults to "SPOOL")');
    process.exit(1);
  }

  try {
    // Initialize client with environment variables and defaults
    const client = new AdoClient();
    
    console.log(`Using organization: ${client.getOrganization()}`);
    console.log(`Using project: ${client.getProject()}`);
    console.log('');

    const command = args[0];

    switch (command) {
      case 'get-work-item': {
        const workItemId = parseInt(args[1]);
        const project = args[2]; // Optional project override
        
        if (isNaN(workItemId)) {
          console.error('Error: Work item ID must be a number');
          process.exit(1);
        }

        console.log(`Fetching work item ${workItemId}...`);
        const workItem = await client.getWorkItemById(workItemId, project);
        
        if ('message' in workItem) {
          console.error(`Error: ${workItem.message}`);
          process.exit(1);
        }

        console.log('Work Item Details:');
        console.log(`  ID: ${workItem.id}`);
        console.log(`  Title: ${workItem.fields?.['System.Title']}`);
        console.log(`  State: ${workItem.fields?.['System.State']}`);
        console.log(`  Assigned To: ${workItem.fields?.['System.AssignedTo']?.displayName || 'Unassigned'}`);
        console.log(`  Work Item Type: ${workItem.fields?.['System.WorkItemType']}`);
        break;
      }

      case 'get-work-item-updates': {
        const workItemId = parseInt(args[1]);
        
        if (isNaN(workItemId)) {
          console.error('Error: Work item ID must be a number');
          process.exit(1);
        }

        console.log(`Fetching updates for work item ${workItemId}...`);
        const updates = await client.getWorkItemUpdatesById(workItemId);
        
        if ('message' in updates) {
          console.error(`Error: ${updates.message}`);
          process.exit(1);
        }

        console.log(`Found ${updates.count || 0} updates:`);
        if (updates.value) {
          updates.value.forEach((update, index) => {
            console.log(`  Update ${index + 1}:`);
            console.log(`    Revision: ${update.rev}`);
            console.log(`    Date: ${update.revisedDate}`);
            console.log(`    By: ${update.revisedBy?.displayName}`);
          });
        }
        break;
      }

      case 'update-work-item': {
        const workItemId = parseInt(args[1]);
        const newState = args[2];
        
        if (isNaN(workItemId)) {
          console.error('Error: Work item ID must be a number');
          process.exit(1);
        }
        
        if (!newState) {
          console.error('Error: New state is required');
          process.exit(1);
        }

        console.log(`Updating work item ${workItemId} to state: ${newState}...`);
        
        const updateOperations = [
          {
            op: 'add' as const,
            path: '/fields/System.State',
            value: newState
          }
        ];

        const updatedWorkItem = await client.updateWorkItemById(workItemId, updateOperations);
        
        if ('message' in updatedWorkItem) {
          console.error(`Error: ${updatedWorkItem.message}`);
          process.exit(1);
        }

        console.log('Work item updated successfully!');
        console.log(`  New State: ${updatedWorkItem.fields?.['System.State']}`);
        break;
      }

      default:
        console.error(`Unknown command: ${command}`);
        process.exit(1);
    }

  } catch (error) {
    console.error('Unexpected error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}