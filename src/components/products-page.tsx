import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { Plus, Trash2, PenLine, Package } from 'lucide-react'

interface Product {
    id: string
    name: string
    common_unit: string
    conversion_factor: number
}

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([])
    const [name, setName] = useState('')
    const [unit, setUnit] = useState('CX')
    const [factor, setFactor] = useState('1')
    const [editingId, setEditingId] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [toast, setToast] = useState('')

    useEffect(() => { loadProducts() }, [])

    const loadProducts = async () => {
        const { data } = await supabase.from('products').select('*').order('name')
        if (data) setProducts(data)
    }

    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(''), 3000)
    }

    const handleSave = async () => {
        if (!name.trim()) return
        setLoading(true)

        const payload = {
            name: name.trim(),
            common_unit: unit,
            conversion_factor: ['KG', 'UN'].includes(unit) ? 1 : (parseInt(factor) || 1)
        }

        if (editingId) {
            await supabase.from('products').update(payload).eq('id', editingId)
            showToast('✅ Produto atualizado!')
        } else {
            await supabase.from('products').insert(payload)
            showToast('✅ Produto cadastrado!')
        }

        setName('')
        setUnit('CX')
        setFactor('1')
        setEditingId(null)
        setLoading(false)
        loadProducts()
    }

    const handleEdit = (p: Product) => {
        setName(p.name)
        setUnit(p.common_unit)
        setFactor(String(p.conversion_factor || 1))
        setEditingId(p.id)
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que quer excluir?')) return
        await supabase.from('products').delete().eq('id', id)
        showToast('🗑️ Produto excluído!')
        loadProducts()
    }

    const isWeightOrUnit = ['KG', 'UN'].includes(unit)

    return (
        <div>
            <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                <Package size={28} color="var(--blue)" />
                <h2 style={{ fontSize: 24, fontWeight: 800 }}>Cadastro de Produtos</h2>
            </div>

            {/* Form */}
            <div className="card" style={{ marginBottom: 24 }}>
                <div className="products-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 140px 140px auto', gap: 12, alignItems: 'end' }}>
                    <div>
                        <label className="label">Nome da Mercadoria</label>
                        <input
                            className="input"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Ex: Batata Inglesa"
                            onKeyDown={e => e.key === 'Enter' && handleSave()}
                        />
                    </div>
                    <div>
                        <label className="label">Vende por</label>
                        <select className="input" value={unit} onChange={e => { setUnit(e.target.value); if (['KG', 'UN'].includes(e.target.value)) setFactor('1') }}>
                            <option value="CX">CX (Caixa)</option>
                            <option value="KG">KG (Quilo)</option>
                            <option value="SC">SC (Saco)</option>
                            <option value="PCT">PCT (Pacote)</option>
                            <option value="UN">UN (Unidade)</option>
                            <option value="DZ">DZ (Dúzia)</option>
                        </select>
                    </div>
                    <div>
                        <label className="label">{isWeightOrUnit ? '—' : 'Qtd na Caixa'}</label>
                        <input
                            className="input"
                            type="number"
                            value={isWeightOrUnit ? '' : factor}
                            onChange={e => setFactor(e.target.value)}
                            placeholder={isWeightOrUnit ? 'N/A' : 'Ex: 20'}
                            min="1"
                            disabled={isWeightOrUnit}
                            style={{ opacity: isWeightOrUnit ? 0.4 : 1 }}
                        />
                    </div>
                    <button className={`btn ${editingId ? 'btn-orange' : 'btn-green'}`} onClick={handleSave} disabled={loading || !name.trim()}>
                        {editingId ? <><PenLine size={20} /> Atualizar</> : <><Plus size={20} /> Adicionar</>}
                    </button>
                </div>
                {editingId && (
                    <button
                        className="btn btn-outline btn-sm"
                        style={{ marginTop: 12 }}
                        onClick={() => { setEditingId(null); setName(''); setUnit('CX'); setFactor('1') }}
                    >
                        Cancelar edição
                    </button>
                )}
            </div>

            {/* Table */}
            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Produto</th>
                            <th>Vende por</th>
                            <th>Qtd na Caixa/Saco</th>
                            <th style={{ width: 120 }}>Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.length === 0 && (
                            <tr><td colSpan={4} className="text-center" style={{ padding: 40, color: 'var(--gray-400)' }}>
                                Nenhum produto cadastrado ainda. Use o formulário acima para começar!
                            </td></tr>
                        )}
                        {products.map(p => (
                            <tr key={p.id}>
                                <td style={{ fontWeight: 600 }}>{p.name}</td>
                                <td><span className="badge badge-blue">{p.common_unit}</span></td>
                                <td>
                                    {['KG', 'UN'].includes(p.common_unit)
                                        ? <span style={{ color: 'var(--gray-400)' }}>—</span>
                                        : <span style={{ fontWeight: 600 }}>{p.conversion_factor || 1} un/{p.common_unit.toLowerCase()}</span>
                                    }
                                </td>
                                <td>
                                    <div style={{ display: 'flex', gap: 8 }}>
                                        <button className="btn btn-outline btn-sm" onClick={() => handleEdit(p)}>
                                            <PenLine size={16} />
                                        </button>
                                        <button className="btn btn-outline btn-sm" onClick={() => handleDelete(p.id)} style={{ color: 'var(--red)' }}>
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {toast && <div className="toast">{toast}</div>}
        </div>
    )
}
