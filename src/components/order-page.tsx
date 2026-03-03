import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { Plus, Trash2, Save, Printer, MessageCircle, ClipboardList } from 'lucide-react'

interface Product {
    id: string
    name: string
    common_unit: string
    conversion_factor: number
}

interface OrderLine {
    id: string
    productId: string
    productName: string
    quantity: string
    unit: string
    unitCost: string
    divisionFactor: string
    total: number
    pricePerUnit: number | null
}

let lineCounter = 0
const newLine = (): OrderLine => ({
    id: String(++lineCounter),
    productId: '',
    productName: '',
    quantity: '',
    unit: '',
    unitCost: '',
    divisionFactor: '',
    total: 0,
    pricePerUnit: null
})

export default function OrderPage() {
    const [products, setProducts] = useState<Product[]>([])
    const [supplierName, setSupplierName] = useState('')
    const [lines, setLines] = useState<OrderLine[]>([newLine()])
    const [saving, setSaving] = useState(false)
    const [toast, setToast] = useState('')
    const lastRowRef = useRef<HTMLSelectElement>(null)

    useEffect(() => {
        supabase.from('products').select('*').order('name').then(({ data }) => {
            if (data) setProducts(data)
        })
    }, [])

    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(''), 3000)
    }

    const updateLine = (id: string, field: keyof OrderLine, value: string) => {
        setLines(prev => prev.map(line => {
            if (line.id !== id) return line
            const updated = { ...line, [field]: value }

            if (field === 'productId' && value) {
                const product = products.find(p => p.id === value)
                if (product) {
                    updated.productName = product.name
                    updated.unit = product.common_unit
                    updated.divisionFactor = product.conversion_factor > 1 ? String(product.conversion_factor) : ''
                }
            }

            const qty = parseFloat(updated.quantity) || 0
            const cost = parseFloat(updated.unitCost) || 0
            updated.total = qty * cost

            const div = parseInt(updated.divisionFactor) || 0
            if (div > 0 && qty > 0) {
                updated.pricePerUnit = updated.total / (qty * div)
            } else {
                updated.pricePerUnit = null
            }

            return updated
        }))
    }

    const addLine = () => {
        setLines(prev => [...prev, newLine()])
        setTimeout(() => lastRowRef.current?.focus(), 100)
    }

    const removeLine = (id: string) => {
        if (lines.length <= 1) return
        setLines(prev => prev.filter(l => l.id !== id))
    }

    const grandTotal = lines.reduce((sum, l) => sum + l.total, 0)

    const handleSave = async () => {
        const validLines = lines.filter(l => l.productId && l.quantity && l.unitCost)
        if (validLines.length === 0) { showToast('⚠️ Adicione pelo menos 1 item!'); return }
        if (!supplierName.trim()) { showToast('⚠️ Escreva o nome do fornecedor!'); return }

        setSaving(true)
        try {
            const { data: trans, error: tErr } = await supabase
                .from('transactions')
                .insert({
                    supplier_name: supplierName.trim(),
                    total_amount: grandTotal,
                    status: 'COMPLETED'
                })
                .select()
                .single()

            if (tErr) throw tErr

            const items = validLines.map(l => ({
                transaction_id: trans.id,
                product_id: l.productId,
                quantity: parseFloat(l.quantity),
                unit_price: parseFloat(l.unitCost),
                total: l.total,
                division_factor: parseInt(l.divisionFactor) || null,
                unit_price_divided: l.pricePerUnit
            }))

            const { error: iErr } = await supabase.from('transaction_items').insert(items)
            if (iErr) throw iErr

            showToast('✅ Pedido salvo com sucesso!')
            setSupplierName('')
            setLines([newLine()])
        } catch (err) {
            console.error(err)
            showToast('❌ Erro ao salvar!')
        } finally {
            setSaving(false)
        }
    }

    const generateWhatsAppText = () => {
        const validLines = lines.filter(l => l.productId && l.total > 0)
        if (validLines.length === 0) return

        const date = new Date().toLocaleDateString('pt-BR')
        let text = `📋 *Pedido ${supplierName || 'Sem Nome'}* - ${date}\n`
        text += `─────────────────\n`

        validLines.forEach(l => {
            text += `${l.quantity} ${l.unit}  ${l.productName}   R$ ${parseFloat(l.unitCost).toFixed(2)} = *R$ ${l.total.toFixed(2)}*`
            if (l.pricePerUnit !== null) {
                text += `  (d/${l.divisionFactor} = R$ ${l.pricePerUnit.toFixed(2)}/un)`
            }
            text += '\n'
        })

        text += `─────────────────\n`
        text += `*TOTAL: R$ ${grandTotal.toFixed(2)}*`

        navigator.clipboard.writeText(text)
        showToast('📋 Copiado para o WhatsApp!')
    }

    const handlePrint = () => window.print()

    return (
        <div>
            <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                <ClipboardList size={28} color="var(--green)" />
                <h2 style={{ fontSize: 24, fontWeight: 800 }}>Novo Pedido</h2>
            </div>

            {/* Supplier Name */}
            <div className="card" style={{ marginBottom: 16 }}>
                <label className="label">Nome do Fornecedor / Pedido</label>
                <input
                    className="input supplier-input"
                    value={supplierName}
                    onChange={e => setSupplierName(e.target.value)}
                    placeholder="Ex: Pedido Gedalias, Fornecedor João..."
                    style={{ fontSize: 20, fontWeight: 700 }}
                />
            </div>

            {/* Spreadsheet Table */}
            <div className="table-container" style={{ marginBottom: 16 }}>
                <table>
                    <thead>
                        <tr>
                            <th style={{ width: 80 }}>QTD</th>
                            <th style={{ width: 90 }}>Unidade</th>
                            <th>Mercadoria</th>
                            <th style={{ width: 120 }}>Custo Un.</th>
                            <th style={{ width: 90 }}>d/ (div)</th>
                            <th style={{ width: 120 }} className="text-right">Total</th>
                            <th style={{ width: 50 }}></th>
                        </tr>
                    </thead>
                    <tbody>
                        {lines.map((line, idx) => (
                            <tr key={line.id}>
                                <td>
                                    <input
                                        className="input input-sm"
                                        type="number"
                                        value={line.quantity}
                                        onChange={e => updateLine(line.id, 'quantity', e.target.value)}
                                        placeholder="0"
                                        style={{ textAlign: 'center', fontWeight: 700 }}
                                    />
                                </td>
                                <td>
                                    <span className="badge badge-blue" style={{ fontSize: 14, padding: '6px 12px' }}>
                                        {line.unit || '—'}
                                    </span>
                                </td>
                                <td>
                                    <select
                                        className="input input-sm"
                                        ref={idx === lines.length - 1 ? lastRowRef : undefined}
                                        value={line.productId}
                                        onChange={e => updateLine(line.id, 'productId', e.target.value)}
                                    >
                                        <option value="">Selecione...</option>
                                        {products.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </td>
                                <td>
                                    <input
                                        className="input input-sm"
                                        type="number"
                                        value={line.unitCost}
                                        onChange={e => updateLine(line.id, 'unitCost', e.target.value)}
                                        placeholder="0,00"
                                        style={{ textAlign: 'right' }}
                                        onKeyDown={e => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault()
                                                if (idx === lines.length - 1) addLine()
                                            }
                                        }}
                                    />
                                </td>
                                <td>
                                    <input
                                        className="input input-sm"
                                        type="number"
                                        value={line.divisionFactor}
                                        onChange={e => updateLine(line.id, 'divisionFactor', e.target.value)}
                                        placeholder="—"
                                        style={{ textAlign: 'center', color: 'var(--orange)' }}
                                    />
                                </td>
                                <td className="text-right" style={{ fontWeight: 800, fontSize: 17 }}>
                                    {line.total > 0 ? `R$ ${line.total.toFixed(2)}` : '—'}
                                    {line.pricePerUnit !== null && (
                                        <div style={{ fontSize: 11, color: 'var(--orange)', fontWeight: 600 }}>
                                            d/{line.divisionFactor} = R$ {line.pricePerUnit.toFixed(2)}/un
                                        </div>
                                    )}
                                </td>
                                <td>
                                    {lines.length > 1 && (
                                        <button
                                            className="btn btn-outline btn-sm"
                                            onClick={() => removeLine(line.id)}
                                            style={{ color: 'var(--red)', padding: 6, minHeight: 32 }}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Add Line Button */}
            <button className="btn btn-outline add-line-btn" onClick={addLine} style={{ width: '100%', marginBottom: 24, borderStyle: 'dashed' }}>
                <Plus size={20} /> Adicionar Linha
            </button>

            {/* Footer: Total + Actions */}
            <div className="card no-print order-footer" style={{ position: 'sticky', bottom: 0, zIndex: 10 }}>
                <div className="order-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                    <div>
                        <span style={{ fontSize: 14, color: 'var(--gray-500)', fontWeight: 600 }}>TOTAL GERAL</span>
                        <div className="order-footer-total" style={{ fontSize: 32, fontWeight: 900, color: 'var(--green)' }}>
                            R$ {grandTotal.toFixed(2)}
                        </div>
                    </div>
                    <div className="order-footer-actions" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                        <button className="btn btn-green btn-lg" onClick={handleSave} disabled={saving}>
                            <Save size={22} /> {saving ? 'Salvando...' : 'Salvar Pedido'}
                        </button>
                        <button className="btn btn-blue" onClick={handlePrint}>
                            <Printer size={20} /> Imprimir PDF
                        </button>
                        <button className="btn btn-outline" onClick={generateWhatsAppText}>
                            <MessageCircle size={20} /> Copiar p/ WhatsApp
                        </button>
                    </div>
                </div>
            </div>

            {toast && <div className="toast">{toast}</div>}
        </div>
    )
}
