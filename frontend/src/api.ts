export async function api<T>(path: string, options: {method?: string, body?: unknown} = {}, retry = true): Promise<T>
{
    const response = await fetch(`/api${path}`, {
        method: options.method ?? "GET",
        headers: options.body !== undefined ? {"Content-Type": "application/json"} : undefined,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        credentials: "include"
    })

    if (response.status === 401 && retry && !path.startsWith("/auth"))
    {
        const refresh = await fetch("/api/auth/refresh", {credentials: "include"})

        if (refresh.ok)
        {
            return api<T>(path, options, false)
        }
    }

    if (response.status === 429)
    {
        throw new Error("Zbyt wiele żądań, spróbuj za chwilę")
    }

    const result = await response.json().catch(() => null)

    if (!response.ok || result?.success === false)
    {
        throw new Error(result?.errormessage ?? result?.message ?? "Wystąpił błąd")
    }

    return result?.data as T
}

export function formatDate(date: string)
{
    return new Date(date).toLocaleString("pl-PL", {dateStyle: "medium", timeStyle: "short"})
}

export function formatPrice(price: string | null)
{
    return price === null ? "-" : `${Number(price).toFixed(2)} zł`
}
