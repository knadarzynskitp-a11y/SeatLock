import { useEffect, useState, type FormEvent } from 'react'
import { api, formatDate, formatPrice } from '../api'
import type { EventDetails, EventListItem, Hall, SectorPrice, Summary, Ticket } from '../types'

export default function Admin()
{
    const [halls, setHalls] = useState<Hall[]>([])
    const [events, setEvents] = useState<EventListItem[]>([])
    const [message, setMessage] = useState("")
    const [error, setError] = useState("")

    useEffect(() => {
        load()
    }, [])

    async function load()
    {
        try
        {
            setHalls(await api<Hall[]>("/events/hall"))
            setEvents(await api<EventListItem[]>("/events/"))
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    async function run(action: () => Promise<unknown>, success: string)
    {
        setError("")
        setMessage("")

        try
        {
            await action()
            setMessage(success)
            await load()
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    return (
        <section>
            <h2>Panel organizatora</h2>
            {message && <p className="success">{message}</p>}
            {error && <p className="error">{error}</p>}
            <div className="grid">
                <HallForm run={run} />
                <SeatsForm halls={halls} run={run} />
                <EventForm halls={halls} run={run} />
            </div>
            <h3>Wydarzenia</h3>
            {events.map(event => <EventStats key={event.id} event={event} run={run} />)}
        </section>
    )
}

type Run = (action: () => Promise<unknown>, success: string) => Promise<void>

function HallForm({run}: {run: Run})
{
    const [form, setForm] = useState({name: "", country: "Polska", zipCode: "", city: "", street: "", number: ""})

    function submit(e: FormEvent)
    {
        e.preventDefault()
        run(() => api("/events/hall", {method: "POST", body: {...form, number: form.number || undefined}}), "Dodano salę")
    }

    return (
        <form className="card form" onSubmit={submit}>
            <h3>Nowa sala</h3>
            <input placeholder="Nazwa" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            <input placeholder="Kod pocztowy 00-000" value={form.zipCode} onChange={e => setForm({...form, zipCode: e.target.value})} />
            <input placeholder="Miasto" value={form.city} onChange={e => setForm({...form, city: e.target.value})} />
            <input placeholder="Ulica" value={form.street} onChange={e => setForm({...form, street: e.target.value})} />
            <input placeholder="Numer" value={form.number} onChange={e => setForm({...form, number: e.target.value})} />
            <button type="submit">Dodaj salę</button>
        </form>
    )
}

function SeatsForm({halls, run}: {halls: Hall[], run: Run})
{
    const [hallId, setHallId] = useState("")
    const [sector, setSector] = useState("")
    const [rows, setRows] = useState("1:10, 2:10")

    function submit(e: FormEvent)
    {
        e.preventDefault()

        const parsed = rows.split(",").map(item => {
            const [number, seatCount] = item.split(":").map(value => Number(value.trim()))
            return {number, seatCount}
        })

        run(() => api(`/events/hall/${hallId}/seats`, {method: "POST", body: {sector, rows: parsed}}), "Dodano miejsca")
    }

    return (
        <form className="card form" onSubmit={submit}>
            <h3>Miejsca w sali</h3>
            <select value={hallId} onChange={e => setHallId(e.target.value)}>
                <option value="">Wybierz salę</option>
                {halls.map(hall => <option key={hall.id} value={hall.id}>{hall.name} ({hall.seatCount} miejsc)</option>)}
            </select>
            <input placeholder="Sektor, np. VIP" value={sector} onChange={e => setSector(e.target.value)} />
            <input placeholder="rząd:liczba miejsc, np. 1:10, 2:12" value={rows} onChange={e => setRows(e.target.value)} />
            <button type="submit" disabled={!hallId}>Dodaj sektor</button>
        </form>
    )
}

function EventForm({halls, run}: {halls: Hall[], run: Run})
{
    const [form, setForm] = useState({name: "", description: "", startDate: "", endDate: "", hallId: ""})
    const [prices, setPrices] = useState<Record<string, string>>({})

    const hall = halls.find(item => String(item.id) === form.hallId)

    function submit(e: FormEvent)
    {
        e.preventDefault()

        const body = {
            name: form.name,
            description: form.description || undefined,
            startDate: form.startDate ? new Date(form.startDate).toISOString() : "",
            endDate: form.endDate ? new Date(form.endDate).toISOString() : "",
            hallId: Number(form.hallId),
            prices: (hall?.sectors ?? []).map(sector => ({sector, price: prices[sector] ?? ""}))
        }

        run(() => api("/events/event", {method: "POST", body}), "Dodano wydarzenie")
    }

    return (
        <form className="card form" onSubmit={submit}>
            <h3>Nowe wydarzenie</h3>
            <input placeholder="Nazwa" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            <textarea placeholder="Opis" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
            <label>Początek <input type="datetime-local" value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} /></label>
            <label>Koniec <input type="datetime-local" value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} /></label>
            <select value={form.hallId} onChange={e => setForm({...form, hallId: e.target.value})}>
                <option value="">Wybierz salę</option>
                {halls.map(item => <option key={item.id} value={item.id}>{item.name}, {item.city}</option>)}
            </select>
            {hall?.sectors.map(sector => (
                <label key={sector}>Cena {sector} <input value={prices[sector] ?? ""} onChange={e => setPrices({...prices, [sector]: e.target.value})} /></label>
            ))}
            <button type="submit" disabled={!hall}>Dodaj wydarzenie</button>
        </form>
    )
}

function EventStats({event, run}: {event: EventListItem, run: Run})
{
    const [open, setOpen] = useState(false)
    const [summary, setSummary] = useState<Summary | null>(null)
    const [tickets, setTickets] = useState<Ticket[]>([])
    const [prices, setPrices] = useState<SectorPrice[]>([])
    const [error, setError] = useState("")

    async function toggle()
    {
        if (open)
        {
            setOpen(false)
            return
        }

        setOpen(true)
        setError("")

        try
        {
            setSummary(await api<Summary>(`/booking/admin/events/${event.id}/summary`))
            setTickets(await api<Ticket[]>(`/booking/admin/events/${event.id}/tickets`))
            setPrices((await api<EventDetails>(`/events/${event.id}`)).prices)
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    function savePrices()
    {
        run(() => api(`/events/${event.id}/prices`, {method: "PUT", body: {prices}}), "Zapisano ceny")
    }

    return (
        <div className="card">
            <div className="summary clickable" onClick={toggle}>
                <b>{event.name}</b>
                <span>{formatDate(event.startDate)} · {event.hallName}</span>
            </div>
            {open && (
                <>
                    {error && <p className="error">{error}</p>}
                    {summary && (
                        <>
                            <p>Miejsca: {summary.totalSeats} · sprzedane: {summary.soldSeats} · zarezerwowane: {summary.reservedSeats} · wolne: {summary.freeSeats} · przychód: {formatPrice(summary.revenue)}</p>
                            <table>
                                <thead><tr><th>Sektor</th><th>Wszystkie</th><th>Sprzedane</th><th>Zarezerwowane</th><th>Wolne</th></tr></thead>
                                <tbody>
                                    {summary.sectors.map(sector => (
                                        <tr key={sector.sector}><td>{sector.sector}</td><td>{sector.totalSeats}</td><td>{sector.soldSeats}</td><td>{sector.reservedSeats}</td><td>{sector.freeSeats}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        </>
                    )}
                    <h4>Ceny</h4>
                    {prices.map((price, index) => (
                        <label key={price.sector}>
                            {price.sector}{" "}
                            <input value={price.price} onChange={e => setPrices(prices.map((item, i) => i === index ? {...item, price: e.target.value} : item))} />
                        </label>
                    ))}
                    <button onClick={savePrices}>Zapisz ceny</button>
                    <h4>Sprzedane bilety ({tickets.length})</h4>
                    <table>
                        <thead><tr><th>Nr biletu</th><th>Miejsce</th><th>Cena</th><th>Użytkownik</th><th>Data</th></tr></thead>
                        <tbody>
                            {tickets.map(ticket => (
                                <tr key={ticket.id}><td>{ticket.id}</td><td>{ticket.sector} / {ticket.row} / {ticket.seatNumber}</td><td>{formatPrice(ticket.price)}</td><td>{ticket.userId}</td><td>{formatDate(ticket.createdAt)}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </>
            )}
        </div>
    )
}
