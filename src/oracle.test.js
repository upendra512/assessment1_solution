const { priceFromAnswer } = require('./oracle');

test('uses the feed-provided decimal precision', () => {
    expect(priceFromAnswer(123456789n, 8)).toBeCloseTo(1.23456789);
    expect(priceFromAnswer(123456789n, 6)).toBeCloseTo(123.456789);
});
