import pandas as pd

df = pd.read_csv("data/transactions_incident.csv")

# UPI transactions
upi = df[df["channel"] == "UPI"]

total_upi = len(upi)

failed_upi = len(
    upi[upi["status"] == "FAILED"]
)

failure_rate = (
    failed_upi / total_upi
) * 100

avg_response_time = upi["response_time"].mean()

# Risk components
failure_score = min(failure_rate * 4, 50)

response_score = min(
    avg_response_time * 5,
    30
)

risk_score = failure_score + response_score

# Risk level
if risk_score >= 75:
    risk_level = "CRITICAL"
elif risk_score >= 50:
    risk_level = "HIGH"
elif risk_score >= 25:
    risk_level = "MEDIUM"
else:
    risk_level = "LOW"

print("======================================")
print("UPI RISK INTELLIGENCE")
print("======================================")

print("UPI Transactions:", total_upi)
print("Failed Transactions:", failed_upi)

print(
    "Failure Rate:",
    round(failure_rate, 2),
    "%"
)

print(
    "Average Response Time:",
    round(avg_response_time, 2),
    "seconds"
)

print(
    "Risk Score:",
    round(risk_score, 2),
    "/ 100"
)

print("Risk Level:", risk_level)