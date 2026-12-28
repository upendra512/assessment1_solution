const {
    priceFromAnswer,
    timestampFromSeconds,
    validateFreshness,
    validateRpcUrl,
    validateRound,
} = require('./oracle');

test('uses the feed-provided decimal precision', () => {
    expect(priceFromAnswer(123456789n, 8)).toBeCloseTo(1.23456789);
    expect(priceFromAnswer(123456789n, 6)).toBeCloseTo(123.456789);
});

test.each([0n, -1n])('rejects a non-positive oracle answer (%s)', (answer) => {
    expect(() => priceFromAnswer(answer, 8)).toThrow('invalid price');
});

test.each([-1, 256, 1.5, 'eight'])('rejects invalid oracle decimals (%s)', (decimals) => {
    expect(() => priceFromAnswer(123n, decimals)).toThrow('invalid decimals');
});

test('accepts only valid HTTP RPC endpoints', () => {
    expect(validateRpcUrl(' https://rpc.example/v1 ')).toBe('https://rpc.example/v1');
    for (const value of ['', 'not a url', 'file:///tmp/socket', 'https://user:secret@rpc.example']) {
        expect(() => validateRpcUrl(value)).toThrow(/RPC_URL/);
    }
});

test('rejects incomplete or superseded oracle rounds', () => {
    expect(validateRound({ roundId: 10n, answeredInRound: 10n, startedAt: 1n, updatedAt: 2n }).roundId).toBe(10n);
    for (const round of [
        { roundId: 0n, answeredInRound: 0n, startedAt: 1n, updatedAt: 1n },
        { roundId: 10n, answeredInRound: 9n, startedAt: 1n, updatedAt: 1n },
        { roundId: 10n, answeredInRound: 10n, startedAt: 0n, updatedAt: 1n },
        { roundId: 10n, answeredInRound: 10n, startedAt: 2n, updatedAt: 1n },
    ]) {
        expect(() => validateRound(round)).toThrow('incomplete round');
    }
});

test('formats oracle timestamps as stable UTC values', () => {
    expect(timestampFromSeconds(1_700_000_000n)).toBe('2023-11-14T22:13:20.000Z');
    expect(() => timestampFromSeconds(0n)).toThrow('invalid timestamp');
    expect(() => timestampFromSeconds(8_640_000_000_001n)).toThrow('invalid timestamp');
});

test('rejects stale and future oracle updates', () => {
    expect(() => validateFreshness(9_500n, 10_000, 600)).not.toThrow();
    expect(() => validateFreshness(9_000n, 10_000, 600)).toThrow('stale timestamp');
    expect(() => validateFreshness(10_001n, 10_000, 600)).toThrow('stale timestamp');
});
