import pandas as pd

# Load incident dataset
df = pd.read_csv("data/transactions_incident.csv")

# Total transactions
total_transactions = len(df)

# Failed transactions
failed_transactions = len(
    df[df["status"] == "FAILED"]
)

# Overall failure rate
failure_rate = (
    failed_transactions / total_transactions
) * 100

print("======================================")
print("BANKING CHANNEL RISK ANALYSIS")
print("======================================")

print("\nTotal Transactions:", total_transactions)

print(
    "Failed Transactions:",
    failed_transactions
)

print(
    "Overall Failure Rate:",
    round(failure_rate, 2),
    "%"
)

# ---------------------------------------
# UPI ANALYSIS
# ---------------------------------------

upi = df[df["channel"] == "UPI"]

upi_total = len(upi)

upi_failed = len(
    upi[upi["status"] == "FAILED"]
)

upi_failure_rate = (
    upi_failed / upi_total
) * 100

upi_response_time = upi["response_time"].mean()

print("\n========== UPI ANALYSIS ==========")

print("UPI Transactions:", upi_total)

print(
    "UPI Failed Transactions:",
    upi_failed
)

print(
    "UPI Failure Rate:",
    round(upi_failure_rate, 2),
    "%"
)

print(
    "Average UPI Response Time:",
    round(upi_response_time, 2),
    "seconds"
)

# ---------------------------------------
# LOCATION ANALYSIS
# ---------------------------------------

print("\n========== LOCATION RISK ==========")

location_analysis = (
    df.groupby("location")
    .agg(
        total_transactions=("transaction_id", "count"),
        failed_transactions=("status", lambda x:
                             (x == "FAILED").sum()),
        average_response_time=("response_time", "mean")
    )
)

location_analysis["failure_rate"] = (
    location_analysis["failed_transactions"]
    / location_analysis["total_transactions"]
) * 100

location_analysis = location_analysis.sort_values(
    by="failure_rate",
    ascending=False
)

print(location_analysis)

# ---------------------------------------
# HIGHEST RISK LOCATION
# ---------------------------------------

highest_risk_location = (
    location_analysis.index[0]
)

highest_failure_rate = (
    location_analysis.iloc[0]["failure_rate"]
)

print("\n======================================")
print("HIGHEST RISK LOCATION")
print("======================================")

print(
    "Location:",
    highest_risk_location
)

print(
    "Failure Rate:",
    round(highest_failure_rate, 2),
    "%"
)