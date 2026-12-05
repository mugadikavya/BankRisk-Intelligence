
// ============================================
// BANKRISK - RISK ENGINE
// ============================================

// CHANNEL RISK CALCULATION
function calculateRisk(channel) {
    const total = channel.transactions || 0;
    const failures = channel.failures || 0;

    const failureRate = total > 0
        ? (failures / total) * 100
        : 0;

    const averageResponseTime = channel.averageResponseTime || 0;

    let riskScore = 0;

    if (failureRate >= 40) riskScore += 50;
    else if (failureRate >= 20) riskScore += 35;
    else if (failureRate >= 10) riskScore += 20;
    else riskScore += 5;

    if (averageResponseTime >= 5) riskScore += 30;
    else if (averageResponseTime >= 3) riskScore += 20;
    else if (averageResponseTime >= 2) riskScore += 10;

    if (failures >= 4) riskScore += 20;
    else if (failures >= 2) riskScore += 10;

    let risk = "NORMAL";

    if (riskScore >= 70) risk = "HIGH";
    else if (riskScore >= 40) risk = "MEDIUM";

    return {
        channel: channel.channel,
        transactions: total,
        failures,
        failureRate: Number(failureRate.toFixed(2)),
        averageResponseTime: Number(averageResponseTime.toFixed(2)),
        riskScore,
        risk,
        affectedLocations: channel.affectedLocations || []
    };
}

// CHANNEL ANALYSIS
function analyzeChannels(transactions, channelList) {
    return channelList.map(channelName => {
        const channelTransactions = transactions.filter(
            item => item.channel === channelName
        );

        const failures = channelTransactions.filter(
            item => item.status === "FAILED"
        ).length;

        const averageResponseTime = channelTransactions.length > 0
            ? channelTransactions.reduce(
                (sum, item) => sum + Number(item.responseTime || 0), 0
            ) / channelTransactions.length
            : 0;

        const affectedLocations = [
            ...new Set(
                channelTransactions
                    .filter(item => item.status === "FAILED")
                    .map(item => item.location)
            )
        ];

        return calculateRisk({
            channel: channelName,
            transactions: channelTransactions.length,
            failures,
            averageResponseTime,
            affectedLocations
        });
    });
}

// LOCATION-WISE RISK ANALYSIS
function analyzeLocations(transactions) {
    const locations = [
        ...new Set(transactions.map(item => item.location))
    ];

    return locations.map(locationName => {
        const locationTransactions = transactions.filter(
            item => item.location === locationName
        );

        const totalTransactions = locationTransactions.length;

        const failures = locationTransactions.filter(
            item => item.status === "FAILED"
        ).length;

        const failureRate = totalTransactions > 0
            ? (failures / totalTransactions) * 100
            : 0;

        const averageResponseTime = totalTransactions > 0
            ? locationTransactions.reduce(
                (sum, item) => sum + Number(item.responseTime || 0), 0
            ) / totalTransactions
            : 0;

        let riskScore = 0;

        if (failureRate >= 20) riskScore += 50;
        else if (failureRate >= 10) riskScore += 35;
        else if (failureRate >= 5) riskScore += 20;
        else riskScore += 5;

        if (averageResponseTime >= 4) riskScore += 30;
        else if (averageResponseTime >= 2.5) riskScore += 15;

        if (failures >= 5) riskScore += 20;
        else if (failures >= 2) riskScore += 10;

        // DEMO LOCATION RISK THRESHOLDS
        let risk = "NORMAL";

        if (riskScore >= 35) {
            risk = "HIGH";
        } else if (riskScore >= 20) {
            risk = "MEDIUM";
        }

        return {
            location: locationName,
            totalTransactions,
            failures,
            failureRate: Number(failureRate.toFixed(2)),
            averageResponseTime: Number(averageResponseTime.toFixed(2)),
            riskScore,
            risk
        };
    }).sort((a, b) => b.riskScore - a.riskScore);
}

// MANAGER ALERT GENERATION
function generateManagerAlerts(transactions) {
    const locations = analyzeLocations(transactions);

    const riskyLocations = locations.filter(
        location =>
            location.risk === "HIGH" ||
            location.risk === "MEDIUM"
    );

    return riskyLocations.map((location, index) => ({
        alertId: `ALERT-${String(index + 1).padStart(3, "0")}`,
        location: location.location,
        severity: location.risk,
        riskScore: location.riskScore,
        failureRate: location.failureRate,
        failures: location.failures,
        totalTransactions: location.totalTransactions,
        message: `${location.risk} risk detected in ${location.location}. Manager attention required.`,
        status: "ACTIVE",
        detectedAt: new Date().toISOString()
    }));
}

// EXPORT FUNCTIONS
module.exports = {
    calculateRisk,
    analyzeChannels,
    analyzeLocations,
    generateManagerAlerts
};
