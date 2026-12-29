
require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const { ethers } = require('ethers');
const {
    priceFromAnswer,
    timestampFromSeconds,
    validateFreshness,
    validateRpcUrl,
    validateRound,
} = require('./oracle');
const { parsePort, withTimeout } = require('./runtime');
const itemsRouter = require('./routes/items');
const statsRouter = require('./routes/stats');


const app = express();
// Use PORT from .env or default to 3001
const PORT = parsePort(process.env.PORT);

// --- Middleware ---
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use('/api/items', itemsRouter);
app.use('/api/stats', statsRouter);

// --- Smart Contract Configuration ---
const rpcUrl = validateRpcUrl(process.env.RPC_URL);
const provider = new ethers.JsonRpcProvider(rpcUrl);


// Chainlink ETH/USD Price Feed Address
const contractAddress = "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419";
const abi = [
    "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
    "function decimals() view returns (uint8)"
];

/**
 * @route    GET /api/UpendraSinghApiTest
 * @desc     Assessment Task: Fetch ETH price from Smart Contract
 * @author   Upendra Singh
 */
app.get('/api/UpendraSinghApiTest', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const contract = new ethers.Contract(contractAddress, abi, provider);
        const [data, decimals] = await withTimeout(Promise.all([
            contract.latestRoundData(),
            contract.decimals(),
        ]), 10_000);
        
        validateRound(data);
        validateFreshness(data.updatedAt);
        const ethPrice = priceFromAnswer(data.answer, decimals);
        const lastUpdated = timestampFromSeconds(data.updatedAt);

        // TASK REQUIREMENT: Print to console
        console.log("\n--- Assessment Output ---");
        console.log(`Contract: ${contractAddress}`);
        console.log(`Fetched ETH Price: $${ethPrice.toFixed(2)}`);
        console.log(`Timestamp: ${lastUpdated}`);
        console.log("-------------------------\n");

        res.json({
            success: true,
            endpoint: "UpendraSinghApiTest",
            blockchainData: {
                asset: "ETH/USD",
                price: ethPrice.toFixed(2),
                updatedAt: lastUpdated
            }
        });
  } catch (error) {
    console.error("❌ Full Error:", error); // This shows the detail in your terminal
    res.status(500).json({ 
        success: false, 
        error: "Unable to fetch oracle data"
    });
}
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        console.log(`Run your test at: http://localhost:${PORT}/api/UpendraSinghApiTest`);
    });
}

module.exports = app;
