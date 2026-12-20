const { priceFromAnswer } = require('./oracle');

test('uses the feed-provided decimal precision', () => {
    expect(priceFromAnswer(123456789n, 8)).toBeCloseTo(1.23456789);
    expect(priceFromAnswer(123456789n, 6)).toBeCloseTo(123.456789);
});

test.each([0n, -1n])('rejects a non-positive oracle answer (%s)', (answer) => {
    expect(() => priceFromAnswer(answer, 8)).toThrow('invalid price');
});
