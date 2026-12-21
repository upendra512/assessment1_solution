function parsePort(value, fallback = 3001) {
    const candidate = value === undefined || value === '' ? fallback : value;
    const text = String(candidate);
    if (!/^\d+$/.test(text)) {
        throw new Error('PORT must be an integer between 1 and 65535');
    }
    const port = Number(text);
    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT must be an integer between 1 and 65535');
    }
    return port;
}

module.exports = { parsePort };
