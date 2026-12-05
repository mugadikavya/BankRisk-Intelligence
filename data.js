
// ============================================
// BANKRISK - TRANSACTION DATA
// ============================================

const channels = [
    "UPI",
    "ATM",
    "Internet Banking",
    "Mobile Banking",
    "Card / POS"
];

const locations = [
    "Hyderabad",
    "Vijayawada",
    "Guntur",
    "Chennai",
    "Bangalore",
    "Mumbai",
    "Pune",
    "Delhi",
    "Kolkata",
    "Visakhapatnam",
    "Tirupati",
    "Nellore"
];

const transactions = [];

let id = 1;

for (let i = 0; i < 500; i++) {

    const channel = channels[i % channels.length];

    // Distribute transactions across all 12 locations
    const location = locations[i % locations.length];

    let failureProbability;

    if (channel === "UPI") {
        failureProbability = 0.08;
    } else if (channel === "ATM") {
        failureProbability = 0.045;
    } else if (channel === "Internet Banking") {
        failureProbability = 0.025;
    } else if (channel === "Mobile Banking") {
        failureProbability = 0.065;
    } else {
        failureProbability = 0.02;
    }

    const pattern = (i * 37 + 17) % 100;

    const status =
        pattern < failureProbability * 100
            ? "FAILED"
            : "SUCCESS";

    const responseTime = status === "FAILED"
        ? Number((3 + ((i * 13) % 25) / 10).toFixed(2))
        : Number((1 + ((i * 7) % 15) / 10).toFixed(2));

    const amount = 500 + ((i * 127) % 19500);

    transactions.push({
        id: id++,
        channel,
        location,
        amount,
        status,
        responseTime,
        timestamp: new Date(
            Date.now() - (500 - i) * 60000
        ).toISOString()
    });
}

module.exports = {
    transactions
};
