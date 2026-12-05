import pandas as pd
import numpy as np
from faker import Faker
import random

fake = Faker()

# Number of transactions
NUM_TRANSACTIONS = 10000

# Banking channels
channels = [
    "UPI",
    "ATM",
    "Mobile Banking",
    "Internet Banking",
    "Card"
]

# Indian cities
cities = [
    "Hyderabad",
    "Bangalore",
    "Chennai",
    "Mumbai",
    "Delhi",
    "Pune",
    "Vijayawada",
    "Visakhapatnam"
]

# Device types
devices = [
    "Android",
    "iOS",
    "Windows",
    "ATM"
]

data = []

for i in range(NUM_TRANSACTIONS):

    channel = random.choice(channels)

    amount = round(
        np.random.uniform(100, 50000),
        2
    )

    status = np.random.choice(
        ["SUCCESS", "FAILED"],
        p=[0.97, 0.03]
    )

    response_time = round(
        np.random.uniform(0.5, 5.0),
        2
    )

    data.append({
        "transaction_id": f"T{i + 1:06d}",
        "customer_id": f"C{random.randint(1, 2000):04d}",
        "timestamp": fake.date_time_between(
            start_date="-30d",
            end_date="now"
        ),
        "channel": channel,
        "amount": amount,
        "status": status,
        "response_time": response_time,
        "location": random.choice(cities),
        "device_type": random.choice(devices)
    })

# Convert to DataFrame
df = pd.DataFrame(data)

# Save dataset
df.to_csv(
    "data/transactions.csv",
    index=False
)

print("Banking transaction dataset created successfully!")
print("Total transactions:", len(df))
print("File saved to: data/transactions.csv")