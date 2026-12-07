import { createProxyMiddleware } from "http-proxy-middleware";

export const authProxy = createProxyMiddleware({
    target: process.env.AUTH_SERVICE_URL ?? "http://auth-service:3001",
    changeOrigin: true,
    proxyTimeout: 5000,

    on: {
        error: (err, req, res) => {
            if ("writeHead" in res && !res.headersSent) {
                res.writeHead(502, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    message: "AuthService unavailable"
                }));
            }
        }
    }
});

export const eventProxy = createProxyMiddleware({
    target: process.env.EVENT_SERVICE_URL ?? "http://event-service:3002",
    changeOrigin: true,
    proxyTimeout: 5000,

    on: {
        error: (err, req, res) => {
            if ("writeHead" in res && !res.headersSent) {
                res.writeHead(502, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    message: "EventService unavailable"
                }));
            }
        }
    }
});

export const bookingProxy = createProxyMiddleware({
    target: process.env.BOOKING_SERVICE_URL ?? "http://booking-service:3003",
    changeOrigin: true,
    proxyTimeout: 15000,

    on: {
        error: (err, req, res) => {
            if ("writeHead" in res && !res.headersSent) {
                res.writeHead(502, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    message: "BookingService unavailable"
                }));
            }
        }
    }
});
