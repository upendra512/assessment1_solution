const { parsePort, withTimeout } = require('./runtime');

test('parses valid ports and supplies the documented default', () => {
    expect(parsePort(undefined)).toBe(3001);
    expect(parsePort('8080')).toBe(8080);
});

test.each(['0', '65536', '3001.5', 'abc', -1])('rejects invalid PORT value %s', (value) => {
    expect(() => parsePort(value)).toThrow('PORT must be an integer');
});

test('bounds unresolved oracle requests', async () => {
    await expect(withTimeout(new Promise(() => {}), 5)).rejects.toThrow('timed out');
    await expect(withTimeout(Promise.resolve('ok'), 100)).resolves.toBe('ok');
    expect(() => withTimeout(Promise.resolve(), 0)).toThrow('positive integer');
});
