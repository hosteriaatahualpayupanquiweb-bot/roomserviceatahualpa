import { useState, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { AdminButton, AdminCard, AdminInput, AdminSelect, AdminTextarea, AdminBadge } from '../../admin/ui';
import { Modal } from '../../shared/ui';
import type { Category, Product, Modifier, Tag, Allergen } from '../../shared/types';

const TAGS: Tag[] = ['vegano','sin_gluten','picante','recomendado','lacteos','huevo','mariscos','frutos_secos'];
const ALLERGENS: Allergen[] = ['gluten','lacteos','huevo','mariscos','soja','frutos_secos','pescado','mostaza'];

export function AdminMenu() {
  const [tab, setTab] = useState<'cats' | 'prods'>('cats');
  const [cats, setCats] = useState<Category[]>([]);
  const [prods, setProds] = useState<Product[]>([]);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [filterCat, setFilterCat] = useState<string>('all');
  const [q, setQ] = useState('');

  const reload = async () => {
    await repo.refresh();
    setCats(repo.getCategories()); setProds(repo.getProducts());
  };
  useEffect(() => { reload(); }, []);

  const moveCat = async (id: string, dir: -1 | 1) => {
    const sorted = [...cats].sort((a, b) => a.sort - b.sort);
    const idx = sorted.findIndex(c => c.id === id);
    const ni = idx + dir;
    if (ni < 0 || ni >= sorted.length) return;
    const a = sorted[idx], b = sorted[ni];
    const tmp = a.sort; a.sort = b.sort; b.sort = tmp;
    await repo.saveCategories(cats.map(c => c.id === a.id ? a : c.id === b.id ? b : c));
    await reload();
  };
  const moveProd = async (id: string, dir: -1 | 1) => {
    const list = prods.filter(p => filterCat === 'all' || p.categoryId === filterCat);
    const sorted = [...list].sort((a, b) => a.sort - b.sort);
    const idx = sorted.findIndex(p => p.id === id);
    const ni = idx + dir;
    if (ni < 0 || ni >= sorted.length) return;
    const a = sorted[idx], b = sorted[ni];
    const tmp = a.sort; a.sort = b.sort; b.sort = tmp;
    await repo.saveProducts(prods.map(p => p.id === a.id ? a : p.id === b.id ? b : p));
    await reload();
  };

  const saveCat = async (c: Category) => {
    const list = cats.map(x => x.id === c.id ? c : x);
    if (!cats.find(x => x.id === c.id)) list.push(c);
    await repo.saveCategories(list); await reload(); setEditingCat(null);
  };
  const removeCat = async (id: string) => { await repo.deleteCategory(id); await reload(); };

  const saveProd = async (p: Product) => {
    if (p.featured) {
      const others = prods.filter(x => x.id !== p.id && x.featured).length;
      if (others >= 6) { alert('MÃƒÂ¡ximo 6 productos destacados'); p.featured = false; }
    }
    p.updatedAt = new Date().toISOString();
    const list = prods.map(x => x.id === p.id ? p : x);
    if (!prods.find(x => x.id === p.id)) list.push(p);
    await repo.saveProducts(list); await reload(); setEditingProd(null);
  };
  const removeProd = async (id: string) => { await repo.deleteProduct(id); await reload(); };
  const toggleAvail = async (id: string) => {
    const p = prods.find(x => x.id === id)!;
    p.available = !p.available; p.updatedAt = new Date().toISOString();
    await repo.saveProducts(prods.map(x => x.id === id ? p : x)); await reload();
  };

  const filteredProds = prods
    .filter(p => filterCat === 'all' || p.categoryId === filterCat)
    .filter(p => !q || p.name.es.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="font-serif text-3xl text-slate-900">MenÃƒÂº</h1>
          <p className="text-sm text-slate-500">{cats.length} categorÃƒÂ­as Ã‚Â· {prods.length} productos</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={() => setTab('cats')} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'cats' ? 'bg-brand-deep text-white' : 'bg-slate-100 text-slate-900'}`}>CategorÃƒÂ­as</button>
        <button onClick={() => setTab('prods')} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'prods' ? 'bg-brand-deep text-white' : 'bg-slate-100 text-slate-900'}`}>Productos</button>
      </div>

      {tab === 'cats' && (
        <>
          <AdminButton onClick={() => setEditingCat({ id: 'cat_' + Date.now(), name: { es: '', en: '', pt: '' }, sort: cats.length + 1, active: true })}>+ Nueva categorÃƒÂ­a</AdminButton>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {cats.sort((a,b) => a.sort - b.sort).map(c => (
              <AdminCard key={c.id} className="p-4 flex gap-3">
                <div className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                  {c.image ? <img src={c.image} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-500">Ã°Å¸â€œÂ</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 truncate">{c.name.es || '(sin nombre)'}</span>
                    <AdminBadge color={c.active ? 'leaf' : 'muted'}>{c.active ? 'Activa' : 'Inactiva'}</AdminBadge>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Orden {c.sort} Ã‚Â· {c.availableFrom ?? 'Ã¢â‚¬â€'} a {c.availableTo ?? 'Ã¢â‚¬â€'}</div>
                  <div className="flex gap-1 mt-2">
                    <button onClick={() => moveCat(c.id, -1)} className="px-2 py-1 rounded bg-slate-100 text-xs">Ã¢â€“Â²</button>
                    <button onClick={() => moveCat(c.id, 1)} className="px-2 py-1 rounded bg-slate-100 text-xs">Ã¢â€“Â¼</button>
                    <AdminButton variant="ghost" onClick={() => setEditingCat(c)}>Editar</AdminButton>
                    <AdminButton variant="danger" onClick={() => removeCat(c.id)}>Ã¢Å“â€¢</AdminButton>
                  </div>
                </div>
              </AdminCard>
            ))}
          </div>
        </>
      )}

      {tab === 'prods' && (
        <>
          <div className="flex gap-2 flex-wrap items-center">
            <AdminSelect value={filterCat} onChange={(e: any) => setFilterCat(e.target.value)} className="w-56">
              <option value="all">Todas las categorÃƒÂ­as</option>
              {cats.map(c => <option key={c.id} value={c.id}>{c.name.es}</option>)}
            </AdminSelect>
            <AdminInput placeholder="Buscar producto..." value={q} onChange={(e: any) => setQ(e.target.value)} className="w-64" />
            <AdminButton onClick={() => setEditingProd({
              id: 'prod_' + Date.now(), categoryId: cats[0]?.id ?? '', name: { es: '', en: '', pt: '' }, description: { es: '', en: '', pt: '' },
              price: 0, unit: { es: 'porciÃƒÂ³n', en: 'portion', pt: 'porÃƒÂ§ÃƒÂ£o' }, tags: [], allergens: [], modifiers: [], available: true, sort: prods.length + 1,
              createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
            })}>+ Nuevo producto</AdminButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredProds.map(p => (
              <AdminCard key={p.id} className="p-3 flex gap-3">
                <div className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                  {p.photo ? <img src={p.photo} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center">Ã°Å¸ÂÂ½Ã¯Â¸Â</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 truncate">{p.name.es || '(sin nombre)'}</span>
                    {p.featured && <AdminBadge color="amber">Ã¢Â­Â</AdminBadge>}
                    <AdminBadge color={p.available ? 'leaf' : 'red'}>{p.available ? 'Disponible' : 'Agotado'}</AdminBadge>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">${p.price.toLocaleString('es-AR')} Ã‚Â· {cats.find(c => c.id === p.categoryId)?.name.es}</div>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    <button onClick={() => moveProd(p.id, -1)} className="px-2 py-1 rounded bg-slate-100 text-xs">Ã¢â€“Â²</button>
                    <button onClick={() => moveProd(p.id, 1)} className="px-2 py-1 rounded bg-slate-100 text-xs">Ã¢â€“Â¼</button>
                    <AdminButton variant="ghost" onClick={() => toggleAvail(p.id)}>{p.available ? 'Agotar' : 'Activar'}</AdminButton>
                    <AdminButton variant="ghost" onClick={() => setEditingProd(p)}>Editar</AdminButton>
                    <AdminButton variant="danger" onClick={() => removeProd(p.id)}>Ã¢Å“â€¢</AdminButton>
                  </div>
                </div>
              </AdminCard>
            ))}
          </div>
        </>
      )}

      <Modal open={!!editingCat} onClose={() => setEditingCat(null)} title="CategorÃƒÂ­a">
        {editingCat && <CatForm cat={editingCat} onSave={saveCat} onCancel={() => setEditingCat(null)} />}
      </Modal>
      <Modal open={!!editingProd} onClose={() => setEditingProd(null)} title="Producto">
        {editingProd && <ProdForm prod={editingProd} cats={cats} onSave={saveProd} onCancel={() => setEditingProd(null)} featuredCount={prods.filter(p => p.featured && p.id !== editingProd.id).length} />}
      </Modal>
    </div>
  );
}

