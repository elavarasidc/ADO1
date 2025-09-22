import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AdoClient } from '../src/client';
import {
  mockWorkItem,
  mockParentWorkItem,
  mockChildWorkItem,
  mockWorkItemsResponse,
  mockWorkItemUpdate,
  mockAdoError
} from './mocks/mockData';
import { CreateWorkItemRequest } from '../src/types';
import { isAdoError, isAdoResponse } from './setup';

describe('AdoClient - Work Item Operations', () => {
  let client: AdoClient;
  let mockAxios: MockAdapter;
  let axiosInstance: any;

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

  describe('getAllWorkItems', () => {
    it('should successfully get all work items', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(200, mockWorkItemsResponse);

      const result = await client.getAllWorkItems({
        ids: '12345,12344,12346',
        fields: 'System.Id,System.Title,System.State'
      });

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(3);
        expect(result.count).toBe(3);
        expect(result.value![0].id).toBe(12345);
        expect(result.value![0].fields!['System.Title']).toBe('Test Work Item');
      }
    });

    it('should handle query parameters correctly', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply((config) => {
        expect(config.params).toEqual({
          ids: '1,2,3',
          fields: 'System.Id,System.Title',
          expand: 'relations',
          'api-version': '7.1-preview.3'
        });
        return [200, mockWorkItemsResponse];
      });

      await client.getAllWorkItems({
        ids: '1,2,3',
        fields: 'System.Id,System.Title',
        expand: 'relations'
      });
    });

    it('should handle errors when getting all work items', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems/).reply(400, mockAdoError);

      const result = await client.getAllWorkItems();

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Work item not found');
        expect(result.errorCode).toBe(400);
      }
    });
  });

  describe('getWorkItem', () => {
    it('should successfully get a single work item', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(200, mockWorkItem);

      const result = await client.getWorkItem(12345);

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(12345);
        expect(result.fields!['System.Title']).toBe('Test Work Item');
        expect(result.fields!['System.WorkItemType']).toBe('Task');
        expect(result.fields!['System.State']).toBe('New');
      }
    });

    it('should get work item with relations (for parent items)', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(200, mockWorkItem);

      const result = await client.getWorkItem(12345, {
        expand: 'relations'
      });

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(12345);
      }
    });

    it('should handle errors when getting a work item', async () => {
      mockAxios.onGet(/\/_apis\/wit\/workitems\/99999/).reply(404, mockAdoError);

      const result = await client.getWorkItem(99999);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Work item not found');
        expect(result.errorCode).toBe(404);
      }
    });
  });

  describe('getWorkItemUpdates', () => {
    it('should successfully get work item updates', async () => {
      const mockUpdatesResponse = {
        value: [mockWorkItemUpdate],
        count: 1
      };
      
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345\/updates/).reply(200, mockUpdatesResponse);

      const result = await client.getWorkItemUpdates(12345);

      expect(isAdoResponse(result)).toBe(true);
      if ('value' in result) {
        expect(result.value).toHaveLength(1);
        expect(result.count).toBe(1);
      }
    });
  });

  describe('createWorkItem', () => {
    it('should successfully create a new work item', async () => {
      const createRequest: CreateWorkItemRequest[] = [
        { op: 'add', path: '/fields/System.Title', value: 'New Task' },
        { op: 'add', path: '/fields/System.Description', value: 'Task description' },
        { op: 'add', path: '/fields/System.AssignedTo', value: 'user@example.com' }
      ];

      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Task/).reply(200, mockWorkItem);

      const result = await client.createWorkItem('Task', createRequest);

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(12345);
        expect(result.fields!['System.Title']).toBe('Test Work Item');
      }
    });

    it('should successfully create epic with proper content type', async () => {
      const createRequest: CreateWorkItemRequest[] = [
        { op: 'add', path: '/fields/System.Title', value: 'New Epic' },
        { op: 'add', path: '/fields/System.Description', value: 'Epic description' }
      ];

      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Epic/).reply((config) => {
        expect(config.headers!['Content-Type']).toBe('application/json-patch+json');
        return [200, mockWorkItem];
      });

      const result = await client.createWorkItem('Epic', createRequest);

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(12345);
      }
    });

    it('should handle errors when creating work item', async () => {
      const createRequest: CreateWorkItemRequest[] = [
        { op: 'add', path: '/fields/System.Title', value: 'Invalid Item' }
      ];

      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Task/).reply(400, mockAdoError);

      const result = await client.createWorkItem('Task', createRequest);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Work item not found');
        expect(result.errorCode).toBe(400);
      }
    });
  });

  describe('updateWorkItem', () => {
    it('should successfully update a work item', async () => {
      const updateRequest: CreateWorkItemRequest[] = [
        { op: 'add', path: '/fields/System.State', value: 'In Progress' },
        { op: 'add', path: '/fields/System.AssignedTo', value: 'newuser@example.com' }
      ];

      mockAxios.onPatch(/\/_apis\/wit\/workitems\/12345/).reply(200, {
        ...mockWorkItem,
        rev: 2,
        fields: {
          ...mockWorkItem.fields,
          'System.State': 'In Progress',
          'System.AssignedTo': 'newuser@example.com'
        }
      });

      const result = await client.updateWorkItem(12345, updateRequest);

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(12345);
        expect(result.rev).toBe(2);
        expect(result.fields!['System.State']).toBe('In Progress');
        expect(result.fields!['System.AssignedTo']).toBe('newuser@example.com');
      }
    });

    it('should handle errors when updating work item', async () => {
      const updateRequest: CreateWorkItemRequest[] = [
        { op: 'add', path: '/fields/System.State', value: 'Invalid State' }
      ];

      mockAxios.onPatch(/\/_apis\/wit\/workitems\/99999/).reply(404, mockAdoError);

      const result = await client.updateWorkItem(99999, updateRequest);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Work item not found');
      }
    });
  });

  describe('deleteWorkItem', () => {
    it('should successfully delete a work item', async () => {
      mockAxios.onDelete(/\/_apis\/wit\/workitems\/12345/).reply(200, mockWorkItem);

      const result = await client.deleteWorkItem(12345);

      expect(isAdoError(result)).toBe(false);
      if ('id' in result) {
        expect(result.id).toBe(12345);
      }
    });

    it('should handle errors when deleting work item', async () => {
      mockAxios.onDelete(/\/_apis\/wit\/workitems\/99999/).reply(404, mockAdoError);

      const result = await client.deleteWorkItem(99999);

      expect(isAdoError(result)).toBe(true);
      if ('message' in result) {
        expect(result.message).toBe('Work item not found');
      }
    });
  });

  describe('Work Item Hierarchy and Relationships', () => {
    it('should handle parent-child work item relationships', async () => {
      // First create a parent work item
      const parentRequest: CreateWorkItemRequest[] = [
        { op: 'add', path: '/fields/System.Title', value: 'Parent Epic' },
        { op: 'add', path: '/fields/System.WorkItemType', value: 'Epic' }
      ];

      mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Epic/).reply(200, mockParentWorkItem);

      const workItem = await client.createWorkItem('Epic', parentRequest);
      expect(isAdoError(workItem)).toBe(false);

      if ('id' in workItem) {
        // Get the parent work item to verify relations
        mockAxios.onGet(/\/_apis\/wit\/workitems\/12346/).reply(200, mockParentWorkItem);
        const parentWorkItem = await client.getWorkItem(workItem.id!, { expand: 'relations' });
        expect(isAdoError(parentWorkItem)).toBe(false);

        // Create child work item with relation to parent
        const childRequest: CreateWorkItemRequest[] = [
          { op: 'add', path: '/fields/System.Title', value: 'Child Task' },
          {
            op: 'add',
            path: '/relations/-',
            value: {
              rel: 'System.LinkTypes.Hierarchy-Forward',
              url: `https://dev.azure.com/test-org/_apis/wit/workItems/${workItem.id}`,
              attributes: { comment: 'Parent epic' }
            }
          }
        ];

        mockAxios.onPost(/\/_apis\/wit\/workitems\/\$Task/).reply(200, mockChildWorkItem);
        const parentResult = await client.createWorkItem('Task', childRequest);
        expect(isAdoError(parentResult)).toBe(false);

        if ('relations' in parentResult && parentResult.relations) {
          expect(parentResult.relations).toHaveLength(1);
          expect(parentResult.relations[0].rel).toBe('System.LinkTypes.Hierarchy-Forward');
          expect(parentResult.relations[0].url).toContain(workItem.id!.toString());
        }
      }
    });

    it('should get all parent items for a work item', async () => {
      // Mock a work item with parent relations
      const workItemWithParent = {
        ...mockWorkItem,
        relations: [{
          rel: 'System.LinkTypes.Hierarchy-Reverse',
          url: 'https://dev.azure.com/test-org/_apis/wit/workItems/12346',
          attributes: { comment: 'Parent item' }
        }]
      };

      mockAxios.onGet(/\/_apis\/wit\/workitems\/12345/).reply(200, workItemWithParent);
      mockAxios.onGet(/\/_apis\/wit\/workitems\/12346/).reply(200, mockParentWorkItem);

      const workItem = await client.getWorkItem(12345, { expand: 'relations' });
      expect(isAdoError(workItem)).toBe(false);

      if ('relations' in workItem && workItem.relations) {
        // Find parent work items
        const parentRelations = workItem.relations.filter(r => 
          r.rel === 'System.LinkTypes.Hierarchy-Reverse'
        );

        expect(parentRelations).toHaveLength(1);

        // Get the parent work item
        const parentId = parseInt(parentRelations[0].url!.split('/').pop()!);
        const parentItem = await client.getWorkItem(parentId);
        expect(isAdoError(parentItem)).toBe(false);
        
        if ('fields' in parentItem) {
          expect(parentItem.fields!['System.Title']).toBe('Parent Work Item');
        }
      }
    });
  });
});