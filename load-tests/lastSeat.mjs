const bookingUrl = process.env.BOOKING_URL ?? "http://localhost:3003"
const authUrl = process.env.AUTH_URL ?? "http://localhost:3001"
const users = Number(process.env.USERS ?? 200)
const eventId = Number(process.env.EVENT_ID)

if (!eventId)
{
    console.error("Podaj EVENT_ID")
    process.exit(1)
}

async function login()
{
    if (process.env.COOKIE)
    {
        return process.env.COOKIE
    }

    const response = await fetch(`${authUrl}/login`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({email: process.env.EMAIL, password: process.env.PASSWORD})
    })

    if (!response.ok)
    {
        console.error("Logowanie nieudane", await response.text())
        process.exit(1)
    }

    return response.headers.getSetCookie().map(cookie => cookie.split(";")[0]).join("; ")
}

const cookie = await login()

const map = await (await fetch(`${bookingUrl}/events/${eventId}/seats`)).json()
const seat = process.env.SEAT_ID
    ? map.data.seats.find(item => item.id === Number(process.env.SEAT_ID))
    : map.data.seats.find(item => item.status === "free")

if (!seat || seat.status !== "free")
{
    console.error("Brak wolnego miejsca do testu")
    process.exit(1)
}

console.log(`${users} równoczesnych prób rezerwacji miejsca ${seat.sector} / rząd ${seat.row} / miejsce ${seat.seatNumber}`)

const start = Date.now()

const results = await Promise.all(Array.from({length: users}, async () => {
    const response = await fetch(`${bookingUrl}/reservations`, {
        method: "POST",
        headers: {"Content-Type": "application/json", cookie},
        body: JSON.stringify({eventId, seatIds: [seat.id]})
    })

    return {status: response.status, body: await response.json().catch(() => null)}
}))

const time = Date.now() - start
const success = results.filter(result => result.status === 201)
const conflict = results.filter(result => result.status === 409)
const other = results.filter(result => result.status !== 201 && result.status !== 409)

console.log(`Czas: ${time} ms`)
console.log(`201 (zarezerwowano): ${success.length}`)
console.log(`409 (miejsce zajęte): ${conflict.length}`)
console.log(`Inne odpowiedzi: ${other.length}`, other.slice(0, 3).map(result => result.status))

if (success.length === 1 && process.env.KEEP !== "1")
{
    await fetch(`${bookingUrl}/orders/${success[0].body.data.orderId}`, {method: "DELETE", headers: {cookie}})
    console.log("Rezerwacja testowa anulowana")
}

if (success.length !== 1 || other.length > 0)
{
    console.log("WYNIK: BŁĄD")
    process.exit(1)
}

console.log("WYNIK: OK – dokładnie jedna rezerwacja")
