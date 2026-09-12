import { jest } from '@jest/globals';

export const createMockRes = () => ({
  status: jest.fn().mockReturnThis(),
  json: jest.fn(),
});

export const createMockNext = () => jest.fn();
