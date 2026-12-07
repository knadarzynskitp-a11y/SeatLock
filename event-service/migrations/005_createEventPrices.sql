-- Up Migration

CREATE TABLE eventPrices (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "eventId" INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    sector VARCHAR(100) NOT NULL,
    price NUMERIC NOT NULL CHECK (price >= 0 AND price = round(price, 2)),
    UNIQUE ("eventId", sector)
);

INSERT INTO eventPrices ("eventId", sector, price)
SELECT DISTINCT e.id, s.sector, e.price FROM events AS e
INNER JOIN seats AS s ON s."hallId" = e."hallId";

ALTER TABLE events DROP COLUMN price;

CREATE INDEX "eventsStartDateIdx" ON events ("startDate");

-- Down Migration

DROP INDEX "eventsStartDateIdx";
ALTER TABLE events ADD COLUMN price NUMERIC NOT NULL DEFAULT 0 CHECK (price >= 0 AND price = round(price, 2));
DROP TABLE eventPrices;
