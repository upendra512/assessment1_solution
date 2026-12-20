const { ethers } = require('ethers');

function priceFromAnswer(answer, decimals) {
    return Number(ethers.formatUnits(answer, decimals));
}

module.exports = { priceFromAnswer };
