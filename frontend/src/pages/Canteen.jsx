import React, { useEffect, useState, useContext } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api'
import { AuthContext } from '../AuthContext'

export default function Canteen() {
    const { id } = useParams()
    const [menu, setMenu] = useState([])
    const [cart, setCart] = useState([])
    const [owns, setOwns] = useState(false)
    const { role } = useContext(AuthContext)
    const navigate = useNavigate()

    async function loadMenu() {
        try {
            const r = await api.get(`/canteens/${id}/menu`)
            setMenu(r.data)
        } catch (err) { console.error(err) }
    }

    useEffect(() => { loadMenu() }, [id])

    useEffect(() => {
        if (role === 'owner') {
            api.get(`/owner/owns/${id}`).then(r => setOwns(r.data.owns)).catch(() => setOwns(false))
        } else setOwns(false)
    }, [id, role])

    function addToCart(item) {
        setCart(prev => {
            const found = prev.find(p => p.menuitem_id === item.id)
            if (found) return prev.map(p => p.menuitem_id === item.id ? { ...p, quantity: p.quantity + 1 } : p)
            return [...prev, { menuitem_id: item.id, name: item.name, price: item.price, quantity: 1 }]
        })
    }

    function increase(item) {
        setCart(prev => prev.map(p => p.menuitem_id === item.menuitem_id ? { ...p, quantity: p.quantity + 1 } : p))
    }
    function decrease(item) {
        setCart(prev => prev.map(p => p.menuitem_id === item.menuitem_id ? { ...p, quantity: Math.max(1, p.quantity - 1) } : p))
    }
    function remove(item) {
        setCart(prev => prev.filter(p => p.menuitem_id !== item.menuitem_id))
    }

    async function checkout() {
        if (cart.length === 0) { alert('Cart empty'); return }
        const items = cart.map(c => ({ menuitem_id: c.menuitem_id, quantity: c.quantity }))
        try {
            const r = await api.post('/orders', { canteen_id: Number(id), items })
            const orderId = r.data && r.data.order_id
            setCart([])
            if (orderId) {
                alert(`Order placed successfully! Order ID: ${orderId}`)
                // navigate to order detail
                navigate(`/orders/${orderId}`)
            } else {
                alert('Order placed')
            }
        } catch (err) {
            console.error(err)
            alert('Failed to place order')
        }
    }

    async function handleDelete(menuitem_id) {
        if (!confirm('Delete this menu item?')) return
        await api.delete(`/owner/menu/${menuitem_id}`)
        loadMenu()
    }

    async function handleAdd(e) {
        e.preventDefault()
        const fd = new FormData(e.target)
        const body = { canteen_id: Number(id), name: fd.get('name'), description: fd.get('description'), price: Number(fd.get('price')) }
        await api.post('/owner/menu', body)
        e.target.reset()
        loadMenu()
    }

    return (
        <div className="container">
            <h2>Menu</h2>
            <div className="grid">
                {menu.map(m => (
                    <div className="card" key={m.id}>
                        <h4>{m.name}</h4>
                        <p>{m.description}</p>
                        <p>₹{m.price}</p>
                        <div style={{ display: 'flex', gap: 8 }}>
                            {role !== 'owner' && <button onClick={() => addToCart(m)}>Add</button>}
                            {owns && <button onClick={() => handleDelete(m.id)} aria-label={`Delete ${m.name}`}>Delete</button>}
                        </div>
                    </div>
                ))}
            </div>
            {role !== 'owner' ? (
                <div className="cart card" role="region" aria-label="Shopping cart">
                    <h3>Cart</h3>
                    {cart.length === 0 && <div>Cart is empty</div>}
                    {cart.map(c => (
                        <div key={c.menuitem_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>{c.name}</div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <button aria-label={`Decrease ${c.name}`} onClick={() => decrease(c)}>-</button>
                                <div>{c.quantity}</div>
                                <button aria-label={`Increase ${c.name}`} onClick={() => increase(c)}>+</button>
                                <button aria-label={`Remove ${c.name}`} onClick={() => remove(c)}>Remove</button>
                            </div>
                        </div>
                    ))}
                    <div>Total: ₹{cart.reduce((s, i) => s + i.price * i.quantity, 0)}</div>
                    <button onClick={checkout} disabled={cart.length === 0}>Checkout</button>
                </div>
            ) : (
                <div className="card" style={{ marginTop: 12 }}>
                    <strong>Owners cannot place orders. Use the Manage Menu panel below to add or remove items.</strong>
                </div>
            )}

            {owns && (
                <div className="card" style={{ marginTop: 12 }}>
                    <h3>Owner: Manage Menu</h3>
                    <form onSubmit={handleAdd}>
                        <label>Name</label>
                        <input name="name" required />
                        <label>Description</label>
                        <input name="description" />
                        <label>Price</label>
                        <input name="price" type="number" step="0.01" required />
                        <button type="submit">Add Item</button>
                    </form>
                </div>
            )}
        </div>
    )
}
