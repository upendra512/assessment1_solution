const { ethers } = require('ethers');

function priceFromAnswer(answer, decimals) {
    const price = Number(ethers.formatUnits(answer, decimals));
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
    return parsed.toString();
}

module.exports = { priceFromAnswer, validateRpcUrl };
