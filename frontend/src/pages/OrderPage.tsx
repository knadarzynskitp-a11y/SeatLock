import { useEffect, useState } from 'react'
import { api, formatDate, formatPrice } from '../api'
import type { Order, Page, Ticket } from '../types'

export default function OrderPage({orderId, setPage}: {orderId: number, setPage: (page: Page) => void})
{
    const [order, setOrder] = useState<Order | null>(null)
    const [tickets, setTickets] = useState<Ticket[]>([])
    const [mode, setMode] = useState("success")
    const [secondsLeft, setSecondsLeft] = useState(0)
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        loadOrder()
    }, [orderId])

    useEffect(() => {
        if (!order || order.status !== "pending") return

        const tick = () => setSecondsLeft(Math.max(0, Math.floor((new Date(order.expiresAt).getTime() - Date.now()) / 1000)))
        tick()
        const interval = setInterval(tick, 1000)
        return () => clearInterval(interval)
    }, [order])

    async function loadOrder()
    {
        try
        {
            setOrder(await api<Order>(`/booking/orders/${orderId}`))
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    async function pay()
    {
        setError("")
        setLoading(true)

        try
        {
            setTickets(await api<Ticket[]>(`/booking/orders/${orderId}/pay`, {method: "POST", body: {mode}}))
        }
        catch (err)
        {
            setError((err as Error).message)
        }
        finally
        {
            setLoading(false)
            await loadOrder()
        }
    }

    async function cancel()
    {
        try
        {
            await api(`/booking/orders/${orderId}`, {method: "DELETE"})
            setPage({name: "event", eventId: order!.eventId})
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    if (!order)
    {
        return <p className="error">{error}</p>
    }

    const expired = order.status === "pending" && secondsLeft === 0

    return (
        <section className="card">
            <h2>Zamówienie #{order.id} – {order.eventName}</h2>
            <p>{formatDate(order.eventStartDate)}</p>
            <ul>
                {order.seats.map(seat => (
                    <li key={seat.seatId}>Sektor {seat.sector}, rząd {seat.row}, miejsce {seat.seatNumber} – {formatPrice(seat.price)}</li>
                ))}
            </ul>
            <p><b>Do zapłaty: {formatPrice(order.total)}</b></p>

            {order.status === "pending" && !expired && (
                <>
                    <p className="timer">Pozostały czas: {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</p>
                    <label>
                        Symulator płatności:{" "}
                        <select value={mode} onChange={e => setMode(e.target.value)}>
                            <option value="success">Sukces</option>
                            <option value="reject">Odrzucenie</option>
                            <option value="delay">Opóźnienie (sukces po kilku sekundach)</option>
                        </select>
                    </label>
                    <div className="actions">
                        <button disabled={loading} onClick={pay}>{loading ? "Przetwarzanie płatności..." : "Zapłać"}</button>
                        <button className="secondary" disabled={loading} onClick={cancel}>Anuluj rezerwację</button>
                    </div>
                </>
            )}

            {expired && <p className="error">Czas na płatność minął. Miejsca wróciły do sprzedaży.</p>}
            {order.status === "expired" && <p className="error">Rezerwacja wygasła.</p>}
            {order.status === "cancelled" && <p>Rezerwacja anulowana.</p>}
            {order.status === "paid" && <p className="success">Opłacono. Bilety znajdziesz w zakładce „Moje bilety”.</p>}
            {error && <p className="error">{error}</p>}

            {tickets.map(ticket => (
                <div key={ticket.id} className="ticket">
                    <b>Bilet {ticket.id}</b>
                    <span>Sektor {ticket.sector}, rząd {ticket.row}, miejsce {ticket.seatNumber}</span>
                </div>
            ))}
        </section>
    )
}
