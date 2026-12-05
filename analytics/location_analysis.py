import pandas as pd

df = pd.read_csv(
    "data/transactions_incident.csv"
)

# UPI transactions
upi = df[df["channel"] == "UPI"]

# Location statistics
location = (
    upi.groupby("location")
    .agg(
        total_transactions=("transaction_id", "count"),
        failed_transactions=("status", lambda x:
                             (x == "FAILED").sum()),
        average_response_time=("response_time", "mean")
    )
)

# Failure rate
location["failure_rate"] = (
    location["failed_transactions"]
    / location["total_transactions"]
) * 100

location = location.sort_values(
    "failure_rate",
    ascending=False
)

print("======================================")
print("LOCATION-WISE UPI RISK")
print("======================================")

print(location)

highest_location = location.index[0]

print(
    "\nHighest Risk Location:",
    highest_location
)

print(
    "Failure Rate:",
    round(
        location.iloc[0]["failure_rate"],
        2
    ),
    "%"
)