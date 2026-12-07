const eventUrl = process.env.EVENT_URL ?? "http://localhost:3002"
const users = Number(process.env.USERS ?? 500)
const rounds = Number(process.env.ROUNDS ?? 3)
const limitMs = Number(process.env.LIMIT_MS ?? 2000)

const times = []
let errors = 0

for (let round = 1; round <= rounds; round++)
{
    const results = await Promise.all(Array.from({length: users}, async () => {
        const start = performance.now()

        try
        {
            const response = await fetch(`${eventUrl}/`)
            await response.json()

            return {ok: response.ok, time: performance.now() - start}
        }
        catch
        {
            return {ok: false, time: performance.now() - start}
        }
    }))

    for (const result of results)
    {
        times.push(result.time)
        if (!result.ok) errors++
    }

    console.log(`Runda ${round}: ${users} równoczesnych żądań`)
}

times.sort((first, second) => first - second)

const percentile = value => times[Math.min(times.length - 1, Math.floor(times.length * value))].toFixed(0)

console.log(`Żądań: ${times.length}, błędów: ${errors}`)
console.log(`p50: ${percentile(0.5)} ms, p95: ${percentile(0.95)} ms, max: ${times.at(-1).toFixed(0)} ms`)

if (errors > 0 || Number(percentile(0.95)) > limitMs)
{
    console.log(`WYNIK: BŁĄD (wymagane p95 < ${limitMs} ms i 0 błędów)`)
    process.exit(1)
}

console.log(`WYNIK: OK (p95 < ${limitMs} ms)`)
