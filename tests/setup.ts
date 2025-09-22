// Jest setup file for global test configuration
import 'jest';

// Helper functions for testing
export function isAdoError(obj: any): boolean {
  return !!(obj && typeof obj.message === 'string');
}

export function isAdoResponse(obj: any): boolean {
  return !!(obj && (obj.value !== undefined || obj.count !== undefined));
}