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

function withTimeout(promise, timeoutMs) {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
        throw new Error('timeout must be a positive integer');
    }
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Oracle request timed out')), timeoutMs);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

module.exports = { parsePort, withTimeout };
