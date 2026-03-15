import { useState, useEffect } from 'react';

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/products')
      .then(r => r.json())
      .then(data => {
        setProducts(data.products || []);
        setLoading(false);
      });
  }, []);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const grouped = filtered.reduce((acc, p) => {
    const cat = p.category || 'General';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(p);
    return acc;
  }, {});

  return (
    <div style={styles.container}>
      <input
        style={styles.search}
        placeholder="🔍 Search products..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />
      {loading ? (
        <div style={styles.center}>Loading products...</div>
      ) : Object.keys(grouped).length === 0 ? (
        <div style={styles.center}>No products found</div>
      ) : (
        Object.entries(grouped).map(([category, items]) => (
          <div key={category}>
            <div style={styles.categoryHeader}>{category}</div>
            {items.map(p => (
              <div key={p.id} style={styles.productCard}>
                <div>
                  <div style={styles.productName}>{p.name}</div>
                  <div style={styles.productUnit}>{p.unit}</div>
                </div>
                <div style={styles.productPrice}>₹{p.price}</div>
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}

const styles = {
  container: { flex: 1, overflowY: 'auto', padding: 16 },
  search: {
    width: '100%', padding: '10px 14px', borderRadius: 10,
    border: '1px solid #E5E7EB', fontSize: 14, marginBottom: 12,
    outline: 'none',
  },
  center: { textAlign: 'center', padding: 40, color: '#9CA3AF' },
  categoryHeader: {
    fontSize: 12, fontWeight: '700', color: '#6B7280',
    textTransform: 'uppercase', letterSpacing: 0.5,
    padding: '8px 0 4px',
  },
  productCard: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '12px 0', borderBottom: '1px solid #F3F4F6',
  },
  productName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  productUnit: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  productPrice: { fontSize: 16, fontWeight: '700', color: '#2563EB' },
};