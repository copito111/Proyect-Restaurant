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

  it('persists dish favorites in localStorage, filters by favorites, and sorts menu items', async () => {
    render(<App />);

    const favBtn = screen.getByTestId('favorite-dish-volcan-cacao');
    expect(favBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(favBtn);
    expect(favBtn).toHaveAttribute('aria-pressed', 'true');
    expect(window.localStorage.getItem('brasa-olivo.favorites.v1')).toContain(
      'volcan-cacao',
    );

    fireEvent.click(screen.getByTestId('filter-favorites-button'));
    expect(screen.getByText('Volcán de cacao colombiano 70%')).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByText('Picanha madurada a la brasa'),
      ).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('filter-favorites-button'));
    const sortSelect = screen.getByTestId('menu-sort-select') as HTMLSelectElement;
    fireEvent.change(sortSelect, { target: { value: 'price-asc' } });
    expect(sortSelect.value).toBe('price-asc');
  });

  it('validates and confirms subscription in the editorial Footer newsletter', () => {
    render(<App />);

    expect(screen.getByTestId('site-footer')).toBeInTheDocument();

    const emailInput = screen.getByTestId('footer-newsletter-input');
    const submitBtn = screen.getByTestId('footer-newsletter-submit');

    fireEvent.change(emailInput, { target: { value: 'correo-invalido' } });
    fireEvent.click(submitBtn);
    expect(screen.getByTestId('footer-newsletter-error')).toBeInTheDocument();

    fireEvent.change(emailInput, { target: { value: 'camilo@brasaolivo.co' } });
    fireEvent.click(submitBtn);
    expect(screen.getByTestId('footer-newsletter-success')).toHaveTextContent(
      /BRASA10/i,
    );
  });
});
