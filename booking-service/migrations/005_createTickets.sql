-- Up Migration

CREATE TABLE tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "orderId" INT NOT NULL REFERENCES orders(id),
    "userId" INT NOT NULL,
    "eventId" INT NOT NULL,
    "eventName" TEXT NOT NULL,
    "eventStartDate" TIMESTAMPTZ NOT NULL,
    "seatId" INT NOT NULL,
    sector VARCHAR(100) NOT NULL,
    row INT NOT NULL,
    "seatNumber" INT NOT NULL,
    price NUMERIC NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE ("eventId", "seatId")
);

CREATE INDEX "ticketsUserIdIdx" ON tickets ("userId");

-- Down Migration

DROP TABLE tickets;
