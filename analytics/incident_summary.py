import pandas as pd

df = pd.read_csv(
    "data/transactions_incident.csv"
)

df["timestamp"] = pd.to_datetime(
    df["timestamp"]
)

# -------------------------
# UPI analysis
# -------------------------

upi = df[df["channel"] == "UPI"]

total_upi = len(upi)

failed_upi = len(
    upi[upi["status"] == "FAILED"]
)

failure_rate = (
    failed_upi / total_upi
) * 100

avg_response = upi["response_time"].mean()

# -------------------------
# Location analysis
# -------------------------

location = (
    upi.groupby("location")
    .agg(
        total=("transaction_id", "count"),
        failed=("status", lambda x:
                (x == "FAILED").sum())
    )
)

location["failure_rate"] = (
    location["failed"]
    / location["total"]
) * 100

highest_location = (
    location["failure_rate"]
    .idxmax()
)

highest_location_rate = (
    location.loc[
        highest_location,
        "failure_rate"
    ]
)

# -------------------------
# Risk calculation
# -------------------------

failure_score = min(
    failure_rate * 4,
    50
)

response_score = min(
    avg_response * 5,
    30
)

risk_score = (
    failure_score +
    response_score
)

if risk_score >= 75:
    risk_level = "CRITICAL"
elif risk_score >= 50:
    risk_level = "HIGH"
elif risk_score >= 25:
    risk_level = "MEDIUM"
else:
    risk_level = "LOW"

# -------------------------
# Incident summary
# -------------------------

print("\n")
print("🚨 BANKING INCIDENT ALERT")
print("=" * 45)

print("Channel          : UPI")

print(
    "Failure Rate     :",
    round(failure_rate, 2),
    "%"
)

print(
    "Response Time    :",
    round(avg_response, 2),
    "seconds"
)

print(
    "Highest Risk Area:",
    highest_location
)

print(
    "Location Failure :",
    round(highest_location_rate, 2),
    "%"
)

print(
    "Risk Score       :",
    round(risk_score, 2),
    "/ 100"
)

print(
    "Risk Level       :",
    risk_level
)

print("=" * 45)

if risk_level in ["HIGH", "CRITICAL"]:

    print(
        "ACTION REQUIRED:"
    )

    print(
        "Investigate UPI service/infrastructure "
        "for the affected location and time period."
    )

else:

    print(
        "No immediate action required."
    )