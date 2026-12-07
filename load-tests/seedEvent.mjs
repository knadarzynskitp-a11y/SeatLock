const eventUrl = process.env.EVENT_URL ?? "http://localhost:3002"
const authUrl = process.env.AUTH_URL ?? "http://localhost:3001"
const events = Number(process.env.EVENTS ?? 100)
const rows = Number(process.env.ROWS ?? 50)
const seatsInRow = Number(process.env.SEATS_IN_ROW ?? 100)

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

async function post(path, body, cookie)
{
    const response = await fetch(`${eventUrl}${path}`, {
        method: "POST",
        headers: {"Content-Type": "application/json", cookie},
        body: JSON.stringify(body)
    })

    const result = await response.json()

    if (!response.ok)
    {
        console.error(path, result)
        process.exit(1)
    }

    return result
}

const cookie = await login()
const hallName = `Hala testowa ${Date.now()}`

await post("/hall", {name: hallName, country: "Polska", zipCode: "00-001", city: "Warszawa", street: "Testowa"}, cookie)

const halls = await (await fetch(`${eventUrl}/hall`, {headers: {cookie}})).json()
const hall = halls.data.find(item => item.name === hallName)

await post(`/hall/${hall.id}/seats`, {sector: "A", rows: Array.from({length: rows}, (_, index) => ({number: index + 1, seatCount: seatsInRow}))}, cookie)

const start = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
const end = new Date(start.getTime() + 3 * 60 * 60 * 1000)
let firstEventId = 0

for (let i = 1; i <= events; i++)
{
    const result = await post("/event", {
        name: `Wydarzenie testowe ${i}`,
        description: "Dane do testów wydajności",
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        hallId: hall.id,
        prices: [{sector: "A", price: "100"}]
    }, cookie)

    firstEventId ||= result.data.eventId
}

console.log(`Sala ${hall.id}: ${rows * seatsInRow} miejsc, utworzono ${events} wydarzeń (pierwsze ID: ${firstEventId})`)
