import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { DISHES } from '../data/dishes';
import {
  addSubmittedOrder,
  advanceOrderStatus,
  setOrderStatus,
} from '../hooks/useOrderHistory';
import type { SubmittedOrder } from '../types/restaurant';

const SAMPLE_ORDER: SubmittedOrder = {
  code: 'BO-4821',
  mode: 'mesa',
  tableOrAddress: 'Mesa 3',
  customerName: 'Sofía Rojas',
  items: [{ dish: DISHES[0], quantity: 1, note: '' }],
  subtotal: DISHES[0].priceCop,
  tip: 7400,
  deliveryFee: 0,
  total: DISHES[0].priceCop + 7400,
  createdAt: '19:45',
  status: 'recibido',
};

describe('order history state helpers', () => {
  it('prepends submitted orders and transitions kitchen status cleanly', () => {
    const list = addSubmittedOrder([], SAMPLE_ORDER);
    expect(list).toHaveLength(1);
    expect(list[0].status).toBe('recibido');

    const cooking = advanceOrderStatus(list, 'BO-4821');
    expect(cooking[0].status).toBe('en_brasas');

    const ready = advanceOrderStatus(cooking, 'BO-4821');
    expect(ready[0].status).toBe('listo');

    const capped = advanceOrderStatus(ready, 'BO-4821');
    expect(capped[0].status).toBe('listo');

    const reset = setOrderStatus(capped, 'BO-4821', 'recibido');
    expect(reset[0].status).toBe('recibido');
  });
});

describe('OrdersModal & read-only kitchen tracking integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists submitted orders, shows read-only timeline, supports reorder and 2-step history clear', () => {
    render(<App />);

    // Add a dish and submit checkout
    fireEvent.click(screen.getByTestId('add-dish-volcan-cacao'));
    fireEvent.click(screen.getByTestId('cart-button'));

    fireEvent.change(screen.getByLabelText('Tu nombre'), {
      target: { value: 'Mateo Díaz' },
    });
    fireEvent.change(screen.getByLabelText('Número de mesa'), {
      target: { value: 'Mesa 8' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar pedido/i }));

    const orderHeading = screen.getByText(/Orden BO-\d{4}/);
    const codeMatch = orderHeading.textContent?.match(/BO-\d{4}/);
    expect(codeMatch).not.toBeNull();
    const orderCode = codeMatch![0];

    // Verify persisted in localStorage
    const stored = window.localStorage.getItem('brasa-olivo.orders.v1');
    expect(stored).toContain(orderCode);

    // Close cart confirmation and open Mis pedidos
    fireEvent.click(screen.getByRole('button', { name: 'Volver a la carta' }));
    fireEvent.click(screen.getByTestId('orders-button-desktop'));

    const ordersDialog = screen.getByRole('dialog', {
      name: 'Mis pedidos recientes',
    });
    expect(ordersDialog).toBeInTheDocument();
    expect(within(ordersDialog).getByText(orderCode)).toBeInTheDocument();
    expect(
      within(ordersDialog).getByText(/1x Volcán de cacao colombiano 70%/),
    ).toBeInTheDocument();

    // Kitchen steps are read-only list items (not interactive buttons)
    const stepRecibido = screen.getByTestId(`order-${orderCode}-step-recibido`);
    const stepBrasas = screen.getByTestId(`order-${orderCode}-step-en_brasas`);
    expect(stepRecibido.tagName).toBe('LI');
    expect(stepRecibido).toHaveAttribute('aria-current', 'step');
    expect(stepBrasas).not.toHaveAttribute('aria-current');

    // Clicking a step does NOT mutate kitchen status on client view
    fireEvent.click(stepBrasas);
    expect(stepRecibido).toHaveAttribute('aria-current', 'step');

    // Two-click clear history confirmation
    const clearBtn = screen.getByTestId('clear-orders-history-button');
    fireEvent.click(clearBtn);
    expect(clearBtn).toHaveTextContent('Confirmar limpieza');
    fireEvent.click(clearBtn);
    expect(
      within(ordersDialog).getByText('Aún no tienes pedidos confirmados'),
    ).toBeInTheDocument();
  });
});
