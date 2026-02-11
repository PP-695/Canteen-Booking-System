import React, { useEffect, useState } from 'react'
import api from '../api'
import { Link } from 'react-router-dom'

export default function MyCanteens() {
    const [canteens, setCanteens] = useState([])
    const [revenues, setRevenues] = useState({})
    const [loading, setLoading] = useState(true)

    async function load() {
        setLoading(true)
        try {
            const r = await api.get('/owner/canteens')
            const canteenList = r.data.canteens || []
            setCanteens(canteenList)

            // Fetch revenue for each canteen
            const revenuePromises = canteenList.map(c =>
                api.get(`/owner/canteens/${c.canteen_id}/revenue`)
                    .then(res => ({ id: c.canteen_id, revenue: res.data.revenue }))
                    .catch(() => ({ id: c.canteen_id, revenue: 0 }))
            )
            const revenueResults = await Promise.all(revenuePromises)
            const revenueMap = {}
            revenueResults.forEach(r => { revenueMap[r.id] = r.revenue })
            setRevenues(revenueMap)
        } catch (err) { console.error(err); alert('Failed to load canteens') }
        setLoading(false)
    }

    useEffect(() => { load() }, [])

    async function remove(id) {
        if (!confirm('Delete this canteen? This will remove the canteen and its menu items. Existing orders will remain and show as "Deleted canteen".')) return
        try {
            await api.delete(`/owner/canteens/${id}`)
            load()
        } catch (err) { console.error(err); alert('Failed to delete canteen') }
    }

    return (
        <div className="container">
            <h2>My Canteens</h2>
            {loading && <div>Loading...</div>}
            {!loading && canteens.length === 0 && <div>No canteens owned</div>}
            <div className="grid">
                {canteens.map(c => (
                    <div key={c.canteen_id} className="card">
                        <h3>{c.name}</h3>
                        <div>Location: {c.location}</div>
                        <div>Rating: {c.rating}</div>
                        <div style={{ marginTop: 8, padding: '8px 0', borderTop: '1px solid #eee' }}>
                            <strong>Total Revenue (Completed Orders):</strong> ₹{revenues[c.canteen_id] !== undefined ? revenues[c.canteen_id] : '...'}
                        </div>
                        <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                            <Link to={`/canteen/${c.canteen_id}`} style={{ alignSelf: 'center' }}>Manage Menu</Link>
                            <button onClick={() => remove(c.canteen_id)}>Delete</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}