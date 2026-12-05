
// ============================================
// BANKRISK - BACKEND SERVER
// ============================================

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

const { transactions } = require("./data");

const {
    analyzeChannels,
    analyzeLocations,
    generateManagerAlerts
} = require("./riskengine");

const app = express();

app.use(cors());
app.use(express.json());

const channelList = [
    "UPI",
    "ATM",
    "Internet Banking",
    "Mobile Banking",
    "Card / POS"
];

// HOME
app.get("/", (req, res) => {
    res.json({
        message: "BankRisk Backend is running",
        status: "OK",
        transactions: transactions.length
    });
});

// CHANNELS
app.get("/api/channels", (req, res) => {
    res.json(analyzeChannels(transactions, channelList));
});

// TRANSACTIONS
app.get("/api/transactions", (req, res) => {
    res.json(transactions);
});

// ML RESULTS
app.get("/api/ml-results", (req, res) => {
    const filePath = path.join(__dirname, "../data/ml_results.csv");

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({
            success: false,
            message: "ML results file not found. Run anomaly_detection.py first."
        });
    }

    const results = [];

    fs.createReadStream(filePath)
        .pipe(csv())
        .on("data", row => results.push(row))
        .on("end", () => {
            const normalCount = results.filter(
                row => row.ml_status === "Normal"
            ).length;

            const unusualCount = results.filter(
                row => row.ml_status === "Unusual Activity"
            ).length;

            res.json({
                success: true,
                totalTransactions: results.length,
                normalTransactions: normalCount,
                unusualTransactions: unusualCount,
                results
            });
        })
        .on("error", error => {
            res.status(500).json({
                success: false,
                message: error.message
            });
        });
});

// INCIDENTS
app.get("/api/incidents", (req, res) => {
    const channelResults = analyzeChannels(transactions, channelList);

    const incidents = channelResults
        .filter(channel => channel.risk !== "NORMAL")
        .sort((a, b) => b.riskScore - a.riskScore)
        .map((channel, index) => ({
            incidentId: `INC-${String(index + 1).padStart(3, "0")}`,
            channel: channel.channel,
            severity: channel.risk,
            riskScore: channel.riskScore,
            failureRate: channel.failureRate,
            failures: channel.failures,
            detectedAt: new Date().toISOString(),
            affectedLocations: channel.affectedLocations,
            status: "ACTIVE"
        }));

    res.json(incidents);
});

// LOCATION-WISE RISK
app.get("/api/location-risk", (req, res) => {
    res.json(analyzeLocations(transactions));
});

// MANAGER ALERTS
app.get("/api/manager-alerts", (req, res) => {
    const alerts = generateManagerAlerts(transactions);

    res.json({
        success: true,
        totalAlerts: alerts.length,
        alerts
    });
});

// REPORT
app.get("/api/report", (req, res) => {
    const results = analyzeChannels(transactions, channelList);

    const totalTransactions = transactions.length;

    const totalFailures = transactions.filter(
        transaction => transaction.status === "FAILED"
    ).length;

    const normalChannels = results.filter(
        channel => channel.risk === "NORMAL"
    ).length;

    const attentionChannels = results.filter(
        channel => channel.risk !== "NORMAL"
    ).length;

    const highestRiskChannel = [...results].sort(
        (a, b) => b.riskScore - a.riskScore
    )[0];

    res.json({
        totalTransactions,
        totalFailures,
        overallFailureRate: totalTransactions > 0
            ? Number((totalFailures / totalTransactions * 100).toFixed(2))
            : 0,
        normalChannels,
        attentionChannels,
        highestRiskChannel,
        channels: results
    });
});

// ROUTE DIAGNOSTIC
const routeStack = app._router?.stack || app.router?.stack || [];

console.log(
    "REGISTERED ROUTES:",
    routeStack
        .filter(layer => layer.route)
        .map(layer => layer.route.path)
);

// START SERVER
const PORT = 5000;

app.listen(PORT, () => {
    console.log(`BankRisk server running on port ${PORT}`);
});
