import { describe, expect, test } from 'bun:test';
import type { NextFunction, Request, Response } from 'express';
import { BadRequestError, InternalServerError } from 'routing-controllers';
import { ErrorMiddleware } from '../src/middlewares/ErrorMiddleware';

type MockResponse = {
  headersSent: boolean;
  status: (code: number) => MockResponse;
  json: (body: unknown) => MockResponse;
  statusCode?: number;
  body?: unknown;
};

const createResponse = (headersSent = false): MockResponse => {
  const response: MockResponse = {
    headersSent,
    status(code: number) {
      response.statusCode = code;
      return response;
    },
    json(body: unknown) {
      response.body = body;
      return response;
    },
  };
  return response;
};

const run = (error: unknown, response: MockResponse) => {
  let nextCalls = 0;
  new ErrorMiddleware().error(
    error,
    {} as Request,
    response as unknown as Response,
    (() => {
      nextCalls += 1;
    }) as NextFunction,
  );
  return () => nextCalls;
};

describe('ErrorMiddleware', () => {
  test('delegates to next when headers were already sent', () => {
    const response = createResponse(true);
    const getNextCalls = run(new Error('late'), response);

    expect(getNextCalls()).toBe(1);
    expect(response.body).toBeUndefined();
  });

  test('serializes operational errors with their http code', () => {
    const response = createResponse();
    const errors = [{ property: 'file', constraints: { MISSING_FILE: 'missing' } }];
    const error = Object.assign(new BadRequestError('Invalid arguments'), { errors });
    run(error, response);

    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({ message: 'Invalid arguments', errors });
  });

  test('hides internal error details for 5xx responses', () => {
    const response = createResponse();
    run(new InternalServerError('database password leaked'), response);

    expect(response.statusCode).toBe(500);
    expect(response.body).toEqual({ message: 'Internal error', errors: undefined });
  });
});
