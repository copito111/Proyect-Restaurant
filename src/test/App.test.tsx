import { describe, expect, it, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App';

describe('Brasa & Olivo interactive flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the Masonry catalog, filters categories, and adds a dish to cart', async () => {
    render(<App />);

    expect(screen.getByTestId('masonry-grid')).toBeInTheDocument();
    expect(screen.getByText('Picanha madurada a la brasa')).toBeInTheDocument();

    // Filter by Postres
    fireEvent.click(screen.getByRole('tab', { name: 'Postres' }));
    expect(screen.getByText('Volcán de cacao colombiano 70%')).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByText('Picanha madurada a la brasa'),
      ).not.toBeInTheDocument();
    });

    // Add dessert to cart and verify badge updates + drawer opens
    fireEvent.click(screen.getByTestId('add-dish-volcan-cacao'));
    expect(screen.getByTestId('cart-button')).toHaveTextContent('1');

    fireEvent.click(screen.getByTestId('cart-button'));
    expect(
      screen.getByRole('complementary', { name: 'Panel del carrito' }),
    ).toBeInTheDocument();
  });

  it('opens and confirms a table reservation', () => {
    render(<App />);

    const reserveButtons = screen.getAllByRole('button', {
      name: /Reservar mesa/i,
    });
    fireEvent.click(reserveButtons[0]);

    const nameInput = screen.getByLabelText('Nombre completo');
    fireEvent.change(nameInput, { target: { value: 'Camilo Tamayo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reserva' }));

    expect(screen.getByText('Reserva confirmada')).toBeInTheDocument();
    expect(screen.getByText(/RES-\d{4}/)).toBeInTheDocument();
  });
});
