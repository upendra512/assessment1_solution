process.env.RPC_URL = 'http://127.0.0.1:8545';

describe('application module', () => {
    test('can be imported without opening a listening socket', () => {
        const app = require('./index');
        expect(typeof app.listen).toBe('function');
        expect(app._handle).toBeUndefined();
    });
});
