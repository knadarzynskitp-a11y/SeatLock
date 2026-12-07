import { useEffect, useState } from 'react'
import { api, formatDate, formatPrice } from '../api'
import type { EventListItem, Page } from '../types'

export default function Events({setPage}: {setPage: (page: Page) => void})
{
    const [events, setEvents] = useState<EventListItem[]>([])
    const [error, setError] = useState("")

    useEffect(() => {
        api<EventListItem[]>("/events/")
            .then(setEvents)
            .catch(err => setError(err.message))
    }, [])

    return (
        <section>
            <h2>Wydarzenia</h2>
            {error && <p className="error">{error}</p>}
            {events.length === 0 && !error && <p>Brak nadchodzących wydarzeń.</p>}
            <div className="grid">
                {events.map(event => (
                    <div key={event.id} className="card clickable" onClick={() => setPage({name: "event", eventId: event.id})}>
                        <h3>{event.name}</h3>
                        <p>{formatDate(event.startDate)}</p>
                        <p>{event.hallName}, {event.hallCity}</p>
                        <p>od {formatPrice(event.minPrice)}</p>
                    </div>
                ))}
            </div>
        </section>
    )
}
