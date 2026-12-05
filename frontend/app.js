
// ============================================
// BANKRISK INTELLIGENCE - FRONTEND
// ============================================

const API_URL = "http://localhost:5000";

const channelInfo = {
    "UPI": { icon: "◉", name: "UPI Payments" },
    "ATM": { icon: "▣", name: "ATM Services" },
    "Internet Banking": { icon: "◎", name: "Internet Banking" },
    "Mobile Banking": { icon: "▤", name: "Mobile Banking" },
    "Card / POS": { icon: "▰", name: "Card / POS" }
};

let channels = {};
let transactions = [];
let incidents = [];
let mlData = null;
let managerAlerts = [];

const dashboardBtn = document.getElementById("dashboardBtn");
const mlAnalysisBtn = document.getElementById("mlAnalysisBtn");
const incidentsBtn = document.getElementById("incidentsBtn");
const reportsBtn = document.getElementById("reportsBtn");
const viewDetailsBtn = document.getElementById("viewDetails");
const backBtn = document.getElementById("backBtn");
const mlBackBtn = document.getElementById("mlBackBtn");
const notificationBtn = document.getElementById("notificationBtn");
const notificationPanel = document.getElementById("notificationPanel");

const details = document.getElementById("details");
const dashboardView = document.getElementById("dashboardView");
const mlAnalysisView = document.getElementById("mlAnalysisView");

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value ?? "-";
}

