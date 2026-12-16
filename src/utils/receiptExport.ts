import type { ReservationData, SubmittedOrder } from '../types/restaurant';
import { formatCop } from './menu';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildOrdersCsv(orders: readonly SubmittedOrder[]): string {
  const header = [
    'Codigo',
    'Fecha/Hora',
    'Cliente',
    'Correo',
    'Modalidad',
    'Mesa/Direccion',
    'Decision Admin',
    'Estado Cocina',
    'Platos',
    'Subtotal COP',
    'Propina COP',
    'Domicilio COP',
    'Total COP',
  ];

  const rows = orders.map((order) => [
    order.code,
    order.createdAt,
    order.customerName,
    order.customerEmail ?? '',
    order.mode,
    order.tableOrAddress,
    order.adminDecision ?? 'pendiente',
    order.status,
    order.items.map((i) => `${i.quantity}x ${i.dish.name}`).join(' | '),
    order.subtotal,
    order.tip,
    order.deliveryFee,
    order.total,
  ]);

  return [header, ...rows]
    .map((line) => line.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function buildReservationsCsv(
  reservations: readonly ReservationData[],
): string {
  const header = [
    'Codigo',
    'Nombre',
    'Correo',
    'Fecha',
    'Hora',
    'Comensales',
    'Zona',
    'Estado',
    'Ocasion',
  ];

  const rows = reservations.map((res) => [
    res.code,
    res.guestName,
    res.guestEmail ?? '',
    res.date,
    res.time,
    res.guests,
    res.zone,
    res.status ?? 'pendiente',
    res.occasion,
  ]);

  return [header, ...rows]
    .map((line) => line.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildOrderShareSummary(
  order: SubmittedOrder,
  brandName = 'Brasa & Olivo',
): string {
  const lines = [
    `🔥 ${brandName} — Comprobante ${order.code}`,
    `Cliente: ${order.customerName}`,
    `Entrega: ${order.mode === 'mesa' ? 'En mesa' : 'Domicilio'} · ${order.tableOrAddress}`,
    `Hora: ${order.createdAt}`,
    '',
    'Detalle:',
    ...order.items.map(
      (i) => `• ${i.quantity}x ${i.dish.name} — ${formatCop(i.dish.priceCop * i.quantity)}`,
    ),
    '',
    `Subtotal: ${formatCop(order.subtotal)}`,
    ...(order.deliveryFee > 0 ? [`Domicilio: ${formatCop(order.deliveryFee)}`] : []),
    ...(order.tip > 0 ? [`Propina: ${formatCop(order.tip)}`] : []),
    `Total: ${formatCop(order.total)}`,
  ];
  return lines.join('\n');
}

export function buildOrderReceiptHtml(
  order: SubmittedOrder,
  brandName = 'Brasa & Olivo',
): string {
  const safeBrand = escapeHtml(brandName);
  const safeCustomer = escapeHtml(order.customerName);
  const safeLocation = escapeHtml(order.tableOrAddress);
  const itemsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #e5dec9;">${item.quantity}x ${escapeHtml(item.dish.name)}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e5dec9;text-align:right;font-weight:600;">${escapeHtml(formatCop(item.dish.priceCop * item.quantity))}</td>
      </tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Comprobante ${escapeHtml(order.code)} — ${safeBrand}</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#FAF8F3;color:#141A16;padding:32px;max-width:520px;margin:0 auto;">
  <div style="background:#141A16;color:#FAF8F3;padding:24px;border-radius:16px 16px 0 0;">
    <p style="margin:0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#E5A243;">Comprobante Digital</p>
    <h1 style="margin:6px 0 0;font-size:24px;">${safeBrand}</h1>
    <p style="margin:4px 0 0;font-size:12px;color:#B8C2BA;">Orden ${escapeHtml(order.code)} · ${escapeHtml(order.createdAt)}</p>
  </div>
  <div style="background:#fff;padding:24px;border:1px solid #e5dec9;border-top:none;border-radius:0 0 16px 16px;">
    <p style="margin:0 0 6px;font-size:13px;"><strong>Cliente:</strong> ${safeCustomer}</p>
    <p style="margin:0 0 16px;font-size:13px;"><strong>Modalidad:</strong> ${order.mode === 'mesa' ? 'En mesa' : 'Domicilio'} · ${safeLocation}</p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      ${itemsHtml}
    </table>
    <div style="margin-top:16px;font-size:13px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Subtotal</span><span>${escapeHtml(formatCop(order.subtotal))}</span></div>
      ${order.deliveryFee > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Domicilio</span><span>${escapeHtml(formatCop(order.deliveryFee))}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><span>Propina</span><span>${escapeHtml(formatCop(order.tip))}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:700;border-top:2px solid #141A16;padding-top:10px;"><span>Total</span><span>${escapeHtml(formatCop(order.total))}</span></div>
    </div>
    <p style="margin:20px 0 0;font-size:11px;color:#5C665E;text-align:center;">Carrera 7 # 18–42, Terraza Olivo · Neiva, Colombia</p>
  </div>
</body>
</html>`;
}

export function printOrderReceipt(
  order: SubmittedOrder,
  brandName = 'Brasa & Olivo',
): void {
  if (typeof window === 'undefined') return;
  const html = buildOrderReceiptHtml(order, brandName);
  const win = window.open('', '_blank', 'width=620,height=760');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
}
