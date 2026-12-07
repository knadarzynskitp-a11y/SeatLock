-- Up Migration

CREATE TABLE payments (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "orderId" INT NOT NULL REFERENCES orders(id),
    "paymentId" VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('success', 'rejected')),
    amount NUMERIC NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX "paymentsOneSuccessIdx" ON payments ("orderId") WHERE status = 'success';

-- Down Migration

DROP TABLE payments;
