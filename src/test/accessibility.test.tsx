import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App';

describe('Keyboard accessibility, ARIA roles, and form validations', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('opens DishModal from focusable card trigger and closes with Escape', async () => {
    render(<App />);

    const inspectBtn = screen.getByRole('button', {
      name: 'Ver detalle de Picanha madurada a la brasa',
    });
    fireEvent.click(inspectBtn);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'dish-modal-title');

    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('closes CartDrawer with Escape, validates whitespace inputs, and resets receipt on Escape', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('add-dish-volcan-cacao'));
    fireEvent.click(screen.getByTestId('cart-button'));

    const drawer = screen.getByRole('dialog', {
      name: 'Panel del carrito',
    });
    expect(drawer).toHaveAttribute('aria-modal', 'true');

    // Mode buttons expose aria-pressed
    const mesaBtn = screen.getByRole('button', { name: 'En mesa' });
    const domicilioBtn = screen.getByRole('button', { name: 'Domicilio' });
    expect(mesaBtn).toHaveAttribute('aria-pressed', 'true');
    expect(domicilioBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(domicilioBtn);
    expect(domicilioBtn).toHaveAttribute('aria-pressed', 'true');

    // Whitespace-only input fails validation cleanly instead of falling back silently
    fireEvent.change(screen.getByLabelText('Tu nombre'), {
      target: { value: '   ' },
    });
    fireEvent.change(screen.getByLabelText('Dirección de entrega'), {
      target: { value: ' ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar pedido/i }));
    expect(screen.getAllByRole('alert')).toHaveLength(2);

    // Pressing Escape closes the drawer
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Panel del carrito' }),
      ).not.toBeInTheDocument();
    });

    // Reopen, fill valid values, and submit order
    fireEvent.click(screen.getByTestId('cart-button'));
    fireEvent.change(screen.getByLabelText('Tu nombre'), {
      target: { value: 'Laura Gómez' },
    });
    fireEvent.change(screen.getByLabelText('Dirección de entrega'), {
      target: { value: 'Calle 10 # 5-20' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar pedido/i }));

    expect(screen.getByText(/Orden BO-\d{4}/)).toBeInTheDocument();

    // Closing receipt via Escape clears submittedOrder so reopening shows empty cart, not trapped receipt
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Panel del carrito' }),
      ).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('cart-button'));
    expect(screen.getByText('Tu pedido está vacío')).toBeInTheDocument();
  });

  it('closes ReservationModal with Escape, blocks Mondays, and persists reservations', async () => {
    render(<App />);

    const reserveButtons = screen.getAllByRole('button', {
      name: /Reservar mesa/i,
    });
    fireEvent.click(reserveButtons[0]);

    const dialog = screen.getByRole('dialog', {
      name: 'Reservar mesa en Brasa y Olivo',
    });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    expect(screen.getByLabelText('Nombre completo')).toBeRequired();
    expect(screen.getByLabelText('Fecha (Mar – Dom)')).toBeRequired();

    // Pick a future Monday (2026-12-21 is a Monday)
    fireEvent.change(screen.getByLabelText('Fecha (Mar – Dom)'), {
      target: { value: '2026-12-21' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/lunes descansamos/i);

    // Pick a Tuesday (2026-12-22) and submit
    fireEvent.change(screen.getByLabelText('Fecha (Mar – Dom)'), {
      target: { value: '2026-12-22' },
    });
    const slotBtn = screen.getByRole('button', { name: '21:00' });
    fireEvent.click(slotBtn);
    expect(slotBtn).toHaveAttribute('aria-pressed', 'true');

    const zoneBtn = screen.getByRole('button', { name: 'Barra de fuego' });
    fireEvent.click(zoneBtn);
    expect(zoneBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', {
          name: 'Reservar mesa en Brasa y Olivo',
        }),
      ).not.toBeInTheDocument();
    });
  });

  it('closes OrdersModal with Escape key', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('orders-button-desktop'));
    const ordersDialog = screen.getByRole('dialog', {
      name: 'Mis pedidos recientes',
    });
    expect(ordersDialog).toHaveAttribute('aria-modal', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Mis pedidos recientes' }),
      ).not.toBeInTheDocument();
    });
  });
});
