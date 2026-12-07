-- Up Migration

CREATE TABLE seatLocks (
    "eventId" INT NOT NULL,
    "seatId" INT NOT NULL,
    "orderId" INT NOT NULL REFERENCES orders(id),
    status VARCHAR(20) NOT NULL CHECK (status IN ('reserved', 'sold')),
    "expiresAt" TIMESTAMPTZ NOT NULL,
    PRIMARY KEY ("eventId", "seatId")
);

CREATE INDEX "seatLocksOrderIdIdx" ON seatLocks ("orderId");

-- Down Migration

DROP TABLE seatLocks;
