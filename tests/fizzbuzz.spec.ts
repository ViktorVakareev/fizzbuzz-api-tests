import { test, expect, APIRequestContext, APIResponse } from '@playwright/test';

const ENDPOINT = '/api/fizzbuzz';
type Result = string | number;

function postNumbers(request: APIRequestContext, body: unknown): Promise<APIResponse> {
  return request.post(ENDPOINT, { data: body });
}

async function expectResults(response: APIResponse, expected: Result[]) {
  expect(response.status(), await response.text()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');

  const body = await response.json();
  expect(body.results).toEqual(expected);
}

test.describe('POST /api/fizzbuzz - business rules', () => {
  test('example from spec returns expected results', async ({ request }) => {
    const response = await postNumbers(request, { numbers: [3, 5, 7, 15] });
    await expectResults(response, ['Fizz', 'Buzz', 7, 'FizzBuzz']);
  });

  const singleCases: [number, Result][] = [
    [1, 1],
    [7, 7],
    [3, 'Fizz'],
    [9, 'Fizz'],
    [5, 'Buzz'],
    [10, 'Buzz'],
    [15, 'FizzBuzz'],
    [30, 'FizzBuzz'],
    [999_999_990, 'FizzBuzz'],
  ];

  for (const [number, expected] of singleCases) {
    test(`${number} -> ${expected}`, async ({ request }) => {
      const response = await postNumbers(request, { numbers: [number] });
      await expectResults(response, [expected]);
    });
  }

  test('results keep the input order', async ({ request }) => {
    const response = await postNumbers(request, { numbers: [15, 7, 5, 3] });
    await expectResults(response, ['FizzBuzz', 7, 'Buzz', 'Fizz']);
  });

  test('duplicate numbers are each evaluated', async ({ request }) => {
    const response = await postNumbers(request, { numbers: [3, 3, 5, 1, 1] });
    await expectResults(response, ['Fizz', 'Fizz', 'Buzz', 1, 1]);
  });
});

test.describe('POST /api/fizzbuzz - validation', () => {
  const invalidBodies: [string, unknown][] = [
    ['empty list', { numbers: [] }],
    ['zero', { numbers: [0] }],
    ['negative number', { numbers: [-3] }],
    ['decimal number', { numbers: [2.5] }],
    ['string value', { numbers: ['abc'] }],
    ['null list', { numbers: null }],
    ["missing 'numbers' field", { values: [3] }],
  ];

  for (const [name, body] of invalidBodies) {
    test(`rejects ${name} with 4xx`, async ({ request }) => {
      const response = await postNumbers(request, body);
      const status = response.status();
      expect(status >= 400 && status < 500, `Got ${status}: ${await response.text()}`).toBe(true);
    });
  }

  test('rejects malformed JSON with 4xx', async ({ request }) => {
    const response = await request.post(ENDPOINT, {
      headers: { 'Content-Type': 'application/json' },
      data: '{ "numbers": [3, 5',
    });
    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
  });
});