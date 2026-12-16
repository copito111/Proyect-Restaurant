import { useState } from 'react';
import { Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import type {
  DietaryTag,
  Dish,
  DishCategory,
  DishInput,
} from '../types/restaurant';
import { DISH_CATEGORIES } from '../data/dishes';
import { formatCop } from '../utils/menu';
import { ImageUploadField, type ImagePresetOption } from './ImageUploadField';

interface AdminDishesTabProps {
  readonly dishes: readonly Dish[];
  readonly onCreateDish: (input: DishInput) => void;
  readonly onUpdateDish: (dishId: string, input: DishInput) => void;
  readonly onDeleteDish: (dishId: string) => void;
  readonly onResetCatalog: () => void;
}

const IMAGE_PRESETS: readonly ImagePresetOption[] = [
  { label: 'Picanha a la brasa', path: '/dishes/picanha-brasa.jpg' },
  { label: 'Bife de chorizo', path: '/dishes/bife-chorizo.jpg' },
  { label: 'Costillas al café', path: '/dishes/costillas-cafe.jpg' },
  { label: 'Pulpo a la parrilla', path: '/dishes/pulpo-parrilla.jpg' },
  { label: 'Salmón con pistacho', path: '/dishes/salmon-pistacho.jpg' },
  { label: 'Risotto de hongos', path: '/dishes/risotto-hongos.jpg' },
  { label: 'Pasta de ossobuco', path: '/dishes/pasta-ossobuco.jpg' },
  { label: 'Tacos de costilla', path: '/dishes/tacos-costilla.jpg' },
  { label: 'Empanadas de lomo', path: '/dishes/empanadas-lomo.jpg' },
  { label: 'Ceviche de mango', path: '/dishes/ceviche-mango.jpg' },
  { label: 'Tartar de atún', path: '/dishes/tartar-atun.jpg' },
  { label: 'Burrata ahumada', path: '/dishes/burrata-tomates.jpg' },
  { label: 'Volcán de cacao', path: '/dishes/volcan-cacao.jpg' },
  { label: 'Tiramisú del Huila', path: '/dishes/tiramisu-huila.jpg' },
  { label: 'Cheesecake vasco', path: '/dishes/cheesecake-vasco.jpg' },
  { label: 'Negroni ahumado', path: '/dishes/negroni-ahumado.jpg' },
  { label: 'Cóctel de maracuyá', path: '/dishes/coctel-maracuya.jpg' },
  { label: 'Limonada de lulo', path: '/dishes/limonada-lulo.jpg' },
];

const DIETARY_TAGS: readonly DietaryTag[] = [
  'Chef',
  'Ahumado',
  'Sin gluten',
  'Vegetariano',
];

const EMPTY_FORM = {
  name: '',
  subtitle: '',
  description: '',
  category: 'Brasas' as DishCategory,
  priceCop: '48000',
  prepMinutes: '16',
  calories: '540',
  image: '/dishes/picanha-brasa.jpg',
  tags: ['Chef'] as DietaryTag[],
  ingredientsText: 'Corte seleccionado, Sal marina, Romero fresco',
  pairing: 'Vino tinto reserva de la casa',
};

export function AdminDishesTab({
  dishes,
  onCreateDish,
  onUpdateDish,
  onDeleteDish,
  onResetCatalog,
}: AdminDishesTabProps) {
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const filteredDishes = dishes.filter((dish) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      dish.name.toLowerCase().includes(q) ||
      dish.category.toLowerCase().includes(q) ||
      dish.subtitle.toLowerCase().includes(q)
    );
  });

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const handleOpenEdit = (dish: Dish) => {
    setEditingId(dish.id);
    setForm({
      name: dish.name,
      subtitle: dish.subtitle,
      description: dish.description,
      category: dish.category,
      priceCop: String(dish.priceCop),
      prepMinutes: String(dish.prepMinutes),
      calories: String(dish.calories),
      image: dish.image,
      tags: [...dish.tags],
      ingredientsText: dish.ingredients.join(', '),
      pairing: dish.pairing,
    });
    setFormOpen(true);
  };

  const handleToggleTag = (tag: DietaryTag) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) return;

    const payload: DishInput = {
      name: form.name,
      subtitle: form.subtitle || 'Preparación especial del chef',
      description:
        form.description ||
        'Plato incorporado desde el panel administrativo de Brasa & Olivo.',
      category: form.category,
      priceCop: Number(form.priceCop) || 40000,
      prepMinutes: Number(form.prepMinutes) || 15,
      calories: Number(form.calories) || 450,
      image: form.image,
      tags: form.tags,
      ingredients: form.ingredientsText
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      pairing: form.pairing,
      featured: form.tags.includes('Chef'),
    };

    if (editingId) {
      onUpdateDish(editingId, payload);
    } else {
      onCreateDish(payload);
    }

    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B2620]/8 bg-white/80 p-3 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto por nombre o categoría..."
            aria-label="Buscar productos en catálogo"
            className="h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] pl-10 pr-4 text-xs text-[#141A16] transition-[border-color,box-shadow] duration-150 focus:border-[#C97A16] focus:bg-white focus:ring-3 focus:ring-[#C97A16]/15 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onResetCatalog}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#1B2620]/15 bg-white px-3.5 text-xs font-semibold text-[#4A554D] transition-[border-color,color] duration-150 hover:border-[#C97A16] hover:text-[#141A16] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar 18 base
          </button>
          <button
            type="button"
            data-testid="admin-create-dish-button"
            onClick={handleOpenCreate}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#141A16] px-4 text-xs font-semibold text-[#FAF8F3] shadow-xs transition-[background-color,color,transform] duration-150 hover:bg-[#C97A16] hover:text-[#141A16] active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo plato
          </button>
        </div>
      </div>

      {/* Create / Edit Dish Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          data-testid="admin-dish-form"
          className="rounded-2xl border border-[#C97A16]/35 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#1B2620]/10 pb-3">
            <h3 className="font-display text-lg font-semibold text-[#141A16]">
              {editingId ? 'Editar plato existente (Update)' : 'Crear nuevo plato (Create)'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              className="text-xs font-semibold text-[#5C665E] hover:text-[#141A16] cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="dish-name" className="block text-xs font-semibold text-[#3C473F]">
                Nombre del plato
              </label>
              <input
                id="dish-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ej: Entraña al carbón de café"
                className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dish-category" className="block text-xs font-semibold text-[#3C473F]">
                Categoría
              </label>
              <select
                id="dish-category"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as DishCategory })
                }
                className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
              >
                {DISH_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dish-subtitle" className="block text-xs font-semibold text-[#3C473F]">
                Subtítulo breve
              </label>
              <input
                id="dish-subtitle"
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Ej: Chimichurri de hierbas y papas rústicas"
                className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="dish-price" className="block text-xs font-semibold text-[#3C473F]">
                  Precio COP
                </label>
                <input
                  id="dish-price"
                  type="number"
                  min={5000}
                  step={1000}
                  required
                  value={form.priceCop}
                  onChange={(e) => setForm({ ...form, priceCop: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-2.5 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="dish-prep" className="block text-xs font-semibold text-[#3C473F]">
                  Minutos
                </label>
                <input
                  id="dish-prep"
                  type="number"
                  min={2}
                  max={90}
                  value={form.prepMinutes}
                  onChange={(e) => setForm({ ...form, prepMinutes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-2.5 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="dish-kcal" className="block text-xs font-semibold text-[#3C473F]">
                  Kcal
                </label>
                <input
                  id="dish-kcal"
                  type="number"
                  min={50}
                  max={2500}
                  value={form.calories}
                  onChange={(e) => setForm({ ...form, calories: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-2.5 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="dish-description" className="block text-xs font-semibold text-[#3C473F]">
                Descripción editorial
              </label>
              <textarea
                id="dish-description"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe la técnica de cocción y los aromas del plato..."
                className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <ImageUploadField
                label="Fotografía del plato"
                value={form.image}
                onChange={(nextImage) => setForm({ ...form, image: nextImage })}
                presets={IMAGE_PRESETS}
                aspect="dish"
                testIdPrefix="dish-image-upload"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="dish-ingredients" className="block text-xs font-semibold text-[#3C473F]">
                Ingredientes (separados por coma)
              </label>
              <input
                id="dish-ingredients"
                type="text"
                value={form.ingredientsText}
                onChange={(e) =>
                  setForm({ ...form, ingredientsText: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <span className="block text-xs font-semibold text-[#3C473F]">
                Etiquetas
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {DIETARY_TAGS.map((tag) => {
                  const active = form.tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleTag(tag)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#141A16] text-[#E5A243]'
                          : 'bg-[#F2ECE0] text-[#4A554D] hover:bg-[#E7DEC9]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="submit"
              data-testid="admin-save-dish-button"
              className="rounded-full bg-[#141A16] px-5 py-2.5 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
            >
              {editingId ? 'Guardar cambios del plato' : 'Crear plato en la carta'}
            </button>
          </div>
        </form>
      )}

      {/* Dishes Grid/List */}
      <ul className="grid gap-3 sm:grid-cols-2">
        {filteredDishes.map((dish) => (
          <li
            key={dish.id}
            data-testid={`admin-dish-${dish.id}`}
            className="flex items-center gap-3.5 rounded-2xl border border-[#1B2620]/10 bg-white p-3.5 shadow-[0_2px_12px_-6px_rgba(20,26,22,0.12)] transition-[border-color,box-shadow] duration-150 hover:border-[#C97A16]/45"
          >
            <img
              src={dish.image}
              alt={dish.name}
              className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-black/10"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-[#F2ECE0] px-2 py-0.5 text-[10px] font-semibold text-[#4A554D]">
                  {dish.category}
                </span>
                <span className="text-[11px] text-[#7D877F] tabular-nums">
                  {dish.prepMinutes} min
                </span>
              </div>
              <p className="mt-0.5 truncate font-display text-sm font-semibold text-[#141A16]">
                {dish.name}
              </p>
              <p className="text-xs font-bold text-[#A55F0A] tabular-nums">
                {formatCop(dish.priceCop)}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-1.5">
              <button
                type="button"
                data-testid={`admin-edit-dish-${dish.id}`}
                onClick={() => handleOpenEdit(dish)}
                aria-label={`Editar ${dish.name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#1B2620]/15 text-[#3C473F] hover:border-[#C97A16] hover:text-[#A55F0A] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                data-testid={`admin-delete-dish-${dish.id}`}
                onClick={() => onDeleteDish(dish.id)}
                aria-label={`Eliminar ${dish.name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
