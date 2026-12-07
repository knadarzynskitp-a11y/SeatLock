import { useState, type FormEvent } from 'react'
import { api } from '../api'
import type { Page } from '../types'

export default function Login({onLogin, setPage}: {onLogin: () => Promise<void>, setPage: (page: Page) => void})
{
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")

    async function submit(e: FormEvent)
    {
        e.preventDefault()
        setError("")

        try
        {
            await api("/auth/login", {method: "POST", body: {email, password}})
            localStorage.setItem("loggedIn", "1")
            await onLogin()
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    return (
        <form className="card form" onSubmit={submit}>
            <h2>Logowanie</h2>
            <input placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} />
            <input placeholder="Hasło" type="password" value={password} onChange={e => setPassword(e.target.value)} />
            {error && <p className="error">{error}</p>}
            <button type="submit">Zaloguj</button>
            <button type="button" className="link" onClick={() => setPage({name: "register"})}>Nie masz konta? Zarejestruj się</button>
        </form>
    )
}
