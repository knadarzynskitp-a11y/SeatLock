import { useEffect, useState } from 'react'
import { api, formatDate, formatPrice } from '../api'
import type { EventDetails, Page, Seat, SeatMap, User } from '../types'

export default function EventPage({eventId, user, setPage}: {eventId: number, user: User | null, setPage: (page: Page) => void})
{
    const [event, setEvent] = useState<EventDetails | null>(null)
    const [seats, setSeats] = useState<Seat[]>([])
    const [selected, setSelected] = useState<number[]>([])
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        api<EventDetails>(`/events/${eventId}`).then(setEvent).catch(err => setError(err.message))
        loadSeats()
        const interval = setInterval(loadSeats, 10000)
        return () => clearInterval(interval)
    }, [eventId])

    async function loadSeats()
    {
        try
        {
            const data = await api<SeatMap>(`/booking/events/${eventId}/seats`)
            setSeats(data.seats)
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    function toggle(seat: Seat)
    {
        if (seat.status !== "free") return

        if (selected.includes(seat.id))
        {
            setSelected(selected.filter(id => id !== seat.id))
        }
        else if (selected.length < 10)
        {
            setSelected([...selected, seat.id])
        }
    }

    async function reserve()
    {
        if (!user)
        {
            setPage({name: "login"})
            return
        }

        setError("")
        setLoading(true)

        try
        {
            const data = await api<{orderId: number}>("/booking/reservations", {method: "POST", body: {eventId, seatIds: selected}})
            setPage({name: "order", orderId: data.orderId})
        }
        catch (err)
        {
            setError((err as Error).message)
            setSelected([])
            await loadSeats()
        }
        finally
        {
            setLoading(false)
        }
    }

    const sectors = [...new Set(seats.map(seat => seat.sector))]
    const total = seats.filter(seat => selected.includes(seat.id)).reduce((sum, seat) => sum + Number(seat.price), 0)

    return (
        <section>
            {event && (
                <div className="card">
                    <h2>{event.name}</h2>
                    <p>{formatDate(event.startDate)} – {formatDate(event.endDate)}</p>
                    <p>{event.hallName}, {event.hallStreet}{event.hallNumber ? ` ${event.hallNumber}` : ""}, {event.hallCity}</p>
                    {event.description && <p>{event.description}</p>}
                    <p>Cennik: {event.prices.map(price => `${price.sector}: ${formatPrice(price.price)}`).join(", ")}</p>
                </div>
            )}
            <div className="legend">
                <span className="seat free">wolne</span>
                <span className="seat selected">wybrane</span>
                <span className="seat reserved">zarezerwowane</span>
                <span className="seat sold">sprzedane</span>
            </div>
            {sectors.map(sector => (
                <div key={sector} className="card">
                    <h3>Sektor {sector}</h3>
                    {[...new Set(seats.filter(seat => seat.sector === sector).map(seat => seat.row))].map(row => (
                        <div key={row} className="row">
                            <span className="rowLabel">Rząd {row}</span>
                            {seats.filter(seat => seat.sector === sector && seat.row === row).map(seat => (
                                <button
                                    key={seat.id}
                                    className={`seat ${selected.includes(seat.id) ? "selected" : seat.status}`}
                                    disabled={seat.status !== "free"}
                                    title={`${seat.sector}, rząd ${seat.row}, miejsce ${seat.seatNumber}, ${formatPrice(seat.price)}`}
                                    onClick={() => toggle(seat)}
                                >
                                    {seat.seatNumber}
                                </button>
                            ))}
                        </div>
                    ))}
                </div>
            ))}
            {error && <p className="error">{error}</p>}
            <div className="card summary">
                <span>Wybrano: {selected.length} (max 10) · Razem: {formatPrice(String(total))}</span>
                <button disabled={selected.length === 0 || loading} onClick={reserve}>
                    {loading ? "Rezerwuję..." : "Zarezerwuj na 10 minut"}
                </button>
            </div>
        </section>
    )
}
