import pandas as pd

df = pd.read_csv(
    "data/transactions_incident.csv"
)

df["timestamp"] = pd.to_datetime(
    df["timestamp"]
)

# Create hour column
df["hour"] = df["timestamp"].dt.hour

# UPI only
upi = df[df["channel"] == "UPI"]

# Hour-wise transaction statistics
hourly = (
    upi.groupby("hour")
    .agg(
        total_transactions=("transaction_id", "count"),
        failed_transactions=("status", lambda x:
                             (x == "FAILED").sum()),
        average_response_time=("response_time", "mean")
    )
)

# Calculate failure rate
hourly["failure_rate"] = (
    hourly["failed_transactions"]
    / hourly["total_transactions"]
) * 100

hourly = hourly.sort_values(
    "failure_rate",
    ascending=False
)

print("======================================")
print("TIME-WISE UPI RISK ANALYSIS")
print("======================================")

print(hourly)

# Highest risk hour
highest_hour = hourly.index[0]

print("\nHighest Risk Hour:", highest_hour)

print(
    "Failure Rate:",
    round(
        hourly.iloc[0]["failure_rate"],
        2
    ),
    "%"
)