function currentDateTime() {
    return new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

async function getJSON(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`);

    if (!response.ok) {
        throw new Error(`${endpoint} request failed: ${response.status}`);
    }

    return response.json();
}

// ============================================
// RISK HELPERS
// ============================================

function getHighestRiskChannel() {
    let highest = null;

    for (const channel in channels) {
        if (
            highest === null ||
            Number(channels[channel].riskScore || 0) >
            Number(channels[highest].riskScore || 0)
        ) {
            highest = channel;
        }
    }

    return highest;
}

function getRisk(failure) {
    if (Number(failure) >= 10) return "HIGH RISK";
    if (Number(failure) >= 5) return "MEDIUM RISK";
    return "NORMAL";
}

// ============================================
// LOAD BACKEND DATA
// ============================================

async function loadData() {
    try {
        const [channelData, transactionData, incidentData] =
            await Promise.all([
                getJSON("/api/channels"),
                getJSON("/api/transactions"),
                getJSON("/api/incidents")
            ]);

        transactions = Array.isArray(transactionData)
            ? transactionData : [];

        incidents = Array.isArray(incidentData)
            ? incidentData : [];

        channels = {};

        channelData.forEach(item => {
            const info = channelInfo[item.channel];
            if (!info) return;

            channels[item.channel] = {
                icon: info.icon,
                name: info.name,
                transactions: Number(item.transactions || 0),
                failures: Number(item.failures || 0),
                failure: Number(item.failureRate || 0),
                response: Number(item.averageResponseTime || 0),
                risk: item.risk || getRisk(item.failureRate),
                riskScore: Number(item.riskScore || 0),
                locations: item.affectedLocations || []
            };
        });

        updateDashboard();
        await loadManagerAlerts();

    } catch (error) {
        console.error("Dashboard loading error:", error);
        alert("Unable to connect to backend. Make sure npm start is running on port 5000.");
    }
}

// ============================================
// DASHBOARD
// ============================================

function updateDashboard() {
    const highest = getHighestRiskChannel();
    if (!highest) return;

    const data = channels[highest];

    setText("dashboardChannel", `${data.icon} ${data.name}`);

    setText(
        "dashboardDescription",
        `${data.name} currently has the highest operational risk based on failure rate and response performance.`
    );

    setText(
        "dashboardRisk",
        `${getRisk(data.failure)} • SCORE ${data.riskScore}/100`
    );

    if (viewDetailsBtn) {
        viewDetailsBtn.dataset.channel = highest;
    }

    updateChart();
}

function updateChart() {
    const rows = document.querySelectorAll(".channel-row");
    const highest = getHighestRiskChannel();

    rows.forEach(row => {
        const channel = row.dataset.channelRow;
        const data = channels[channel];

        if (!data) return;

        const percentage = row.querySelector("strong");
        const bar = row.querySelector(".bar");

        if (percentage) percentage.textContent = `${data.failure}%`;

        if (bar) {
            const width = Math.max(5, Math.min(data.failure * 1.5, 100));
            bar.style.width = `${width}%`;
            bar.classList.toggle("high", channel === highest);
        }
    });
}

// ============================================
// ML ANALYSIS
// ============================================

async function loadMLResults() {
    const body = document.getElementById("mlTableBody");

    try {
        const data = await getJSON("/api/ml-results");
        mlData = data;

        setText(
            "mlTotal",
            Number(data.totalTransactions || 0).toLocaleString("en-IN")
        );

        setText(
            "mlNormal",
            Number(data.normalTransactions || 0).toLocaleString("en-IN")
        );

        setText(
            "mlUnusual",
            Number(data.unusualTransactions || 0).toLocaleString("en-IN")
        );

        displayMLTable(Array.isArray(data.results) ? data.results : []);

    } catch (error) {
        console.error("ML results loading error:", error);

        setText("mlTotal", "Unavailable");
        setText("mlNormal", "Unavailable");
        setText("mlUnusual", "Unavailable");

        if (body) {
            body.innerHTML = `
                <tr>
                    <td class="empty-row">
                        Could not load ML results. Check backend.
                    </td>
                </tr>`;
        }
    }
}

// ============================================
// DISPLAY UNUSUAL TRANSACTIONS
// ============================================

function displayMLTable(results) {
    const head = document.getElementById("mlTableHead");
    const body = document.getElementById("mlTableBody");

    if (!head || !body) return;

    head.innerHTML = "";
    body.innerHTML = "";

    if (!results.length) {
        body.innerHTML = `
            <tr>
                <td class="empty-row">
                    No ML result records available.
                </td>
            </tr>`;
        return;
    }

    // IMPORTANT:
    // "status" means SUCCESS / FAILED.
    // "ml_status" means Normal / Unusual.
    // So we must filter using ml_status and ml_prediction.

    const unusualResults = results.filter(row => {
        const mlStatus = String(row.ml_status || "").toLowerCase().trim();
        const prediction = String(row.ml_prediction || "").trim();

        return (
            mlStatus.includes("unusual") ||
            mlStatus.includes("anomaly") ||
            prediction === "-1"
        );
    });

    console.log("Total ML records:", results.length);
    console.log("Unusual ML records:", unusualResults.length);

    if (!unusualResults.length) {
        body.innerHTML = `
            <tr>
                <td class="empty-row">
                    No unusual transaction records found.
                    Check ml_status and ml_prediction in backend data.
                </td>
            </tr>`;
        return;
    }

    // Display useful transaction details.
    const columns = [
        "transaction_id",
        "customer_id",
        "timestamp",
        "amount",
        "status",
        "response_time",
        "location",
        "anomaly_reason",
        "ml_status"
    ];

    const headerRow = document.createElement("tr");

    columns.forEach(key => {
        const th = document.createElement("th");
        th.textContent = key.replaceAll("_", " ").toUpperCase();
        headerRow.appendChild(th);
    });

    head.appendChild(headerRow);

    // Display ALL unusual transactions, not only the first 20.
    unusualResults.forEach(row => {
        const tr = document.createElement("tr");

        columns.forEach(key => {
            const td = document.createElement("td");
            td.textContent = row[key] ?? "-";

            if (key === "ml_status") {
                td.classList.add("status-unusual");
            }

            tr.appendChild(td);
        });

        body.appendChild(tr);
    });
}

// ============================================
// MANAGER ALERTS
// ============================================

async function loadManagerAlerts() {
    try {
        const data = await getJSON("/api/manager-alerts");

        managerAlerts = Array.isArray(data.alerts)
            ? data.alerts : [];

        updateNotificationCount();

        if (
            notificationPanel &&
            !notificationPanel.classList.contains("hidden")
        ) {
            displayManagerAlerts();
        }

    } catch (error) {
        console.error("Manager alerts loading error:", error);
        managerAlerts = [];
        updateNotificationCount();
    }
}

function updateNotificationCount() {
    if (!notificationBtn) return;

    let countBadge = document.getElementById("managerAlertCount");

    if (!countBadge) {
        countBadge = document.createElement("span");
        countBadge.id = "managerAlertCount";
        countBadge.style.cssText = `
            display:inline-flex;
            align-items:center;
            justify-content:center;
            min-width:19px;
            height:19px;
            padding:0 5px;
            margin-left:5px;
            border-radius:50px;
            background:#e53935;
            color:white;
            font-size:11px;
            font-weight:bold;
        `;
        notificationBtn.appendChild(countBadge);
    }

    const count = managerAlerts.filter(
        alert => alert.status === "ACTIVE"
    ).length;

    countBadge.textContent = count;
    countBadge.style.display = count > 0 ? "inline-flex" : "none";
}

function displayManagerAlerts() {
    if (!notificationPanel) return;

    let container = document.getElementById("managerAlertsList");

    if (!container) {
        container = document.createElement("div");
        container.id = "managerAlertsList";
        container.style.cssText = `
            margin-top:15px;
            max-height:350px;
            overflow-y:auto;
        `;
        notificationPanel.appendChild(container);
    }

    container.innerHTML = "";

    const title = document.createElement("h3");
    title.textContent = "Manager Location Alerts";
    container.appendChild(title);

    if (!managerAlerts.length) {
        const empty = document.createElement("p");
        empty.textContent = "No active location risk alerts.";
        container.appendChild(empty);
        return;
    }

    managerAlerts.forEach(alert => {
        const card = document.createElement("div");

        card.style.cssText = `
            padding:12px;
            margin:10px 0;
            border-radius:8px;
            border-left:4px solid ${
                alert.severity === "HIGH" ? "#e53935" : "#f0a020"
            };
            background:rgba(128,128,128,0.10);
        `;

        const location = document.createElement("strong");
        location.textContent = `📍 ${alert.location}`;

        const severity = document.createElement("div");
        severity.textContent = `${alert.severity} RISK`;

        const score = document.createElement("p");
        score.textContent =
            `Risk Score: ${alert.riskScore}/100 | Failure Rate: ${alert.failureRate}%`;

        const failures = document.createElement("p");
        failures.textContent =
            `Failed Transactions: ${alert.failures} / ${alert.totalTransactions}`;

        const message = document.createElement("p");
        message.textContent = alert.message;

        const status = document.createElement("small");
        status.textContent = `Status: ${alert.status}`;

        card.append(location, severity, score, failures, message, status);
        container.appendChild(card);
    });
}

// ============================================
// PAGE NAVIGATION
// ============================================

function removeActive() {
    document.querySelectorAll(".menu").forEach(button => {
        button.classList.remove("active");
    });
}

function hideAllViews() {
    if (dashboardView) dashboardView.classList.add("hidden");
    if (mlAnalysisView) mlAnalysisView.classList.add("hidden");
    if (details) details.classList.add("hidden");
}

function showDashboardView() {
    hideAllViews();

    if (dashboardView) {
        dashboardView.classList.remove("hidden");
    }

    removeActive();

    if (dashboardBtn) dashboardBtn.classList.add("active");

    updateDashboard();
}

function showMLAnalysisView() {
    hideAllViews();

    if (mlAnalysisView) {
        mlAnalysisView.classList.remove("hidden");
    }

    removeActive();

    if (mlAnalysisBtn) mlAnalysisBtn.classList.add("active");

    loadMLResults();
}

function showDetailsView() {
    hideAllViews();

    if (details) {
        details.classList.remove("hidden");
    }
}

// ============================================
// LOCATIONS
// ============================================

function showLocations(locations) {
    const container = document.getElementById("locations");
    if (!container) return;

    container.innerHTML = "";

    if (!Array.isArray(locations) || !locations.length) {
        const span = document.createElement("span");
        span.textContent = "No affected locations identified";
        container.appendChild(span);
        return;
    }

    locations.forEach(location => {
        const span = document.createElement("span");
        span.textContent = location;
        container.appendChild(span);
    });
}

// ============================================
// CHANNEL DETAILS
// ============================================

function openChannel(channelName) {
    const data = channels[channelName];
    if (!data) return;

    showDetailsView();
    removeActive();

    const selected = document.querySelector(
        `.menu[data-channel="${CSS.escape(channelName)}"]`
    );

    if (selected) selected.classList.add("active");

    setText("detailsIcon", data.icon);
    setText("detailsTitle", data.name);
    setText("detailsSubtitle", `${channelName} service health`);
    setText("detailsRisk",
        `${getRisk(data.failure)} • ${data.riskScore}/100`);

    const boxes = document.querySelectorAll(".info-box");

    if (boxes.length >= 3) {
        boxes[0].querySelector("small").textContent = "Transactions";
        boxes[0].querySelector("strong").textContent =
            data.transactions.toLocaleString("en-IN");

        boxes[1].querySelector("small").textContent = "Failure Rate";
        boxes[1].querySelector("strong").textContent = `${data.failure}%`;

        boxes[2].querySelector("small").textContent = "Avg Response Time";
        boxes[2].querySelector("strong").textContent =
            data.response ? `${data.response} sec` : "Not available";
    }

    showLocations(data.locations);

    setText("incidentSummary",
        `${data.name} has a ${data.failure}% failure rate.`);

    setText("customerImpact",
        data.failure >= 10
            ? "Customers may experience failed or delayed transactions."
            : "No significant customer impact has been detected.");

    setText("affectedService", `${data.name} transaction processing`);
}

// ============================================
// INCIDENTS
// ============================================

function showIncidents() {
    const incident = incidents[0];
    const highest = getHighestRiskChannel();

    if (!incident && !highest) return;

    const data = highest ? channels[highest] : {};
    const incidentChannel = incident?.channel || highest;
    const channelData = channels[incidentChannel] || data;

    showDetailsView();
    removeActive();

    if (incidentsBtn) incidentsBtn.classList.add("active");

    setText("detailsIcon", "🚨");
    setText("detailsTitle", incident?.incidentId || "Active Incident");
    setText("detailsSubtitle", `${incidentChannel} requires attention`);

    setText("detailsRisk",
        `${incident?.severity || channelData.risk || "ACTIVE"} • ${incident?.riskScore ?? channelData.riskScore ?? 0}/100`);

    const boxes = document.querySelectorAll(".info-box");

    if (boxes.length >= 3) {
        boxes[0].querySelector("small").textContent = "Detected At";
        boxes[0].querySelector("strong").textContent =
            incident?.detectedAt
                ? new Date(incident.detectedAt).toLocaleString("en-IN")
                : currentDateTime();

        boxes[1].querySelector("small").textContent = "Failure Rate";
        boxes[1].querySelector("strong").textContent =
            `${incident?.failureRate ?? channelData.failure ?? 0}%`;

        boxes[2].querySelector("small").textContent = "Risk Score";
        boxes[2].querySelector("strong").textContent =
            `${incident?.riskScore ?? channelData.riskScore ?? 0}/100`;
    }

    showLocations(
        incident?.affectedLocations || channelData.locations || []
    );

    setText("incidentSummary",
        `${incidentChannel} currently has an active incident.`);

    setText("customerImpact",
        "Customers may experience failed or delayed transactions.");

    setText("affectedService",
        `${incidentChannel} transaction processing`);
}

// ============================================
// REPORTS
// ============================================

async function showReports() {
    try {
        const report = await getJSON("/api/report");

        showDetailsView();
        removeActive();

        if (reportsBtn) reportsBtn.classList.add("active");

        setText("detailsIcon", "▤");
        setText("detailsTitle", "Banking Channel Report");
        setText("detailsSubtitle",
            "Current performance across monitored banking channels");
        setText("detailsRisk", "SYSTEM OVERVIEW");

        const boxes = document.querySelectorAll(".info-box");

        if (boxes.length >= 3) {
            boxes[0].querySelector("small").textContent = "Transactions";
            boxes[0].querySelector("strong").textContent =
                Number(report.totalTransactions || 0).toLocaleString("en-IN");

            boxes[1].querySelector("small").textContent = "Normal Channels";
            boxes[1].querySelector("strong").textContent =
                report.normalChannels ?? "-";

            boxes[2].querySelector("small").textContent = "Needs Attention";
            boxes[2].querySelector("strong").textContent =
                report.attentionChannels ?? "-";
        }

        const locations = document.getElementById("locations");

        if (locations) {
            locations.innerHTML = "";

            (report.channels || []).forEach(channel => {
                const span = document.createElement("span");
                span.textContent =
                    `${channel.channel} — ${channel.failureRate}%`;
                locations.appendChild(span);
            });
        }

        setText("incidentSummary",
            `The system is monitoring ${Number(report.totalTransactions || 0).toLocaleString("en-IN")} transactions.`);

        setText("customerImpact",
            `${report.normalChannels ?? 0} channels are operating normally, while ${report.attentionChannels ?? 0} require attention.`);

        setText("affectedService",
            report.highestRiskChannel
                ? `Highest risk: ${report.highestRiskChannel.channel} — risk score ${report.highestRiskChannel.riskScore}/100`
                : "No highest-risk channel information available");

    } catch (error) {
        console.error("Report loading error:", error);
        alert("Unable to load report. Check backend.");
    }
}

// ============================================
// BUTTON EVENTS
// ============================================

document.querySelectorAll(".menu[data-channel]").forEach(button => {
    button.addEventListener("click", () => {
        openChannel(button.dataset.channel);
    });
});

if (dashboardBtn) {
    dashboardBtn.addEventListener("click", showDashboardView);
}

if (mlAnalysisBtn) {
    mlAnalysisBtn.addEventListener("click", showMLAnalysisView);
}

if (mlBackBtn) {
    mlBackBtn.addEventListener("click", showDashboardView);
}

if (viewDetailsBtn) {
    viewDetailsBtn.addEventListener("click", () => {
        openChannel(viewDetailsBtn.dataset.channel);
    });
}

if (backBtn) {
    backBtn.addEventListener("click", showDashboardView);
}

if (incidentsBtn) {
    incidentsBtn.addEventListener("click", showIncidents);
}

if (reportsBtn) {
    reportsBtn.addEventListener("click", showReports);
}

// ============================================
// NOTIFICATION BELL
// ============================================

if (notificationBtn && notificationPanel) {
    notificationBtn.addEventListener("click", async () => {
        notificationPanel.classList.toggle("hidden");

        if (!notificationPanel.classList.contains("hidden")) {
            await loadManagerAlerts();
            displayManagerAlerts();

            const highest = getHighestRiskChannel();

            if (highest) {
                const data = channels[highest];

                setText("notificationText",
                    `${data.name} has the highest channel risk score of ${data.riskScore}/100 with a ${data.failure}% failure rate.`);
            }

            setText("notificationTime",
                `Updated ${currentDateTime()}`);
        }
    });
}

// ============================================
// INITIALIZE
// ============================================

hideAllViews();

if (dashboardView) {
    dashboardView.classList.remove("hidden");
}

if (dashboardBtn) {
    dashboardBtn.classList.add("active");
}

loadData();
