import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App';
import { DISHES } from '../data/dishes';
import {
  authenticateUserAccount,
  DEMO_ACCOUNTS,
  registerUserAccount,
  removeUserAccount,
  ROOT_ADMIN_ID,
} from '../hooks/useAuth';
import {
  createDishEntry,
  deleteDishEntry,
  updateDishEntry,
} from '../hooks/useDishes';
import {
  confirmOrderEntry,
  deleteOrderEntry,
  rejectOrderEntry,
  updateOrderEntry,
} from '../hooks/useOrderHistory';
import type { SubmittedOrder, UserAccount } from '../types/restaurant';

const BASE_ORDER: SubmittedOrder = {
  code: 'BO-7711',
  mode: 'mesa',
  tableOrAddress: 'Mesa 09',
  customerName: 'Laura Cliente',
  customerEmail: 'laura@correo.co',
  items: [{ dish: DISHES[0], quantity: 1, note: '' }],
  subtotal: DISHES[0].priceCop,
  tip: 0,
  deliveryFee: 0,
  total: DISHES[0].priceCop,
  createdAt: '20:15',
  status: 'recibido',
  adminDecision: 'pendiente',
};

describe('Auth, Roles & CRUD unit helpers', () => {
  it('registers, authenticates and protects root admin deletion', () => {
    const seed: UserAccount[] = [
      {
        id: ROOT_ADMIN_ID,
        name: 'Admin Root',
        email: DEMO_ACCOUNTS.admin.email,
        password: DEMO_ACCOUNTS.admin.password,
        role: 'admin',
        createdAt: 'Sistema',
      },
    ];

    const registered = registerUserAccount(seed, {
      name: 'Sofía Gómez',
      email: 'sofia@correo.co',
      password: ['Clave', '2026!'].join(''),
    });
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    expect(registered.user.role).toBe('cliente');

    const duplicate = registerUserAccount(registered.users, {
      name: 'Sofía Duplicada',
      email: 'SOFIA@correo.co',
      password: ['Clave', '2026!'].join(''),
    });
    expect(duplicate.ok).toBe(false);

    const auth = authenticateUserAccount(
      registered.users,
      'sofia@correo.co',
      ['Clave', '2026!'].join(''),
    );
    expect(auth.ok).toBe(true);

    const deleteRootAttempt = removeUserAccount(registered.users, ROOT_ADMIN_ID);
    expect(deleteRootAttempt.ok).toBe(false);

    const deleteClientAttempt = removeUserAccount(
      registered.users,
      registered.user.id,
    );
    expect(deleteClientAttempt.ok).toBe(true);
  });

  it('performs full immutable CRUD on dishes and orders', () => {
    const created = createDishEntry(DISHES, {
      name: 'Entraña al café del Huila',
      subtitle: 'Glaseado suave y romero',
      description: 'Corte jugoso a la brasa viva.',
      category: 'Brasas',
      priceCop: 62000,
      prepMinutes: 15,
      calories: 590,
      image: '/dishes/picanha-brasa.jpg',
      tags: ['Chef'],
      ingredients: ['Entraña', 'Café del Huila'],
      pairing: 'Malbec',
    });
    expect(created.dishes).toHaveLength(DISHES.length + 1);

    const updated = updateDishEntry(created.dishes, created.created.id, {
      name: 'Entraña al café reserva',
      subtitle: 'Glaseado doble',
      description: 'Actualizada por Admin.',
      category: 'Brasas',
      priceCop: 66000,
      prepMinutes: 14,
      calories: 590,
      image: '/dishes/picanha-brasa.jpg',
      tags: ['Chef', 'Ahumado'],
      ingredients: ['Entraña', 'Café reserva'],
      pairing: 'Cabernet',
    });
    expect(updated.find((d) => d.id === created.created.id)?.priceCop).toBe(66000);

    const afterDelete = deleteDishEntry(updated, created.created.id);
    expect(afterDelete).toHaveLength(DISHES.length);

    // Order CRUD
    const confirmed = confirmOrderEntry([BASE_ORDER], 'BO-7711', 'Aprobado');
    expect(confirmed[0].adminDecision).toBe('confirmado');
    expect(confirmed[0].status).toBe('en_brasas');

    const edited = updateOrderEntry(confirmed, 'BO-7711', {
      tableOrAddress: 'Mesa 12 VIP',
    });
    expect(edited[0].tableOrAddress).toBe('Mesa 12 VIP');

    const rejected = rejectOrderEntry(edited, 'BO-7711', 'Sin stock');
    expect(rejected[0].adminDecision).toBe('rechazado');

    const removed = deleteOrderEntry(rejected, 'BO-7711');
    expect(removed).toHaveLength(0);
  });
});

