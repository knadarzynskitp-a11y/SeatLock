-- Up Migration

CREATE TABLE orders (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "userId" INT NOT NULL,
    "eventId" INT NOT NULL,
    "eventName" TEXT NOT NULL,
    "eventStartDate" TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'cancelled')),
    total NUMERIC NOT NULL CHECK (total >= 0),
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "paidAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "ordersUserIdIdx" ON orders ("userId");
CREATE INDEX "ordersPendingIdx" ON orders ("expiresAt") WHERE status = 'pending';

-- Down Migration

DROP TABLE orders;
