import { useMemo, useState } from 'react';
import {
  Plus, Search, Star, ChevronUp, ChevronDown, Pencil, Trash2,
  Clock, UtensilsCrossed, Eye, EyeOff, Upload, Layers,
} from 'lucide-react';
import {
  useActualizarCategoria, useActualizarProducto, useCatalogo, useEliminarCategoria,
  useEliminarProducto, useGuardarCategoria, useGuardarProducto,
} from '../../data/consultas';
import { money } from '../../lib/utils';
import { AvisoError, Button, Card, Input, Select, Modal, Textarea, cn, Cargando } from '../../shared/ui';
import type { Category, Product, Modifier, Tag, Allergen, Lang } from '../../shared/types';

const TAGS: Tag[] = ['vegano', 'sin_gluten', 'picante', 'recomendado', 'lacteos', 'huevo', 'mariscos', 'frutos_secos'];
const ALLERGENS: Allergen[] = ['gluten', 'lacteos', 'huevo', 'mariscos', 'soja', 'frutos_secos', 'pescado', 'mostaza'];

export function AdminMenu() {
  const catalogo = useCatalogo();
  const guardarCat = useGuardarCategoria();
  const actualizarCat = useActualizarCategoria();
  const eliminarCat = useEliminarCategoria();
  const guardarProd = useGuardarProducto();
  const eliminarProd = useEliminarProducto();
  const actualizarProd = useActualizarProducto();

  const cats = useMemo(() => [...(catalogo.data?.categorias ?? [])].sort((a, b) => a.sort - b.sort), [catalogo.data]);
  const prods = useMemo(() => [...(catalogo.data?.productos ?? [])].sort((a, b) => a.sort - b.sort), [catalogo.data]);

  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [q, setQ] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [editingProd, setEditingProd] = useState<Product | null>(null);

  const mover = <T extends { id: string; sort: number }>(list: T[], id: string, dir: -1 | 1, aplicar: (a: T, b: T) => void) => {
    const sorted = [...list].sort((a, b) => a.sort - b.sort);
    const idx = sorted.findIndex(x => x.id === id);
    const ni = idx + dir;
    if (ni < 0 || ni >= sorted.length) return;
    aplicar(sorted[idx], sorted[ni]);
  };

  const moveCat = (id: string, dir: -1 | 1) =>
    mover(cats, id, dir, (a, b) => {
      actualizarCat.mutate({ id: a.id, cambio: { sort: b.sort } });
      actualizarCat.mutate({ id: b.id, cambio: { sort: a.sort } });
    });

  const moveProd = (id: string, dir: -1 | 1) => {
    const scope = prods.filter(p => selectedCat === 'all' || p.categoryId === selectedCat);
    mover(scope, id, dir, (a, b) => {
      actualizarProd.mutate({ id: a.id, cambio: { sort: b.sort } });
      actualizarProd.mutate({ id: b.id, cambio: { sort: a.sort } });
    });
  };

  const saveCat = (c: Category) => {
    guardarCat.mutate(c, { onSuccess: () => setEditingCat(null) });
  };

  const removeCat = (id: string) => {
    const count = prods.filter(p => p.categoryId === id).length;
    if (count > 0 && !confirm(`Esta categoría tiene ${count} productos asociados. ¿Eliminarla igual?`)) return;
    eliminarCat.mutate(id);
    if (selectedCat === id) setSelectedCat('all');
  };

  const saveProd = (p: Product) => {
    if (p.featured) {
      const others = prods.filter(x => x.id !== p.id && x.featured).length;
      if (others >= 6) { alert('Máximo 6 productos destacados'); p.featured = false; }
    }
    guardarProd.mutate(p, { onSuccess: () => setEditingProd(null) });
  };

  const removeProd = (id: string) => {
    if (!confirm('¿Eliminar este producto?')) return;
    eliminarProd.mutate(id);
  };

  const toggleAvail = (id: string) => {
    const cur = prods.find(p => p.id === id);
    if (!cur) return;
    actualizarProd.mutate({ id, cambio: { available: !cur.available } });
  };

  const toggleFeatured = (id: string) => {
    const cur = prods.find(p => p.id === id);
    if (!cur) return;
    if (!cur.featured && prods.filter(p => p.featured).length >= 6) {
      alert('Máximo 6 productos destacados');
      return;
    }
    actualizarProd.mutate({ id, cambio: { featured: !cur.featured } });
  };

  const changeCategory = (prodId: string, categoryId: string) => {
    actualizarProd.mutate({ id: prodId, cambio: { categoryId } });
  };

  const openNewProduct = () => {
    const targetCat = selectedCat === 'all' ? (cats[0]?.id ?? '') : selectedCat;
    setEditingProd({
      id: '',
      categoryId: targetCat,
      name: { es: '', en: '', pt: '' },
      description: { es: '', en: '', pt: '' },
      price: 0,
      unit: { es: 'porción', en: 'portion', pt: 'porção' },
      tags: [],
      allergens: [],
      modifiers: [],
      available: true,
      featured: false,
      prepMinutes: 20,
      sort: prods.length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  const filteredProds = prods.filter(p => {
    const matchCat = selectedCat === 'all' || p.categoryId === selectedCat;
    const matchQ = !q.trim() || p.name.es.toLowerCase().includes(q.toLowerCase()) || p.description.es.toLowerCase().includes(q.toLowerCase());
    return matchCat && matchQ;
  });

  if (catalogo.isPending) return <Cargando />;
  if (catalogo.isError) return <AvisoError error={catalogo.error} onRetry={() => void catalogo.refetch()} />;

  const activeCatObj = cats.find(c => c.id === selectedCat);
  const availCount = prods.filter(p => p.available).length;
  const featCount = prods.filter(p => p.featured).length;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow text-brand-terracotta">
            {cats.length} categorías · {availCount}/{prods.length} disponibles · {featCount} destacados
          </div>
          <h1 className="font-serif text-3xl text-ink">Gestión de Carta</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => setEditingCat({
            id: '', name: { es: '', en: '', pt: '' },
            description: { es: '', en: '', pt: '' }, sort: cats.length + 1,
            availableFrom: '07:00', availableTo: '01:00', active: true,
          })}>
            <Plus size={15} /> Nueva categoría
          </Button>
          <Button onClick={openNewProduct}>
            <Plus size={15} /> Nuevo producto
          </Button>
        </div>
      </div>

      {/* Workspace master-detail */}
      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 items-start">
        {/* Izquierda: categorías */}
        <Card className="p-4 space-y-3 lg:sticky lg:top-6">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-serif text-lg text-ink flex items-center gap-2">
              <Layers size={17} className="text-brand-terracotta" /> Categorías
            </h2>
            <span className="text-xs text-muted">Orden y estado</span>
          </div>

          <button
            onClick={() => setSelectedCat('all')}
            className={cn(
              'w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition',
              selectedCat === 'all' ? 'bg-brand-deep text-white shadow-xs' : 'bg-paper/60 text-ink hover:bg-paper'
            )}
          >
            <span>Todas las categorías</span>
            <span className={cn('tnum rounded-full px-2 py-0.5 text-xs', selectedCat === 'all' ? 'bg-white/20 text-white' : 'bg-white text-muted')}>
              {prods.length}
            </span>
          </button>

          <div className="space-y-2">
            {cats.map((c, idx) => {
              const count = prods.filter(p => p.categoryId === c.id).length;
              const isSel = selectedCat === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedCat(c.id)}
                  className={cn(
                    'group cursor-pointer rounded-xl p-2.5 ring-1 transition flex items-center gap-2.5',
                    isSel ? 'bg-brand-deep/8 ring-brand-deep shadow-xs' : 'bg-white ring-line hover:bg-paper/50',
                    !c.active && 'opacity-55'
                  )}
                >
                  <div className="h-11 w-11 shrink-0 rounded-lg bg-paper overflow-hidden ring-1 ring-line">
                    {c.urlImagen ? <img src={c.urlImagen} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-muted"><UtensilsCrossed size={16} /></div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm text-ink truncate">{c.name.es || 'Sin nombre'}</span>
                      {!c.active && <span className="rounded bg-paper-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted">Oculta</span>}
                    </div>
                    <div className="text-[11.5px] text-muted flex items-center gap-2 mt-0.5">
                      <span className="tnum font-medium text-brand-deep">{count} {count === 1 ? 'plato' : 'platos'}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5"><Clock size={10} /> {c.availableFrom ?? '00:00'}–{c.availableTo ?? '23:59'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5" onClick={e => e.stopPropagation()}>
                    <div className="flex flex-col">
                      <button onClick={() => moveCat(c.id, -1)} disabled={idx === 0} aria-label="Subir"
                        className="p-0.5 text-muted hover:text-ink disabled:opacity-25"><ChevronUp size={14} /></button>
                      <button onClick={() => moveCat(c.id, 1)} disabled={idx === cats.length - 1} aria-label="Bajar"
                        className="p-0.5 text-muted hover:text-ink disabled:opacity-25"><ChevronDown size={14} /></button>
                    </div>
                    <button onClick={() => setEditingCat(c)} title="Editar categoría"
                      className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-white hover:text-ink"><Pencil size={13} /></button>
                    <button onClick={() => removeCat(c.id)} title="Eliminar categoría"
                      className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-brand-red/10 hover:text-brand-red"><Trash2 size={13} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Derecha: productos */}
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl text-ink">
                {activeCatObj ? activeCatObj.name.es : 'Todos los productos'}
              </h2>
              <p className="text-xs text-muted">
                {filteredProds.length} {filteredProds.length === 1 ? 'producto' : 'productos'} · Podés reordenar o reasignar categoría directamente
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <Input className="!pl-9 !py-2" placeholder="Buscar plato…" value={q} onChange={(e: any) => setQ(e.target.value)} />
            </div>
          </Card>

          {filteredProds.length === 0 ? (
            <Card className="p-12 text-center space-y-3">
              <UtensilsCrossed size={28} className="mx-auto text-muted/60" />
              <p className="text-sm text-muted">No hay productos en esta vista.</p>
              <Button onClick={openNewProduct}><Plus size={15} /> Agregar producto</Button>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {filteredProds.map((p, idx) => {
                const catName = cats.find(c => c.id === p.categoryId)?.name.es || 'Sin categoría';
                return (
                  <Card key={p.id} className={cn('p-3.5 transition hover:shadow-md', !p.available && 'opacity-65 bg-paper/40')}>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                      {/* Foto + reorden */}
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="flex flex-col items-center">
                          <button onClick={() => moveProd(p.id, -1)} disabled={idx === 0} aria-label="Subir"
                            className="p-0.5 text-muted hover:text-ink disabled:opacity-25"><ChevronUp size={15} /></button>
                          <span className="tnum text-[10px] font-bold text-muted">{idx + 1}</span>
                          <button onClick={() => moveProd(p.id, 1)} disabled={idx === filteredProds.length - 1} aria-label="Bajar"
                            className="p-0.5 text-muted hover:text-ink disabled:opacity-25"><ChevronDown size={15} /></button>
                        </div>
                        <div className="relative h-16 w-20 rounded-xl bg-paper overflow-hidden ring-1 ring-line">
                          {p.urlImagen ? <img src={p.urlImagen} alt={p.name.es} className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-muted"><UtensilsCrossed size={18} /></div>}
                        </div>
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-[15.5px] text-ink truncate">{p.name.es || 'Sin nombre'}</h3>
                          {p.featured && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-sun/30 px-2 py-0.5 text-[10px] font-bold text-brand-deep">
                              <Star size={10} className="fill-brand-deep" /> Favorito
                            </span>
                          )}
                          {!p.available && (
                            <span className="rounded-full bg-brand-red/15 px-2 py-0.5 text-[10px] font-bold text-brand-red">Agotado</span>
                          )}
                        </div>
                        <p className="text-xs text-muted line-clamp-1 mt-0.5">{p.description.es || 'Sin descripción'}</p>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="tnum text-sm font-bold text-brand-deep">{money(p.price)}</span>
                          <span className="text-xs text-muted">/ {p.unit.es}</span>
                          <span className="text-muted">·</span>
                          {/* Asociación de categoría en línea */}
                          <select
                            value={p.categoryId}
                            aria-label={`Categoría de ${p.name.es}`}
                            onChange={e => changeCategory(p.id, e.target.value)}
                            className="rounded-lg bg-paper px-2 py-1 text-xs font-medium text-ink-soft ring-1 ring-line focus:outline-none focus:ring-brand-deep/40"
                          >
                            {cats.map(c => <option key={c.id} value={c.id}>{c.name.es}</option>)}
                            {!cats.find(c => c.id === p.categoryId) && <option value={p.categoryId}>{catName}</option>}
                          </select>
                        </div>
                      </div>

                      {/* Acciones */}
                      <div className="flex items-center justify-end gap-1.5 shrink-0 border-t sm:border-t-0 border-line pt-2 sm:pt-0">
                        <button onClick={() => toggleFeatured(p.id)} title={p.featured ? 'Quitar de favoritos' : 'Marcar como favorito'}
                          className={cn('grid h-8 w-8 place-items-center rounded-lg transition',
                            p.featured ? 'bg-brand-sun/30 text-brand-deep' : 'bg-paper text-muted hover:text-ink')}>
                          <Star size={15} className={p.featured ? 'fill-brand-deep' : ''} />
                        </button>
                        <button onClick={() => toggleAvail(p.id)} title={p.available ? 'Marcar agotado' : 'Activar'}
                          className={cn('inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition',
                            p.available ? 'bg-brand-leaf/12 text-brand-leaf hover:bg-brand-leaf/20' : 'bg-paper-2 text-muted hover:text-ink')}>
                          {p.available ? <><Eye size={13} /> Activo</> : <><EyeOff size={13} /> Agotado</>}
                        </button>
                        <button onClick={() => setEditingProd(p)} title="Editar producto"
                          className="grid h-8 w-8 place-items-center rounded-lg bg-paper text-ink hover:bg-paper-2 transition">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => removeProd(p.id)} title="Eliminar producto"
                          className="grid h-8 w-8 place-items-center rounded-lg bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white transition">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal de categoría */}
      <Modal open={!!editingCat} onClose={() => setEditingCat(null)} subtitle="Carta" title={editingCat?.name.es ? editingCat.name.es : 'Nueva categoría'}>
        {editingCat && <CatForm cat={editingCat} onSave={saveCat} onCancel={() => setEditingCat(null)} guardando={guardarCat.isPending} error={guardarCat.error} />}
      </Modal>

      {/* Modal de producto */}
      <Modal open={!!editingProd} onClose={() => setEditingProd(null)} subtitle="Producto" title={editingProd?.name.es ? editingProd.name.es : 'Nuevo producto'}>
        {editingProd && <ProdForm prod={editingProd} cats={cats} onSave={saveProd} onCancel={() => setEditingProd(null)} guardando={guardarProd.isPending} error={guardarProd.error} featuredCount={prods.filter(p => p.featured && p.id !== editingProd.id).length} />}
      </Modal>
    </div>
  );
}

function CatForm({ cat, onSave, onCancel, guardando, error }: any) {
  const [c, setC] = useState(cat);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="eyebrow text-muted block mb-1">Nombre ES</label>
          <Input value={c.name.es} placeholder="Para picar" onChange={(e: any) => setC({ ...c, name: { ...c.name, es: e.target.value } })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Nombre EN</label>
          <Input value={c.name.en} placeholder="To share" onChange={(e: any) => setC({ ...c, name: { ...c.name, en: e.target.value } })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Nombre PT</label>
          <Input value={c.name.pt} placeholder="Petiscos" onChange={(e: any) => setC({ ...c, name: { ...c.name, pt: e.target.value } })} />
        </div>
      </div>

      <div>
        <label className="eyebrow text-muted block mb-1">Descripción breve (ES)</label>
        <Input value={c.description?.es ?? ''} placeholder="Ej: Clásicos del norte y algo para compartir"
          onChange={(e: any) => setC({ ...c, description: { ...(c.description || { es: '', en: '', pt: '' }), es: e.target.value } })} />
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div>
          <label className="eyebrow text-muted block mb-1">Orden</label>
          <Input type="number" value={c.sort} onChange={(e: any) => setC({ ...c, sort: Number(e.target.value) })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Desde</label>
          <Input type="time" value={c.availableFrom ?? ''} onChange={(e: any) => setC({ ...c, availableFrom: e.target.value })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Hasta</label>
          <Input type="time" value={c.availableTo ?? ''} onChange={(e: any) => setC({ ...c, availableTo: e.target.value })} />
        </div>
      </div>

      <div>
        <label className="eyebrow text-muted block mb-1">Imagen (URL)</label>
        <div className="flex items-center gap-3">
          <Input value={c.urlImagen ?? ''} placeholder="/img/menu/empanadas.jpg" onChange={(e: any) => setC({ ...c, urlImagen: e.target.value })} />
          {c.urlImagen && <img src={c.urlImagen} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-line" />}
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer pt-1">
        <input type="checkbox" className="h-4 w-4 accent-brand-deep" checked={c.active} onChange={e => setC({ ...c, active: e.target.checked })} />
        Categoría visible en la carta
      </label>

      {error && <p className="text-xs font-semibold text-brand-red">{String(error)}</p>}

      <div className="flex gap-2 justify-end pt-3 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(c)} disabled={guardando || !c.name.es.trim()}>{guardando ? 'Guardando…' : 'Guardar categoría'}</Button>
      </div>
    </div>
  );
}

function ProdForm({ prod, cats, onSave, onCancel, guardando, error, featuredCount = 0 }: any) {
  const [p, setP] = useState(prod);
  const [langTab, setLangTab] = useState<Lang>('es');

  const onPhoto = (e: any) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => setP((prev: any) => ({ ...prev, urlImagen: r.result as string }));
    r.readAsDataURL(f);
  };
  const toggleTag = (tag: Tag) => setP((prev: any) => ({
    ...prev, tags: prev.tags.includes(tag) ? prev.tags.filter((t: Tag) => t !== tag) : [...prev.tags, tag],
  }));
  const toggleAllergen = (a: Allergen) => setP((prev: any) => ({
    ...prev, allergens: prev.allergens.includes(a) ? prev.allergens.filter((x: Allergen) => x !== a) : [...prev.allergens, a],
  }));
  const addMod = () => setP((prev: any) => ({
    ...prev, modifiers: [...prev.modifiers, { id: '', name: { es: '', en: '', pt: '' }, type: 'extra', priceDelta: 0 }],
  }));
  const updateMod = (idx: number, patch: any) => setP((prev: any) => ({
    ...prev, modifiers: prev.modifiers.map((m: Modifier, i: number) => i === idx ? { ...m, ...patch } : m),
  }));
  const removeMod = (idx: number) => setP((prev: any) => ({ ...prev, modifiers: prev.modifiers.filter((_: Modifier, i: number) => i !== idx) }));

  return (
    <div className="space-y-4">
      {/* Foto + categoría + precio */}
      <div className="flex items-center gap-4">
        <div className="h-20 w-24 shrink-0 rounded-2xl bg-paper overflow-hidden ring-1 ring-line">
          {p.urlImagen ? <img src={p.urlImagen} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-muted"><UtensilsCrossed size={22} /></div>}
        </div>
        <div className="flex-1 space-y-2">
          <label className="inline-flex items-center gap-1.5 rounded-xl bg-paper px-3 py-2 text-xs font-semibold text-ink ring-1 ring-line cursor-pointer hover:bg-paper-2 transition">
            <Upload size={13} /> Subir foto
            <input type="file" accept="image/*" onChange={onPhoto} className="hidden" />
          </label>
          <Input value={p.urlImagen ?? ''} placeholder="URL de imagen (https://… o /img/menu/…)" onChange={(e: any) => setP({ ...p, urlImagen: e.target.value })} className="!py-1.5 !text-xs" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="eyebrow text-muted block mb-1">Categoría</label>
          <Select value={p.categoryId} onChange={(e: any) => setP({ ...p, categoryId: e.target.value })}>
            {cats.map((c: Category) => <option key={c.id} value={c.id}>{c.name.es}</option>)}
          </Select>
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Precio (ARS)</label>
          <Input type="number" value={p.price} onChange={(e: any) => setP({ ...p, price: Number(e.target.value) })} />
        </div>
      </div>

      {/* Textos por idioma */}
      <div className="rounded-2xl bg-paper/50 p-3.5 ring-1 ring-line space-y-3">
        <div className="flex items-center justify-between">
          <span className="eyebrow text-muted">Textos por idioma</span>
          <div className="flex gap-1 rounded-full bg-white p-0.5 ring-1 ring-line">
            {(['es', 'en', 'pt'] as Lang[]).map(l => (
              <button key={l} type="button" onClick={() => setLangTab(l)}
                className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase transition',
                  langTab === l ? 'bg-brand-deep text-white' : 'text-muted')}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <Input placeholder={`Nombre (${langTab.toUpperCase()})`} value={p.name[langTab]}
          onChange={(e: any) => setP({ ...p, name: { ...p.name, [langTab]: e.target.value } })} />
        <Textarea rows={2} placeholder={`Descripción (${langTab.toUpperCase()})`} value={p.description[langTab]}
          onChange={(e: any) => setP({ ...p, description: { ...p.description, [langTab]: e.target.value } })} />
        <div className="grid grid-cols-2 gap-2.5">
          <Input placeholder={`Unidad (${langTab.toUpperCase()})`} value={p.unit[langTab]}
            onChange={(e: any) => setP({ ...p, unit: { ...p.unit, [langTab]: e.target.value } })} />
          <Input type="number" placeholder="Orden" value={p.sort}
            onChange={(e: any) => setP({ ...p, sort: Number(e.target.value) })} />
        </div>
      </div>

      {/* Etiquetas y alérgenos */}
      <div>
        <div className="eyebrow text-muted mb-1.5">Etiquetas</div>
        <div className="flex flex-wrap gap-1.5">
          {TAGS.map(tag => (
            <button key={tag} type="button" onClick={() => toggleTag(tag)}
              className={cn('px-2.5 py-1 rounded-full text-xs font-semibold transition',
                p.tags.includes(tag) ? 'bg-brand-leaf text-white' : 'bg-paper text-muted ring-1 ring-line')}>
              {tag.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="eyebrow text-muted mb-1.5">Alérgenos</div>
        <div className="flex flex-wrap gap-1.5">
          {ALLERGENS.map(a => (
            <button key={a} type="button" onClick={() => toggleAllergen(a)}
              className={cn('px-2.5 py-1 rounded-full text-xs font-semibold transition',
                p.allergens.includes(a) ? 'bg-brand-red text-white' : 'bg-paper text-muted ring-1 ring-line')}>
              {a.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Modificadores */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="eyebrow text-muted">Modificadores</span>
          <Button type="button" variant="ghost" className="!px-2.5 !py-1 !text-xs" onClick={addMod}><Plus size={13} /> Agregar</Button>
        </div>
        <div className="space-y-2">
          {p.modifiers.map((m: Modifier, idx: number) => (
            <div key={idx} className="rounded-xl bg-paper/60 p-2.5 ring-1 ring-line space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                <Input placeholder="ES" className="!py-1.5 !text-xs" value={m.name.es} onChange={(e: any) => updateMod(idx, { name: { ...m.name, es: e.target.value } })} />
                <Input placeholder="EN" className="!py-1.5 !text-xs" value={m.name.en} onChange={(e: any) => updateMod(idx, { name: { ...m.name, en: e.target.value } })} />
                <Input placeholder="PT" className="!py-1.5 !text-xs" value={m.name.pt} onChange={(e: any) => updateMod(idx, { name: { ...m.name, pt: e.target.value } })} />
              </div>
              <div className="flex gap-2">
                <Select className="!py-1.5 !text-xs" value={m.type} onChange={(e: any) => updateMod(idx, { type: e.target.value })}>
                  <option value="quitar">Quitar</option><option value="extra">Extra</option>
                </Select>
                <Input type="number" className="!py-1.5 !text-xs" placeholder="$ Extra" value={m.priceDelta} onChange={(e: any) => updateMod(idx, { priceDelta: Number(e.target.value) })} />
                <Button type="button" variant="danger" className="!px-2.5 !py-1 !text-xs" onClick={() => removeMod(idx)}><Trash2 size={13} /></Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4 pt-1">
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
          <input type="checkbox" className="h-4 w-4 accent-brand-deep" checked={p.available} onChange={e => setP({ ...p, available: e.target.checked })} />
          Disponible
        </label>
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
          <input type="checkbox" className="h-4 w-4 accent-brand-deep" checked={!!p.featured} disabled={!p.featured && featuredCount >= 6} onChange={e => setP({ ...p, featured: e.target.checked })} />
          Destacado (favorito) {!p.featured && featuredCount >= 6 ? '(máx. 6)' : ''}
        </label>
      </div>

      {error && <p className="text-xs font-semibold text-brand-red">{String(error)}</p>}

      <div className="flex gap-2 justify-end pt-3 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(p)} disabled={guardando || !p.name.es.trim()}>{guardando ? 'Guardando…' : 'Guardar producto'}</Button>
      </div>
    </div>
  );
}
