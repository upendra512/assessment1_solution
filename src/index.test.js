process.env.RPC_URL = 'http://127.0.0.1:8545';

jest.mock('ethers', () => ({
    ethers: {
        Contract: jest.fn(),
        JsonRpcProvider: jest.fn(),
        formatUnits: jest.fn(),
    },
}));

const request = require('supertest');
const { ethers } = require('ethers');
const app = require('./index');
const itemsRouter = require('./routes/items');
const statsRouter = require('./routes/stats');

describe('application module', () => {
    test('can be imported without opening a listening socket', () => {
        expect(typeof app.listen).toBe('function');
        expect(app._handle).toBeUndefined();
    });

    test('does not expose provider errors to API clients', async () => {
        ethers.Contract.mockImplementation(() => ({
            latestRoundData: () => Promise.reject(new Error('secret RPC details')),
            decimals: () => Promise.resolve(8),
        }));
        const logged = jest.spyOn(console, 'error').mockImplementation(() => {});

        const response = await request(app).get('/api/UpendraSinghApiTest');

        expect(response.status).toBe(500);
        expect(response.headers['cache-control']).toBe('no-store');
        expect(response.body).toEqual({
            success: false,
            error: 'Unable to fetch oracle data',
        });
        expect(JSON.stringify(response.body)).not.toContain('secret RPC details');
        logged.mockRestore();
    });

    test('serves the item catalog and aggregate stats', async () => {
        const items = await request(app).get('/api/items');
        expect(items.status).toBe(200);
        expect(items.body).toHaveLength(5);
        const stats = await request(app).get('/api/stats');
        expect(stats.status).toBe(200);
        expect(stats.body).toEqual({
            total: 5,
            averagePrice: 1179,
            minPrice: 399,
            maxPrice: 2499,
            categories: { Electronics: 3, Furniture: 2 },
        });
    });

    test('rejects malformed catalog limits', async () => {
        const response = await request(app).get('/api/items?limit=2.5');
        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'limit must be a non-negative integer' });
    });

    test('supports validated catalog offsets', async () => {
        const response = await request(app).get('/api/items?offset=2&limit=2');
        expect(response.status).toBe(200);
        expect(response.body.map((item) => item.id)).toEqual([3, 4]);
        const invalid = await request(app).get('/api/items?offset=-1');
        expect(invalid.status).toBe(400);
        expect(invalid.body).toEqual({ error: 'offset must be a non-negative integer' });
    });

    test('filters catalog items by normalized category', async () => {
        const response = await request(app).get('/api/items?category=%20furniture%20');
        expect(response.status).toBe(200);
        expect(response.body.map((item) => item.name)).toEqual([
            'Ergonomic Chair',
            'Standing Desk',
        ]);
    });

    test('supports explicit catalog price ordering', async () => {
        const response = await request(app).get('/api/items?sort=price_asc');
        expect(response.status).toBe(200);
        expect(response.body.map((item) => item.price)).toEqual([399, 799, 999, 1199, 2499]);
        const invalid = await request(app).get('/api/items?sort=popular');
        expect(invalid.status).toBe(400);
        expect(invalid.body).toEqual({ error: 'sort must be price_asc or price_desc' });
        expect(itemsRouter.sortByPrice([
            { id: 2, price: 10 }, { id: 1, price: 10 },
        ], 'price_asc').map((item) => item.id)).toEqual([1, 2]);
    });

    test('rejects incomplete catalog items', async () => {
        const response = await request(app)
            .post('/api/items')
            .send({ name: 'Missing price', category: 'Test' });
        expect(response.status).toBe(400);
        expect(response.body).toEqual({
            error: 'name, category, and a non-negative numeric price are required',
        });
    });

    test('normalizes catalog item text before persistence', () => {
        expect(itemsRouter.normalizeItemInput({
            name: '  Lamp  ', category: '  Home  ', price: 12,
        })).toEqual({ name: 'Lamp', category: 'Home', price: 12 });
    });

    test('allocates the next stable catalog identifier', () => {
        expect(itemsRouter.nextItemId([{ id: 4 }, { id: 9 }, { id: 'bad' }])).toBe(10);
    });

    test('calculates finite stats for empty and numeric catalogs', () => {
        expect(statsRouter.calculateStats([])).toEqual({
            total: 0, averagePrice: 0, minPrice: 0, maxPrice: 0, categories: {},
        });
        expect(statsRouter.calculateStats([{ price: 10 }, { price: '20' }]))
            .toEqual({
                total: 2, averagePrice: 15, minPrice: 10, maxPrice: 20,
                categories: {},
            });
    });

    test('rejects malformed catalog identifiers', async () => {
        const response = await request(app).get('/api/items/2abc');
        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'id must be a non-negative integer' });
        expect(itemsRouter.parseItemId('007')).toBe(7);
    });

    test('loads the catalog as a validated array', () => {
        expect(Array.isArray(itemsRouter.readData())).toBe(true);
        expect(() => itemsRouter.validateItem({ id: 1, name: '', category: 'Test', price: 1 }))
            .toThrow('Catalog contains an invalid item');
    });

    test('trims catalog search terms', async () => {
        const response = await request(app).get('/api/items?q=%20chair%20');
        expect(response.status).toBe(200);
        expect(response.body.map((item) => item.name)).toEqual(['Ergonomic Chair']);
        const category = await request(app).get('/api/items?q=electronics');
        expect(category.status).toBe(200);
        expect(category.body).toHaveLength(3);
    });

    test('rejects non-array statistics input', () => {
        expect(() => statsRouter.calculateStats(null)).toThrow('Catalog data must be an array');
        expect(() => statsRouter.parseStatsPayload('{bad json')).toThrow(SyntaxError);
    });
});
