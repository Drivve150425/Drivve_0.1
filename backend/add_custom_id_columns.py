"""
Migration script: Add missing custom_ride_id and custom_booking_id columns.
These columns exist in models.py but not in the actual DB tables.
"""
from sqlalchemy import text
from database import engine

COLUMNS = [
    ("rides", "custom_ride_id", "VARCHAR(20)"),
    ("ride_bookings", "custom_booking_id", "VARCHAR(20)"),
]

with engine.begin() as conn:
    for table_name, col_name, col_type in COLUMNS:
        sql = text(f'''
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = '{table_name}' AND column_name = '{col_name}'
                ) THEN
                    ALTER TABLE {table_name} ADD COLUMN {col_name} {col_type};
                END IF;
            END $$;
        ''')
        conn.execute(sql)
        print(f"OK Checked/added column: {table_name}.{col_name}")

    # Unique indexes
    try:
        conn.execute(text('CREATE UNIQUE INDEX IF NOT EXISTS idx_rides_custom_ride_id ON rides(custom_ride_id)'))
        print("OK Created idx_rides_custom_ride_id")
    except Exception as e:
        print(f"WARN Index rides: {e}")
    try:
        conn.execute(text('CREATE UNIQUE INDEX IF NOT EXISTS idx_ride_bookings_custom_booking_id ON ride_bookings(custom_booking_id)'))
        print("OK Created idx_ride_bookings_custom_booking_id")
    except Exception as e:
        print(f"WARN Index bookings: {e}")

print("DONE Migration complete.")
