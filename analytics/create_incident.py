import pandas as pd
import numpy as np

# Load normal transactions
df = pd.read_csv("data/transactions.csv")

# Convert timestamp to datetime
df["timestamp"] = pd.to_datetime(df["timestamp"])

# Create incident columns
df["incident"] = "NORMAL"
df["anomaly_reason"] = ""

# Select UPI transactions
upi_index = df[df["channel"] == "UPI"].index

# Select 500 UPI transactions for our simulated incident
incident_index = np.random.choice(
    upi_index,
    size=min(500, len(upi_index)),
    replace=False
)

# Create incident conditions
df.loc[incident_index, "status"] = "FAILED"

# Make response time much higher
df.loc[incident_index, "response_time"] = np.round(
    np.random.uniform(6.0, 12.0, len(incident_index)),
    2
)

# Concentrate the incident in two locations
locations = np.random.choice(
    ["Hyderabad", "Bangalore"],
    size=len(incident_index)
)

df.loc[incident_index, "location"] = locations

# Mark these transactions as anomalous
df.loc[incident_index, "incident"] = "UPI_FAILURE_SPIKE"

df.loc[
    incident_index,
    "anomaly_reason"
] = "High UPI failure rate and increased response time"

# Save new dataset
df.to_csv(
    "data/transactions_incident.csv",
    index=False
)

print("======================================")
print("UPI INCIDENT CREATED SUCCESSFULLY")
print("======================================")

print("Total transactions:", len(df))

print(
    "Incident transactions:",
    len(incident_index)
)

print("\nIncident channel:")
print(df.loc[incident_index, "channel"].value_counts())

print("\nIncident locations:")
print(df.loc[incident_index, "location"].value_counts())

print("\nIncident status:")
print(df.loc[incident_index, "status"].value_counts())

print("\nAverage incident response time:")
print(
    round(
        df.loc[incident_index, "response_time"].mean(),
        2
    ),
    "seconds"
)

print("\nFile saved:")
print("data/transactions_incident.csv")