function CatForm({ cat, onSave, onCancel }: any) {
  const [c, setC] = useState(cat);
  return (
    <div className="space-y-3">
      <AdminInput placeholder="Nombre ES" value={c.name.es} onChange={(e: any) => setC({ ...c, name: { ...c.name, es: e.target.value } })} />
      <AdminInput placeholder="Nombre EN" value={c.name.en} onChange={(e: any) => setC({ ...c, name: { ...c.name, en: e.target.value } })} />
      <AdminInput placeholder="Nombre PT" value={c.name.pt} onChange={(e: any) => setC({ ...c, name: { ...c.name, pt: e.target.value } })} />
      <AdminInput type="number" placeholder="Orden" value={c.sort} onChange={(e: any) => setC({ ...c, sort: Number(e.target.value) })} />
      <div className="flex gap-2">
        <AdminInput placeholder="Desde (HH:mm)" value={c.availableFrom ?? ''} onChange={(e: any) => setC({ ...c, availableFrom: e.target.value })} />
        <AdminInput placeholder="Hasta (HH:mm)" value={c.availableTo ?? ''} onChange={(e: any) => setC({ ...c, availableTo: e.target.value })} />
      </div>
      <AdminInput placeholder="URL de imagen" value={c.image ?? ''} onChange={(e: any) => setC({ ...c, image: e.target.value })} />
      {c.image && <img src={c.image} alt="" className="w-24 h-24 object-cover rounded-lg" />}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.active} onChange={e => setC({ ...c, active: e.target.checked })} /> Activa</label>
      <div className="flex gap-2 justify-end">
        <AdminButton variant="ghost" onClick={onCancel}>Cancelar</AdminButton>
        <AdminButton onClick={() => onSave(c)}>Guardar</AdminButton>
      </div>
    </div>
  );
}

