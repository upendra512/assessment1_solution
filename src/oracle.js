const { ethers } = require('ethers');

function priceFromAnswer(answer, decimals) {
    const price = Number(ethers.formatUnits(answer, decimals));
    if (!Number.isFinite(price) || price <= 0) {
        throw new Error('Oracle returned an invalid price');
    }
    return price;
}

module.exports = { priceFromAnswer };
