import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App';

describe('Keyboard accessibility, ARIA roles, and form validations', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('closes DishModal with Escape key and exposes dialog ARIA attributes', async () => {
    render(<App />);

    fireEvent.click(screen.getByText('Picanha madurada a la brasa'));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'dish-modal-title');

    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('closes CartDrawer with Escape key and validates checkout form fields', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('add-dish-volcan-cacao'));
    fireEvent.click(screen.getByTestId('cart-button'));

    const drawer = screen.getByRole('complementary', {
      name: 'Panel del carrito',
    });
    expect(drawer).toHaveAttribute('aria-modal', 'true');

    // Mode and tip buttons expose aria-pressed
    const mesaBtn = screen.getByRole('button', { name: 'En mesa' });
    const domicilioBtn = screen.getByRole('button', { name: 'Domicilio' });
    expect(mesaBtn).toHaveAttribute('aria-pressed', 'true');
    expect(domicilioBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(domicilioBtn);
    expect(domicilioBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Dirección de entrega')).toBeRequired();
    expect(screen.getByLabelText('Tu nombre')).toBeRequired();

    // Pressing Escape closes the drawer
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('complementary', { name: 'Panel del carrito' }),
      ).not.toBeInTheDocument();
    });

    // Reopen and submit valid checkout
    fireEvent.click(screen.getByTestId('cart-button'));
    fireEvent.change(screen.getByLabelText('Tu nombre'), {
      target: { value: 'Laura Gómez' },
    });
    fireEvent.change(screen.getByLabelText('Dirección de entrega'), {
      target: { value: 'Calle 10 # 5-20' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar pedido/i }));

    expect(screen.getByText(/Orden BO-\d{4}/)).toBeInTheDocument();
  });

  it('closes ReservationModal with Escape key and validates reservation controls', async () => {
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
    expect(screen.getByLabelText('Fecha')).toBeRequired();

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
});
