import { test, expect, APIRequestContext, APIResponse } from '@playwright/test';

interface ObjectData {
  year?: number;
  price?: number;
  'CPU model'?: string;
  'Hard disk size'?: string;
  [key: string]: unknown;
}

interface ApiObject {
  id: string;
  name: string;
  data?: ObjectData;
  createdAt?: string;
  updatedAt?: string;
}

const OBJECTS_PATH = '/objects';
const NON_EXISTENT_ID = 'definitely-not-an-id-xyz-000';

async function parseJson<T>(response: APIResponse): Promise<T> {
  return (await response.json()) as T;
}

async function createObject(
  request: APIRequestContext,
  payload: { name: string; data: ObjectData }
): Promise<ApiObject> {
  const response = await request.post(OBJECTS_PATH, { data: payload });
  expect([200, 201]).toContain(response.status());
  return parseJson<ApiObject>(response);
}

async function safeDelete(request: APIRequestContext, id: string): Promise<void> {
  await request.delete(`${OBJECTS_PATH}/${id}`).catch(() => {});
}

test.describe('restful-api.dev /objects API', () => {
  test('GET /objects returns 200 with a non-empty array', async ({ request }) => {
    const response = await request.get(OBJECTS_PATH);

    expect(response.status()).toBe(200);
    const body = await parseJson<ApiObject[]>(response);
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toMatchObject({
      id: expect.any(String),
      name: expect.any(String),
    });
  });

  test('GET /objects/1 returns object with id "1" and non-empty name', async ({ request }) => {
    const response = await request.get(`${OBJECTS_PATH}/1`);

    expect(response.status()).toBe(200);
    const body = await parseJson<ApiObject>(response);
    expect(body.id).toBe('1');
    expect(typeof body.name).toBe('string');
    expect(body.name.length).toBeGreaterThan(0);
  });

  test('GET /objects/{unknown-id} returns 404', async ({ request }) => {
    const response = await request.get(`${OBJECTS_PATH}/${NON_EXISTENT_ID}`);
    expect(response.status()).toBe(404);
  });

  test('POST /objects creates an object and echoes the submitted payload', async ({ request }) => {
    const payload = {
      name: 'Test Laptop',
      data: {
        year: 2024,
        price: 1499.99,
        'CPU model': 'Intel Core i7',
        'Hard disk size': '512 GB',
      },
    };

    const created = await createObject(request, payload);
    try {
      expect(created.id).toBeTruthy();
      expect(created.name).toBe(payload.name);
      expect(created.data).toMatchObject(payload.data);
    } finally {
      await safeDelete(request, created.id);
    }
  });

  test('DELETE /objects/{id} removes the object and subsequent GET returns 404', async ({
    request,
  }) => {
    const created = await createObject(request, {
      name: 'Object To Delete',
      data: { year: 2023, price: 999.0 },
    });
    expect(created.id).toBeTruthy();

    const deleteResponse = await request.delete(`${OBJECTS_PATH}/${created.id}`);
    expect([200, 204]).toContain(deleteResponse.status());

    const followUp = await request.get(`${OBJECTS_PATH}/${created.id}`);
    expect(followUp.status()).toBe(404);
  });
});
