import { useEffect, useState } from 'react'
import { api, formatDate, formatPrice } from '../api'
import type { Ticket } from '../types'

export default function MyTickets()
{
    const [tickets, setTickets] = useState<Ticket[]>([])
    const [error, setError] = useState("")

    useEffect(() => {
        api<Ticket[]>("/booking/tickets/me").then(setTickets).catch(err => setError(err.message))
    }, [])

    return (
        <section>
            <h2>Moje bilety</h2>
            {error && <p className="error">{error}</p>}
            {tickets.length === 0 && !error && <p>Nie masz jeszcze biletów.</p>}
            {tickets.map(ticket => (
                <div key={ticket.id} className="ticket">
                    <b>{ticket.eventName}</b>
                    <span>{formatDate(ticket.eventStartDate)}</span>
                    <span>Sektor {ticket.sector}, rząd {ticket.row}, miejsce {ticket.seatNumber} · {formatPrice(ticket.price)}</span>
                    <small>Nr biletu: {ticket.id}</small>
                </div>
            ))}
        </section>
    )
}
