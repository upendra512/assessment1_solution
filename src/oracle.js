const { ethers } = require('ethers');

function priceFromAnswer(answer, decimals) {
    const precision = Number(decimals);
    if (!Number.isInteger(precision) || precision < 0 || precision > 255) {
        throw new Error('Oracle returned invalid decimals');
    }
    const price = Number(ethers.formatUnits(answer, precision));
    if (!Number.isFinite(price) || price <= 0) {
        throw new Error('Oracle returned an invalid price');
    }
    return price;
}

function validateRpcUrl(value) {
    if (typeof value !== 'string' || !value.trim()) {
        throw new Error('Set RPC_URL in the environment or the project .env file');
    }
    let parsed;
    try {
        parsed = new URL(value.trim());
    } catch {
        throw new Error('RPC_URL must be a valid HTTP or HTTPS URL');
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('RPC_URL must use HTTP or HTTPS');
    }
    if (parsed.username || parsed.password) {
        throw new Error('RPC_URL must not contain embedded credentials');
    }
    return parsed.toString();
}

function validateRound(round) {
    const roundId = BigInt(round.roundId);
    const answeredInRound = BigInt(round.answeredInRound);
    const startedAt = BigInt(round.startedAt);
    const updatedAt = BigInt(round.updatedAt);
    if (
        roundId <= 0n ||
        answeredInRound < roundId ||
        startedAt <= 0n ||
        updatedAt < startedAt
    ) {
        throw new Error('Oracle returned an incomplete round');
    }
    return round;
}

function timestampFromSeconds(value) {
    const seconds = BigInt(value);
    if (seconds <= 0n || seconds > 8_640_000_000_000n) {
        throw new Error('Oracle returned an invalid timestamp');
    }
    return new Date(Number(seconds) * 1000).toISOString();
}

function validateFreshness(updatedAt, nowSeconds = Math.floor(Date.now() / 1000), maxAgeSeconds = 3600) {
    const updated = Number(updatedAt);
    if (!Number.isSafeInteger(updated) || updated > nowSeconds || nowSeconds - updated > maxAgeSeconds) {
        throw new Error('Oracle returned a stale timestamp');
    }
}

module.exports = {
    priceFromAnswer,
    timestampFromSeconds,
    validateFreshness,
    validateRpcUrl,
    validateRound,
};
