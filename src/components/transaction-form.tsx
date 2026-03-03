import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Trash2, Save, X, User, Search } from 'lucide-react';

interface Product {
    id: string;
    name: string;
    common_unit: string;
}

interface Entity {
    id: string;
    name: string;
    type: string;
}

interface ItemLine {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    total: number;
}

export const TransactionForm = ({ onClose }: { onClose: () => void }) => {
    const [entities, setEntities] = useState<Entity[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [selectedEntity, setSelectedEntity] = useState<string>('');
    const [items, setItems] = useState<ItemLine[]>([]);
    const [loading, setLoading] = useState(false);

    // Form State
    const [currentProduct, setCurrentProduct] = useState<string>('');
    const [currentQty, setCurrentQty] = useState<string>('');
    const [currentPrice, setCurrentPrice] = useState<string>('');

    const qtyRef = useRef<HTMLInputElement>(null);
    const priceRef = useRef<HTMLInputElement>(null);
    const productRef = useRef<HTMLSelectElement>(null);

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        const { data: entData } = await supabase.from('entities').select('*');
        const { data: prodData } = await supabase.from('products').select('*');
        if (entData) setEntities(entData);
        if (prodData) setProducts(prodData);
    };

    const addItem = () => {
        if (!currentProduct || !currentQty || !currentPrice) return;

        const product = products.find(p => p.id === currentProduct);
        if (!product) return;

        const newItem: ItemLine = {
            productId: product.id,
            productName: product.name,
            quantity: parseFloat(currentQty),
            unitPrice: parseFloat(currentPrice),
            total: parseFloat(currentQty) * parseFloat(currentPrice)
        };

        setItems([...items, newItem]);

        // Reset and refocus
        setCurrentProduct('');
        setCurrentQty('');
        setCurrentPrice('');
        productRef.current?.focus();
    };

    const calculateTotal = () => items.reduce((sum, item) => sum + item.total, 0);

    const saveTransaction = async () => {
        if (!selectedEntity || items.length === 0) return;
        setLoading(true);

        try {
            const { data: trans, error: transErr } = await supabase
                .from('transactions')
                .insert({
                    entity_id: selectedEntity,
                    total_amount: calculateTotal(),
                    payment_method: 'CASH', // Default for now
                    status: 'COMPLETED'
                })
                .select()
                .single();

            if (transErr) throw transErr;

            const itemsToInsert = items.map(item => ({
                transaction_id: trans.id,
                product_id: item.productId,
                quantity: item.quantity,
                unit_price: item.unitPrice,
                total: item.total
            }));

            const { error: itemsErr } = await supabase.from('transaction_items').insert(itemsToInsert);
            if (itemsErr) throw itemsErr;

            onClose();
        } catch (err) {
            console.error(err);
            alert('Erro ao salvar transação');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-background border rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh]">
                <div className="p-6 border-b flex justify-between items-center bg-card">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <Plus className="w-6 h-6 text-primary" />
                        Novo Lançamento Rápido
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-muted rounded-full">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
                    {/* Left Side: Entry Form */}
                    <div className="w-full md:w-1/2 p-6 border-r space-y-6 overflow-y-auto">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold flex items-center gap-2">
                                <User className="w-4 h-4" /> Cliente / Fornecedor
                            </label>
                            <select
                                value={selectedEntity}
                                onChange={(e) => setSelectedEntity(e.target.value)}
                                className="w-full p-2 bg-card border rounded-lg outline-none focus:ring-2 focus:ring-primary"
                            >
                                <option value="">Selecione...</option>
                                {entities.map(e => (
                                    <option key={e.id} value={e.id}>{e.name} ({e.type})</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-4 p-4 bg-muted/30 rounded-xl border border-dashed border-primary/20">
                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold uppercase text-muted-foreground">Produto</label>
                                    <select
                                        ref={productRef}
                                        value={currentProduct}
                                        onChange={(e) => {
                                            setCurrentProduct(e.target.value);
                                            qtyRef.current?.focus();
                                        }}
                                        className="w-full p-2 bg-card border rounded-lg outline-none"
                                    >
                                        <option value="">Selecione o Produto...</option>
                                        {products.map(p => (
                                            <option key={p.id} value={p.id}>{p.name} ({p.common_unit})</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold uppercase text-muted-foreground">Qtde</label>
                                        <input
                                            ref={qtyRef}
                                            type="number"
                                            value={currentQty}
                                            onChange={(e) => setCurrentQty(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && priceRef.current?.focus()}
                                            className="w-full p-2 bg-card border rounded-lg outline-none"
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold uppercase text-muted-foreground">Preço Un.</label>
                                        <input
                                            ref={priceRef}
                                            type="number"
                                            value={currentPrice}
                                            onChange={(e) => setCurrentPrice(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && addItem()}
                                            className="w-full p-2 bg-card border rounded-lg outline-none"
                                            placeholder="R$ 0.00"
                                        />
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={addItem}
                                className="w-full py-2 bg-primary/10 text-primary border border-primary/20 rounded-lg font-bold hover:bg-primary hover:text-white transition-all"
                            >
                                Adicionar Item (ENTER)
                            </button>
                        </div>
                    </div>

                    {/* Right Side: Order Review */}
                    <div className="w-full md:w-1/2 p-6 bg-muted/10 flex flex-col">
                        <h3 className="font-bold flex items-center justify-between mb-4 text-slate-500 uppercase text-xs tracking-widest">
                            Itens do Pedido
                            <span className="bg-primary/20 text-primary px-2 py-0.5 rounded-full">{items.length} items</span>
                        </h3>

                        <div className="flex-1 overflow-y-auto space-y-2">
                            {items.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 bg-card border rounded-lg group shadow-sm">
                                    <div className="flex flex-col">
                                        <span className="font-semibold text-sm">{item.productName}</span>
                                        <span className="text-xs text-muted-foreground">{item.quantity} x R$ {item.unitPrice.toFixed(2)}</span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className="font-bold text-sm">R$ {item.total.toFixed(2)}</span>
                                        <button
                                            onClick={() => setItems(items.filter((_, i) => i !== idx))}
                                            className="p-1 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {items.length === 0 && (
                                <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-2 opacity-40">
                                    <Search className="w-12 h-12" />
                                    <p className="text-sm font-medium">Nenhum item adicionado ainda</p>
                                </div>
                            )}
                        </div>

                        <div className="mt-6 pt-6 border-t space-y-4">
                            <div className="flex justify-between items-center text-lg font-black uppercase">
                                <span>Total</span>
                                <span className="text-2xl text-primary">R$ {calculateTotal().toFixed(2)}</span>
                            </div>
                            <button
                                disabled={loading || items.length === 0 || !selectedEntity}
                                onClick={saveTransaction}
                                className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-black text-lg shadow-xl hover:opacity-95 disabled:grayscale disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2"
                            >
                                <Save className="w-6 h-6" />
                                {loading ? 'SALVANDO...' : 'FINALIZAR LANÇAMENTO'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
