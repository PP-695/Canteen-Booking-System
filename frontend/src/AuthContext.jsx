import React, { createContext, useState, useEffect } from 'react'
import api from './api'

export const AuthContext = createContext({ user: null, role: null, refresh: async () => { } })

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [role, setRole] = useState(null)

    async function refresh() {
        try {
            const res = await api.get('/auth/me')
            setUser(res.data.user || null)
            setRole(res.data.role || null)
            return res.data
        } catch (err) { setUser(null); setRole(null); return null }
    }

    useEffect(() => { refresh() }, [])

    return (
        <AuthContext.Provider value={{ user, role, setUser, setRole, refresh }}>
            {children}
        </AuthContext.Provider>
    )
}