function ProdForm({ prod, cats, onSave, onCancel, featuredCount = 0 }: any) {
  const [p, setP] = useState(prod);
  const onPhoto = (e: any) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => setP((prev: any) => ({ ...prev, photo: r.result as string }));
    r.readAsDataURL(f);
  };
  const toggleTag = (tag: Tag) => setP((prev: any) => ({
    ...prev, tags: prev.tags.includes(tag) ? prev.tags.filter((t: Tag) => t !== tag) : [...prev.tags, tag],
  }));
  const toggleAllergen = (a: Allergen) => setP((prev: any) => ({
    ...prev, allergens: prev.allergens.includes(a) ? prev.allergens.filter((x: Allergen) => x !== a) : [...prev.allergens, a],
  }));
  const addMod = () => setP((prev: any) => ({
    ...prev, modifiers: [...prev.modifiers, { id: 'm_' + Date.now(), name: { es: '', en: '', pt: '' }, type: 'extra', priceDelta: 0 }],
  }));
  const updateMod = (id: string, patch: any) => setP((prev: any) => ({
    ...prev, modifiers: prev.modifiers.map((m: Modifier) => m.id === id ? { ...m, ...patch } : m),
  }));
  const removeMod = (id: string) => setP((prev: any) => ({ ...prev, modifiers: prev.modifiers.filter((m: Modifier) => m.id !== id) }));

  return (
    <div className="space-y-3 max-h-[70vh] overflow-auto">
      <AdminSelect value={p.categoryId} onChange={(e: any) => setP({ ...p, categoryId: e.target.value })}>
        {cats.map((c: Category) => <option key={c.id} value={c.id}>{c.name.es}</option>)}
      </AdminSelect>
      <AdminInput placeholder="Nombre ES" value={p.name.es} onChange={(e: any) => setP({ ...p, name: { ...p.name, es: e.target.value } })} />
      <AdminInput placeholder="Nombre EN" value={p.name.en} onChange={(e: any) => setP({ ...p, name: { ...p.name, en: e.target.value } })} />
      <AdminInput placeholder="Nombre PT" value={p.name.pt} onChange={(e: any) => setP({ ...p, name: { ...p.name, pt: e.target.value } })} />
      <AdminTextarea placeholder="DescripciÃƒÂ³n ES" value={p.description.es} onChange={(e: any) => setP({ ...p, description: { ...p.description, es: e.target.value } })} />
      <AdminTextarea placeholder="DescripciÃƒÂ³n EN" value={p.description.en} onChange={(e: any) => setP({ ...p, description: { ...p.description, en: e.target.value } })} />
      <AdminTextarea placeholder="DescripciÃƒÂ³n PT" value={p.description.pt} onChange={(e: any) => setP({ ...p, description: { ...p.description, pt: e.target.value } })} />
      <div className="flex gap-2">
        <AdminInput type="number" placeholder="Precio" value={p.price} onChange={(e: any) => setP({ ...p, price: Number(e.target.value) })} />
        <AdminInput placeholder="Unidad ES" value={p.unit.es} onChange={(e: any) => setP({ ...p, unit: { ...p.unit, es: e.target.value } })} />
      </div>
      <div>
        <label className="text-sm font-semibold">Foto</label>
        <input type="file" accept="image/*" onChange={onPhoto} className="block mt-1 text-sm" />
        {p.photo && <img src={p.photo} alt="" className="mt-2 w-24 h-24 object-cover rounded-lg" />}
      </div>
      <div>
        <div className="text-sm font-semibold mb-1">Tags</div>
        <div className="flex flex-wrap gap-1">{TAGS.map(tag => (
          <button key={tag} onClick={() => toggleTag(tag)} className={`px-2 py-1 rounded-full text-xs ${p.tags.includes(tag) ? 'bg-brand-leaf text-white' : 'bg-slate-100'}`}>{tag}</button>
        ))}</div>
      </div>
      <div>
        <div className="text-sm font-semibold mb-1">AlÃƒÂ©rgenos</div>
        <div className="flex flex-wrap gap-1">{ALLERGENS.map(a => (
          <button key={a} onClick={() => toggleAllergen(a)} className={`px-2 py-1 rounded-full text-xs ${p.allergens.includes(a) ? 'bg-brand-red text-white' : 'bg-slate-100'}`}>{a}</button>
        ))}</div>
      </div>
      <div>
        <div className="flex justify-between items-center mb-1">
          <div className="text-sm font-semibold">Modificadores</div>
          <AdminButton variant="ghost" onClick={addMod}>+ Mod</AdminButton>
        </div>
        <div className="space-y-2">
          {p.modifiers.map((m: Modifier) => (
            <div key={m.id} className="border rounded-lg p-2 space-y-1">
              <AdminInput placeholder="Nombre ES" value={m.name.es} onChange={(e: any) => updateMod(m.id, { name: { ...m.name, es: e.target.value } })} />
              <AdminInput placeholder="Nombre EN" value={m.name.en} onChange={(e: any) => updateMod(m.id, { name: { ...m.name, en: e.target.value } })} />
              <AdminInput placeholder="Nombre PT" value={m.name.pt} onChange={(e: any) => updateMod(m.id, { name: { ...m.name, pt: e.target.value } })} />
              <div className="flex gap-2">
                <AdminSelect value={m.type} onChange={(e: any) => updateMod(m.id, { type: e.target.value })}>
                  <option value="remove">Quitar</option><option value="extra">Extra</option>
                </AdminSelect>
                <AdminInput type="number" placeholder="Delta precio" value={m.priceDelta} onChange={(e: any) => updateMod(m.id, { priceDelta: Number(e.target.value) })} />
                <AdminButton variant="danger" onClick={() => removeMod(m.id)}>Ã¢Å“â€¢</AdminButton>
              </div>
            </div>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.available} onChange={e => setP({ ...p, available: e.target.checked })} /> Disponible</label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={!!p.featured} disabled={!p.featured && featuredCount >= 6} onChange={e => setP({ ...p, featured: e.target.checked })} />
        Destacado (favorito de la casa) {!p.featured && featuredCount >= 6 ? '(mÃƒÂ¡ximo 6)' : ''}
      </label>
      <AdminInput type="number" placeholder="Orden" value={p.sort} onChange={(e: any) => setP({ ...p, sort: Number(e.target.value) })} />
      <div className="flex gap-2 justify-end">
        <AdminButton variant="ghost" onClick={onCancel}>Cancelar</AdminButton>
        <AdminButton onClick={() => onSave(p)}>Guardar</AdminButton>
      </div>
    </div>
  );
}