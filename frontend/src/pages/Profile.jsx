import React, { useContext, useState, useEffect } from 'react'
import { AuthContext } from '../AuthContext'
import api from '../api'

export default function Profile() {
    const { user, role, refresh } = useContext(AuthContext)
    const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })

    useEffect(() => { if (user) setForm({ name: user.name || '', email: user.email || '', phone: user.phone || '', password: '' }) }, [user])

    async function save(e) {
        e.preventDefault()
        try {
            await api.put('/auth/me', form)
            alert('Saved')
            await refresh()
        } catch (err) { alert(err.response?.data?.error || 'Save failed') }
    }

    if (!user) return <div className="container"><h3>Not logged in</h3></div>

    return (
        <div className="container">
            <h2>Profile</h2>
            <form onSubmit={save} className="card">
                <label>Name</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                <label>Email</label>
                <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                <label>Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                <label>New Password (leave blank to keep)</label>
                <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit">Save</button>
                </div>
            </form>
        </div>
    )
}
