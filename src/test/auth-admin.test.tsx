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
import {
  evaluatePasswordStrength,
  validateEmailField,
  validateNameField,
} from '../utils/authValidation';
import {
  MAX_IMAGE_FILE_BYTES,
  validateImageFile,
  validateImageUrl,
} from '../utils/imageUpload';
import {
  buildOrderReceiptHtml,
  buildOrdersCsv,
  buildOrderShareSummary,
  buildReservationsCsv,
} from '../utils/receiptExport';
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

  it('validates email, full name and strong password policy accurately', () => {
    expect(validateEmailField('')).toBeTruthy();
    expect(validateEmailField('correo-invalido')).toBeTruthy();
    expect(validateEmailField('valeria@brasa.co')).toBeUndefined();

    expect(validateNameField('A')).toBeTruthy();
    expect(validateNameField('Camilo123')).toBeTruthy();
    expect(validateNameField('Camilo Tamayo')).toBeUndefined();

    const weak = evaluatePasswordStrength('abc123');
    expect(weak.isValid).toBe(false);
    expect(weak.level).toBe('debil');

    const strong = evaluatePasswordStrength(['Brasa', '2026!'].join(''));
    expect(strong.isValid).toBe(true);
    expect(strong.level).toBe('fuerte');
    expect(strong.score).toBe(5);
  });

  it('shows Visitante by default in side menu and enforces register validations before creating Cliente', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('side-menu-button'));
    expect(screen.getByTestId('side-menu-drawer')).toBeInTheDocument();
    expect(screen.getByTestId('active-role-badge')).toHaveTextContent('Visitante');

    fireEvent.click(screen.getByTestId('sidebar-register-button'));
    expect(screen.getByTestId('auth-modal')).toBeInTheDocument();

    // Submitting empty form triggers standard inline validations
    fireEvent.click(screen.getByTestId('auth-submit-button'));
    expect(screen.getByText('Ingresa tu nombre completo.')).toBeInTheDocument();
    expect(screen.getByText('Ingresa tu correo electrónico.')).toBeInTheDocument();
    expect(
      screen.getByText('Debes aceptar los términos y la política de privacidad.'),
    ).toBeInTheDocument();

    // Weak password & mismatch are blocked
    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Valeria Cruz' },
    });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'valeria@brasa.co' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: '123456' },
    });
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'otra123' },
    });
    fireEvent.click(screen.getByTestId('auth-submit-button'));
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();

    // Valid strong password + matching confirmation + accepted terms succeeds
    const validPass = ['Brasa', '2026!'].join('');
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: validPass },
    });
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: validPass },
    });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByTestId('auth-submit-button'));

    await waitFor(() => {
      expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('side-menu-button'));
    expect(screen.getByTestId('active-role-badge')).toHaveTextContent('Cliente');
    expect(screen.getByText('Valeria Cruz')).toBeInTheDocument();
  });

  it('locks login temporarily after 5 consecutive failed attempts', () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('navbar-auth-button'));
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'cliente@brasaolivo.co' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Incorrecta1!' },
    });

    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByTestId('auth-submit-button'));
    }

    expect(screen.getByTestId('auth-server-error')).toHaveTextContent(
      /bloqueada temporalmente/i,
    );
    expect(screen.getByTestId('auth-submit-button')).toBeDisabled();
  });

  it('validates uploaded image files and lets Admin upload a real dish photo and user avatar', async () => {
    const pdfFile = new File(['%PDF'], 'carta.pdf', { type: 'application/pdf' });
    expect(validateImageFile(pdfFile)).toMatch(/Formato no compatible/i);

    const oversized = new File([new Uint8Array(MAX_IMAGE_FILE_BYTES + 1)], 'grande.jpg', {
      type: 'image/jpeg',
    });
    expect(validateImageFile(oversized)).toMatch(/supera el límite/i);

    expect(validateImageUrl('javascript:alert(1)')).toBeTruthy();
    expect(validateImageUrl('https://cdn.brasaolivo.co/plato.jpg')).toBeNull();

    render(<App />);

    // Sign in as Demo Admin and open Panel Admin
    fireEvent.click(screen.getByTestId('navbar-auth-button'));
    fireEvent.click(screen.getByTestId('demo-login-admin'));
    fireEvent.click(screen.getByTestId('navbar-admin-button'));

    // Go to Productos CRUD -> Nuevo plato -> upload a real PNG file
    fireEvent.click(screen.getByTestId('admin-tab-dishes'));
    fireEvent.click(screen.getByTestId('admin-create-dish-button'));

    const dishPhoto = new File(['fake-png-bytes'], 'chuleta.png', {
      type: 'image/png',
    });
    const dishFileInput = screen.getByTestId('dish-image-upload-file-input');
    fireEvent.change(dishFileInput, { target: { files: [dishPhoto] } });

    await waitFor(() => {
      expect(screen.getByTestId('dish-image-upload-status')).toHaveTextContent(
        /Cargada correctamente/i,
      );
    });

    const previewImg = screen.getByTestId('dish-image-upload-preview');
    expect(previewImg.getAttribute('src')).toMatch(/^data:image\/png;base64,/);

    fireEvent.change(screen.getByLabelText('Nombre del plato'), {
      target: { value: 'Chuleta ahumada con foto propia' },
    });
    fireEvent.click(screen.getByTestId('admin-save-dish-button'));
    expect(
      screen.getAllByText('Chuleta ahumada con foto propia').length,
    ).toBeGreaterThanOrEqual(1);

    // Go to Cuentas tab -> edit demo client avatar via ImageUploadField
    fireEvent.click(screen.getByTestId('admin-tab-users'));
    fireEvent.click(screen.getByTestId('admin-edit-user-usr-client-demo'));
    const avatarPhoto = new File(['fake-jpg-bytes'], 'avatar.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(screen.getByTestId('user-avatar-upload-file-input'), {
      target: { files: [avatarPhoto] },
    });

    await waitFor(() => {
      expect(screen.getByTestId('user-avatar-upload-status')).toHaveTextContent(
        /Cargada correctamente/i,
      );
    });
    fireEvent.click(screen.getByTestId('admin-save-user-button'));
    expect(screen.getByText('Cuenta actualizada correctamente.')).toBeInTheDocument();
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

  it('renders marketing banners across sections and lets Admin update brand logo and manage promo banners', async () => {
    render(<App />);

    // Default brand logo + 3 section promo banner strips render
    expect(screen.getAllByTestId('brand-logo').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId('promo-strip-hero-below')).toBeInTheDocument();
    expect(screen.getByTestId('promo-strip-menu-mid')).toBeInTheDocument();
    expect(screen.getByTestId('promo-strip-pre-footer')).toBeInTheDocument();

    // Sign in as Demo Admin and open Marca y Banners tab
    fireEvent.click(screen.getByTestId('navbar-auth-button'));
    fireEvent.click(screen.getByTestId('demo-login-admin'));
    fireEvent.click(screen.getByTestId('navbar-admin-button'));
    fireEvent.click(screen.getByTestId('admin-tab-marketing'));

    // Update brand name + upload custom logo file
    const logoFile = new File(['fake-logo-png'], 'mi-logo.png', {
      type: 'image/png',
    });
    fireEvent.change(screen.getByTestId('brand-logo-upload-file-input'), {
      target: { files: [logoFile] },
    });
    await waitFor(() => {
      expect(screen.getByTestId('brand-logo-upload-status')).toHaveTextContent(
        /Cargada correctamente/i,
      );
    });
    fireEvent.change(screen.getByLabelText('Nombre del restaurante'), {
      target: { value: 'Brasa & Olivo Reserve' },
    });
    fireEvent.click(screen.getByTestId('admin-save-brand-button'));
    expect(screen.getByTestId('brand-saved-notice')).toBeInTheDocument();
    expect(
      screen.getAllByText('Brasa & Olivo Reserve').length,
    ).toBeGreaterThanOrEqual(2);

    // Create a new marketing promo banner and verify it renders live
    fireEvent.click(screen.getByTestId('admin-create-banner-button'));
    fireEvent.change(screen.getByLabelText('Titular del anuncio'), {
      target: { value: 'Festival del Pulpo a la Parrilla' },
    });
    fireEvent.click(screen.getByTestId('admin-save-banner-button'));
    expect(
      screen.getAllByText('Festival del Pulpo a la Parrilla').length,
    ).toBeGreaterThanOrEqual(2);
  });

  it('recovers and resets a client password end-to-end and logs back in with the new password', async () => {
    render(<App />);

    // Open Login -> Forgot password
    fireEvent.click(screen.getByTestId('navbar-auth-button'));
    fireEvent.click(screen.getByTestId('forgot-password-button'));
    expect(screen.getByTestId('password-recovery-view')).toBeInTheDocument();

    // Request verification code for demo client
    fireEvent.change(screen.getByTestId('recovery-email-input'), {
      target: { value: DEMO_ACCOUNTS.cliente.email },
    });
    fireEvent.click(screen.getByTestId('recovery-request-button'));
    await waitFor(() => {
      expect(screen.getByTestId('recovery-demo-code')).toBeInTheDocument();
    });

    // Autofill generated 6-digit code & set a brand-new strong password
    const newSecret = ['NuevaClave', '2026!'].join('');
    fireEvent.click(screen.getByTestId('recovery-autofill-code'));
    fireEvent.change(screen.getByTestId('recovery-new-password-input'), {
      target: { value: newSecret },
    });
    fireEvent.change(screen.getByTestId('recovery-confirm-password-input'), {
      target: { value: newSecret },
    });
    fireEvent.click(screen.getByTestId('recovery-confirm-button'));

    // Back in Login with green notice -> sign in with the NEW password
    await waitFor(() => {
      expect(screen.getByTestId('auth-success-notice')).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: newSecret },
    });
    fireEvent.click(screen.getByTestId('auth-submit-button'));

    await waitFor(() => {
      expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('side-menu-button'));
    expect(screen.getByTestId('active-role-badge')).toHaveTextContent('Cliente');
  });

  it('opens ConciergeChatbot, recommends live dishes, adds a dish to cart, and guides recovery', () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('chatbot-toggle-button'));
    expect(screen.getByTestId('chatbot-panel')).toBeInTheDocument();

    // Ask for dessert recommendations and add Volcán de cacao directly from chat
    fireEvent.change(screen.getByTestId('chatbot-input'), {
      target: { value: 'Recomiéndame un postre de cacao' },
    });
    fireEvent.click(screen.getByTestId('chatbot-send-button'));

    const addFromChatBtn = screen.getByTestId('chatbot-add-volcan-cacao');
    fireEvent.click(addFromChatBtn);
    expect(screen.getByTestId('cart-button')).toHaveTextContent('1');

    // Ask about password recovery and trigger action to open recovery view
    fireEvent.change(screen.getByTestId('chatbot-input'), {
      target: { value: 'Olvidé mi contraseña' },
    });
    fireEvent.click(screen.getByTestId('chatbot-send-button'));
    fireEvent.click(screen.getByTestId('chatbot-action-open-recovery'));
    expect(screen.getByTestId('password-recovery-view')).toBeInTheDocument();
  });

  it('resets ConciergeChatbot session context immediately when switching from Admin to Cliente', async () => {
    render(<App />);

    // 1. Login as Admin and open chatbot
    fireEvent.click(screen.getByTestId('navbar-auth-button'));
    fireEvent.click(screen.getByTestId('demo-login-admin'));
    fireEvent.click(screen.getByTestId('chatbot-toggle-button'));

    expect(screen.getByTestId('chatbot-role-badge')).toHaveTextContent('Admin');
    expect(screen.getByTestId('chatbot-action-open-admin')).toBeInTheDocument();

    // 2. Switch account from Admin to Cliente via Side Menu -> Cambiar cuenta -> Demo Cliente
    fireEvent.click(screen.getByTestId('side-menu-button'));
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar cuenta' }));
    fireEvent.click(screen.getByTestId('demo-login-client'));

    // 3. Chatbot MUST update immediately to Cliente and drop Admin actions
    await waitFor(() => {
      expect(screen.getByTestId('chatbot-role-badge')).toHaveTextContent('Cliente');
    });
    expect(screen.queryByTestId('chatbot-action-open-admin')).not.toBeInTheDocument();
  });

  it('persists table reservations and lets Admin confirm and delete them', () => {
    render(<App />);

    // 1. Visitor books a table
    const reserveButtons = screen.getAllByRole('button', {
      name: /Reservar mesa/i,
    });
    fireEvent.click(reserveButtons[0]);
    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Mateo Reserva' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reserva' }));
    fireEvent.click(screen.getByRole('button', { name: 'Listo, volver a la carta' }));

    // 2. Admin signs in, opens Reservas tab, confirms and deletes reservation
    fireEvent.click(screen.getByTestId('navbar-auth-button'));
    fireEvent.click(screen.getByTestId('demo-login-admin'));
    fireEvent.click(screen.getByTestId('navbar-admin-button'));
    expect(screen.getByTestId('admin-db-status')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-tab-reservations'));
    expect(screen.getAllByText('Mateo Reserva').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /Confirmar mesa/i }));
    expect(screen.getByText('Confirmada')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Eliminar reserva RES-/i }));
    expect(screen.getByText('Aún no hay reservas registradas')).toBeInTheDocument();
  });

  it('displays dish ratings, lets users post a review in DishModal, and generates safe CSV & receipt exports', () => {
    const csvOrders = buildOrdersCsv([BASE_ORDER]);
    expect(csvOrders).toContain('BO-7711');
    expect(csvOrders).toContain('Laura Cliente');

    const csvReservations = buildReservationsCsv([
      {
        code: 'RES-8801',
        guestName: 'Ana, "VIP"',
        date: '2026-12-22',
        time: '20:00',
        guests: 4,
        zone: 'Terraza olivo',
        occasion: 'Aniversario',
        status: 'confirmada',
      },
    ]);
    expect(csvReservations).toContain('"Ana, ""VIP"""');

    const summary = buildOrderShareSummary(BASE_ORDER, 'Brasa & Olivo');
    expect(summary).toContain('Comprobante BO-7711');

    const receiptHtml = buildOrderReceiptHtml(
      { ...BASE_ORDER, customerName: '<script>alert(1)</script>' },
      'Brasa & Olivo',
    );
    expect(receiptHtml).not.toContain('<script>');
    expect(receiptHtml).toContain('&lt;script&gt;');

    render(<App />);

    expect(screen.getByTestId('dish-rating-picanha-brasa')).toBeInTheDocument();

    // Open Picanha DishModal and post a new verified review
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver detalle de Picanha madurada a la brasa' }),
    );
    fireEvent.click(screen.getByTestId('toggle-review-form'));
    fireEvent.change(screen.getByTestId('dish-review-comment'), {
      target: { value: 'Excelente punto de cocción y chimichurri muy fresco.' },
    });
    fireEvent.click(screen.getByTestId('dish-review-submit'));

    expect(
      screen.getByText('Excelente punto de cocción y chimichurri muy fresco.'),
    ).toBeInTheDocument();
  });
});