describe('Side menu, Auth roles and Admin CRUD UI flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows Visitante by default in side menu and allows registering a new Cliente', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('side-menu-button'));
    expect(screen.getByTestId('side-menu-drawer')).toBeInTheDocument();
    expect(screen.getByTestId('active-role-badge')).toHaveTextContent('Visitante');

    fireEvent.click(screen.getByTestId('sidebar-register-button'));
    expect(screen.getByTestId('auth-modal')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Valeria Cruz' },
    });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'valeria@brasa.co' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Brasa2026!' },
    });
    fireEvent.click(screen.getByTestId('auth-submit-button'));

    await waitFor(() => {
      expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('side-menu-button'));
    expect(screen.getByTestId('active-role-badge')).toHaveTextContent('Cliente');
    expect(screen.getByText('Valeria Cruz')).toBeInTheDocument();
  });

  it('lets Admin confirm/delete an order and execute CRUD on dishes', async () => {
    render(<App />);

    // 1. Visitor submits an order first
    fireEvent.click(screen.getByTestId('add-dish-volcan-cacao'));
    fireEvent.click(screen.getByTestId('cart-button'));
    fireEvent.change(screen.getByLabelText('Tu nombre'), {
      target: { value: 'Carlos Visitante' },
    });
    fireEvent.change(screen.getByLabelText('Número de mesa'), {
      target: { value: 'Mesa 08' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar pedido/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Volver a la carta' }));

    // 2. Sign in as Demo Admin
    fireEvent.click(screen.getByTestId('navbar-auth-button'));
    fireEvent.click(screen.getByTestId('demo-login-admin'));

    // 3. Open Side Menu and enter Panel Admin (CRUD)
    fireEvent.click(screen.getByTestId('side-menu-button'));
    expect(screen.getByTestId('active-role-badge')).toHaveTextContent('Administrador');
    fireEvent.click(screen.getByTestId('open-admin-panel-button'));
    expect(screen.getByTestId('admin-dashboard-modal')).toBeInTheDocument();

    // 4. Confirm the submitted order
    const confirmBtn = screen.getByRole('button', { name: /Aceptar y confirmar/i });
    fireEvent.click(confirmBtn);
    expect(screen.getByText('Confirmado')).toBeInTheDocument();

    // 5. Switch to Productos CRUD tab, create a new dish and verify it appears
    fireEvent.click(screen.getByTestId('admin-tab-dishes'));
    fireEvent.click(screen.getByTestId('admin-create-dish-button'));
    fireEvent.change(screen.getByLabelText('Nombre del plato'), {
      target: { value: 'Lomo a la brasa VIP' },
    });
    fireEvent.click(screen.getByTestId('admin-save-dish-button'));

    expect(screen.getAllByText('Lomo a la brasa VIP').length).toBeGreaterThanOrEqual(1);

    // 6. Delete the order from Pedidos tab
    fireEvent.click(screen.getByTestId('admin-tab-orders'));
    const deleteOrderBtn = screen.getByRole('button', { name: /Eliminar pedido BO-/i });
    fireEvent.click(deleteOrderBtn);
    expect(screen.getByText('No hay pedidos en esta vista')).toBeInTheDocument();
  });
});
