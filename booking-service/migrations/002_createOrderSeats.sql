-- Up Migration

CREATE TABLE orderSeats (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "orderId" INT NOT NULL REFERENCES orders(id),
    "seatId" INT NOT NULL,
    sector VARCHAR(100) NOT NULL,
    row INT NOT NULL,
    "seatNumber" INT NOT NULL,
    price NUMERIC NOT NULL CHECK (price >= 0),
    UNIQUE ("orderId", "seatId")
);

-- Down Migration

DROP TABLE orderSeats;
