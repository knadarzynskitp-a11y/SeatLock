import { useState, type FormEvent } from 'react'
import { api } from '../api'
import type { Page } from '../types'

export default function Register({setPage}: {setPage: (page: Page) => void})
{
    const [form, setForm] = useState({name: "", surname: "", email: "", password: ""})
    const [code, setCode] = useState("")
    const [step, setStep] = useState<"data" | "code">("data")
    const [error, setError] = useState("")

    async function register(e: FormEvent)
    {
        e.preventDefault()
        setError("")

        try
        {
            await api("/auth/register", {method: "POST", body: form})
            setStep("code")
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    async function confirm(e: FormEvent)
    {
        e.preventDefault()
        setError("")

        try
        {
            await api("/auth/registerEnd", {method: "POST", body: {email: form.email, code}})
            setPage({name: "login"})
        }
        catch (err)
        {
            setError((err as Error).message)
        }
    }

    if (step === "code")
    {
        return (
            <form className="card form" onSubmit={confirm}>
                <h2>Potwierdź e-mail</h2>
                <p>Wpisz 6-cyfrowy kod wysłany na {form.email}</p>
                <input placeholder="Kod" value={code} onChange={e => setCode(e.target.value)} />
                {error && <p className="error">{error}</p>}
                <button type="submit">Potwierdź</button>
            </form>
        )
    }

    return (
        <form className="card form" onSubmit={register}>
            <h2>Rejestracja</h2>
            <input placeholder="Imię" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            <input placeholder="Nazwisko" value={form.surname} onChange={e => setForm({...form, surname: e.target.value})} />
            <input placeholder="E-mail" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            <input placeholder="Hasło" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
            {error && <p className="error">{error}</p>}
            <button type="submit">Zarejestruj</button>
        </form>
    )
}
