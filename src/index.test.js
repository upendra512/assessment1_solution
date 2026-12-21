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
});
