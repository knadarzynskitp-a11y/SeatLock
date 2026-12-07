import { useEffect, useState } from 'react'
import { api } from './api'
import type { Page, User } from './types'
import Events from './pages/Events'
import EventPage from './pages/EventPage'
import OrderPage from './pages/OrderPage'
import MyTickets from './pages/MyTickets'
import Admin from './pages/Admin'
import Login from './pages/Login'
import Register from './pages/Register'

export default function App()
{
    const [user, setUser] = useState<User | null>(null)
    const [page, setPage] = useState<Page>({name: "events"})

    useEffect(() => {
        loadUser()
    }, [])

    async function loadUser()
    {
        if (localStorage.getItem("loggedIn") !== "1")
        {
            return
        }

        try
        {
            setUser(await api<User>("/auth/logged"))
        }
        catch
        {
            try
            {
                await api("/auth/refresh")
                setUser(await api<User>("/auth/logged"))
            }
            catch
            {
                localStorage.removeItem("loggedIn")
                setUser(null)
            }
        }
    }

    async function logout()
    {
        try
        {
            await api("/auth/logout", {method: "POST", body: {allDevices: false}})
        }
        catch
        {
        }

        localStorage.removeItem("loggedIn")
        setUser(null)
        setPage({name: "events"})
    }

    return (
        <>
            <header>
                <h1 onClick={() => setPage({name: "events"})}>SeatLock</h1>
                <nav>
                    <button onClick={() => setPage({name: "events"})}>Wydarzenia</button>
                    {user && <button onClick={() => setPage({name: "tickets"})}>Moje bilety</button>}
                    {user?.role === "Admin" && <button onClick={() => setPage({name: "admin"})}>Panel organizatora</button>}
                    {user
                        ? <button onClick={logout}>Wyloguj</button>
                        : <button onClick={() => setPage({name: "login"})}>Zaloguj</button>}
                </nav>
            </header>
            <main>
                {page.name === "events" && <Events setPage={setPage} />}
                {page.name === "event" && <EventPage eventId={page.eventId} user={user} setPage={setPage} />}
                {page.name === "order" && <OrderPage orderId={page.orderId} setPage={setPage} />}
                {page.name === "tickets" && <MyTickets />}
                {page.name === "admin" && <Admin />}
                {page.name === "login" && <Login onLogin={async () => { await loadUser(); setPage({name: "events"}) }} setPage={setPage} />}
                {page.name === "register" && <Register setPage={setPage} />}
            </main>
        </>
    )
}
