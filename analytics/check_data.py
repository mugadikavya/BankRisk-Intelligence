import pandas as pd

# Load banking transaction data
df = pd.read_csv("data/transactions.csv")

print("\n===== DATASET INFORMATION =====")

print("Total transactions:", len(df))
print("Total columns:", len(df.columns))

print("\nColumns:")
print(df.columns.tolist())

print("\n===== FIRST 5 TRANSACTIONS =====")
print(df.head())

print("\n===== CHANNEL DISTRIBUTION =====")
print(df["channel"].value_counts())

print("\n===== TRANSACTION STATUS =====")
print(df["status"].value_counts())

print("\n===== AVERAGE RESPONSE TIME =====")
print(df["response_time"].mean())

print("\n===== AVERAGE TRANSACTION AMOUNT =====")
print(df["amount"].mean())