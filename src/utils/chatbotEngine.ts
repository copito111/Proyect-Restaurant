import type {
  Dish,
  PromoBanner,
  PublicUser,
  SubmittedOrder,
  UserRole,
} from '../types/restaurant';
import { formatCop } from './menu';

export type ChatActionId =
  | 'open-cart'
  | 'open-orders'
  | 'open-reservation'
  | 'open-login'
  | 'open-register'
  | 'open-recovery'
  | 'open-admin'
  | 'scroll-menu';

export interface ChatAction {
  readonly id: ChatActionId;
  readonly label: string;
}

export interface ChatContext {
  readonly role: UserRole;
  readonly user: PublicUser | null;
  readonly brandName: string;
  readonly dishes: readonly Dish[];
  readonly banners: readonly PromoBanner[];
  readonly orders: readonly SubmittedOrder[];
  readonly cartCount: number;
}

export interface ChatReply {
  readonly text: string;
  readonly dishes?: readonly Dish[];
  readonly actions?: readonly ChatAction[];
  readonly suggestions?: readonly string[];
}

export interface ChatMessage {
  readonly id: string;
  readonly sender: 'bot' | 'user';
  readonly text: string;
  readonly time: string;
  readonly dishes?: readonly Dish[];
  readonly actions?: readonly ChatAction[];
}

function normalizeQuery(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function getWelcomeReply(ctx: ChatContext): ChatReply {
  const firstName = ctx.user?.name.split(' ')[0];

  if (ctx.role === 'admin') {
    const pending = ctx.orders.filter(
      (o) => (o.adminDecision ?? 'pendiente') === 'pendiente',
    ).length;
    return {
      text: `¡Hola${firstName ? `, ${firstName}` : ''}! Soy el asistente de ${ctx.brandName}. Ahora tienes ${pending} ${pending === 1 ? 'pedido pendiente' : 'pedidos pendientes'} por confirmar y ${ctx.dishes.length} platos activos en la carta.`,
      actions: [
        { id: 'open-admin', label: 'Abrir Consola Admin' },
        { id: 'open-orders', label: 'Ver seguimiento' },
      ],
      suggestions: [
        '¿Cuántos pedidos pendientes hay?',
        'Muéstrame promociones activas',
        'Recomiéndame un corte a la brasa',
      ],
    };
  }

  if (ctx.role === 'cliente') {
    return {
      text: `¡Bienvenido de vuelta${firstName ? `, ${firstName}` : ''}! Soy tu concierge en ${ctx.brandName}. Puedo sugerirte platos según tu antojo, darte cupones activos o revisar cómo va tu pedido.`,
      actions: [
        { id: 'open-orders', label: 'Ver mis pedidos' },
        { id: 'open-reservation', label: 'Reservar mesa' },
      ],
      suggestions: [
        'Recomiéndame un corte a la brasa',
        '¿Qué cupones tienen hoy?',
        '¿Cómo va mi pedido?',
        'Opciones vegetarianas o sin gluten',
      ],
    };
  }

  return {
    text: `¡Hola! Soy el asistente virtual de ${ctx.brandName}. Te guío por nuestra carta de ${ctx.dishes.length} platos, te recomiendo maridajes, te comparto cupones de descuento o te ayudo a crear tu cuenta cliente.`,
    actions: [
      { id: 'open-register', label: 'Crear cuenta cliente' },
      { id: 'open-reservation', label: 'Reservar mesa' },
    ],
    suggestions: [
      'Recomiéndame lo mejor del chef',
      '¿Qué cupones tienen hoy?',
      'Opciones vegetarianas o sin gluten',
      'Horarios y ubicación',
    ],
  };
}

export function generateChatbotReply(
  rawInput: string,
  ctx: ChatContext,
): ChatReply {
  const q = normalizeQuery(rawInput);

  // 1. Password recovery help
  if (
    /contrasena|clave|olvide|olvidaste|recuperar|restablecer/.test(q)
  ) {
    return {
      text: 'Si olvidaste tu contraseña de cliente, puedes cambiarla en segundos con nuestro código temporal de 6 dígitos y volver a iniciar sesión de inmediato.',
      actions: [{ id: 'open-recovery', label: 'Recuperar contraseña ahora' }],
      suggestions: ['¿Cómo creo una cuenta?', 'Recomiéndame lo mejor del chef'],
    };
  }

  // 2. Register / Login / Account / Roles guidance
  if (
    /registr|cuenta|iniciar sesion|login|rol|visitante|admin|panel/.test(q)
  ) {
    if (ctx.role === 'admin') {
      return {
        text: 'Estás conectado como Administrador. Desde la Consola Admin puedes aceptar o rechazar pedidos, subir fotos de platos, administrar cuentas y publicar banners de marketing.',
        actions: [{ id: 'open-admin', label: 'Abrir Consola Admin' }],
      };
    }
    return {
      text:
        ctx.role === 'cliente'
          ? `Ya tienes sesión activa como Cliente (${ctx.user?.email}). Tus pedidos se vinculan a tu cuenta para que veas cuando administración los confirme.`
          : 'Ahora navegas como Visitante. Puedes crear tu cuenta de Cliente en 30 segundos para prellenar tus pedidos y ver la confirmación en tiempo real, o probar el acceso demo Admin.',
      actions:
        ctx.role === 'cliente'
          ? [
              { id: 'open-orders', label: 'Ver mis pedidos' },
              { id: 'open-cart', label: `Abrir carrito (${ctx.cartCount})` },
            ]
          : [
              { id: 'open-register', label: 'Crear cuenta cliente' },
              { id: 'open-login', label: 'Iniciar sesión' },
            ],
      suggestions: ['Olvidé mi contraseña', '¿Qué cupones tienen hoy?'],
    };
  }

  // 3. Order status / tracking
  if (/pedido|orden|comanda|seguimiento|pendiente|cocina/.test(q)) {
    if (ctx.orders.length === 0) {
      return {
        text: 'Todavía no tienes pedidos registrados en esta sesión. Agrega cualquier plato desde la carta (o directo desde mis recomendaciones) y confírmalo en tu carrito.',
        actions: [
          { id: 'scroll-menu', label: 'Explorar la carta' },
          { id: 'open-cart', label: `Ir al carrito (${ctx.cartCount})` },
        ],
        suggestions: ['Recomiéndame un corte a la brasa', 'Platos más económicos'],
      };
    }

    const latest = ctx.orders[0];
    const pendingCount = ctx.orders.filter(
      (o) => (o.adminDecision ?? 'pendiente') === 'pendiente',
    ).length;
    const decisionText =
      latest.adminDecision === 'confirmado'
        ? 'Confirmado por Admin'
        : latest.adminDecision === 'rechazado'
          ? 'Rechazado'
          : 'Pendiente de confirmación';
    const kitchenText =
      latest.status === 'listo'
        ? 'Listo para entregar'
        : latest.status === 'en_brasas'
          ? 'En brasas'
          : 'Recibido en cocina';

    return {
      text: `Tu pedido más reciente es ${latest.code} (${formatCop(latest.total)}). Estado administrativo: ${decisionText} · Cocina: ${kitchenText}.${
        ctx.role === 'admin'
          ? ` En total tienes ${pendingCount} por aprobar.`
          : ''
      }`,
      actions:
        ctx.role === 'admin'
          ? [
              { id: 'open-admin', label: 'Gestionar en Consola Admin' },
              { id: 'open-orders', label: 'Ver historial' },
            ]
          : [{ id: 'open-orders', label: 'Abrir mis pedidos' }],
      suggestions: ['¿Qué cupones tienen hoy?', 'Recomiéndame un postre'],
    };
  }

  // 4. Coupons / Promotions / Marketing banners
  if (/cupon|promo|descuento|oferta|codigo|barato|ahorr/.test(q)) {
    const activePromos = ctx.banners
      .filter((b) => b.active && b.promoCode)
      .map((b) => `${b.promoCode} (${b.title})`);
    const promoSummary =
      activePromos.length > 0
        ? activePromos.join(' · ')
        : 'BRASA10 (-10% en tu pedido) y CHEF15 (-15% en pedidos desde $100.000)';

    return {
      text: `Estas son las promociones vigentes hoy: ${promoSummary}. Puedes aplicar el código directamente en el panel de tu carrito antes de confirmar.`,
      actions: [
        { id: 'open-cart', label: `Aplicar en carrito (${ctx.cartCount})` },
        { id: 'scroll-menu', label: 'Ver la carta' },
      ],
      suggestions: ['Platos más económicos', 'Recomiéndame lo mejor del chef'],
    };
  }

  // 5. Reservations / Table booking
  if (/reserv|mesa|cumple|celebracion|grupo|terraza/.test(q)) {
    return {
      text: 'Puedes reservar mesa sin costo en nuestra Barra de Fuego, Salón Principal o Terraza Olivo. Al confirmar recibirás tu código RES-XXXX al instante.',
      actions: [{ id: 'open-reservation', label: 'Reservar mesa ahora' }],
      suggestions: ['Horarios y ubicación', 'Recomiéndame coctelería'],
    };
  }

  // 6. Hours, Location & Delivery
  if (/horario|hora|abierto|ubicacion|direccion|donde|neiva|domicilio|envio/.test(q)) {
    return {
      text: 'Estamos en Carrera 7 # 18–42, Terraza Olivo (Zona Rosa, Neiva). Horario: Mar–Jue 12:00 m. – 10:30 p.m., Vie–Sáb hasta 11:30 p.m. y Domingos hasta 9:30 p.m. También tenemos domicilio en Neiva ($6.000).',
      actions: [
        { id: 'open-reservation', label: 'Reservar mesa' },
        { id: 'scroll-menu', label: 'Pedir a domicilio' },
      ],
      suggestions: ['¿Qué cupones tienen hoy?', 'Recomiéndame lo mejor del chef'],
    };
  }

  // 7. Dietary: Vegetarian / Gluten-free
  if (/vegetarian|veggie|sin gluten|celiac|saludable|liger|ensalada/.test(q)) {
    const isGlutenFree = /gluten|celiac/.test(q);
    const matches = ctx.dishes
      .filter((d) =>
        isGlutenFree
          ? d.tags.includes('Sin gluten')
          : d.tags.includes('Vegetariano') || d.tags.includes('Sin gluten'),
      )
      .slice(0, 3);
    return {
      text: isGlutenFree
        ? 'Estas son nuestras mejores opciones certificadas Sin Gluten en la carta:'
        : 'Aquí tienes excelentes alternativas Vegetarianas y frescas disponibles ahora:',
      dishes: matches,
      suggestions: ['Recomiéndame bebidas', '¿Qué cupones tienen hoy?'],
    };
  }

  // 8. Desserts / Sweet
  if (/postre|dulce|cacao|chocolate|tiramisu|cheesecake/.test(q)) {
    const desserts = ctx.dishes.filter((d) => d.category === 'Postres').slice(0, 3);
    return {
      text: 'Para cerrar con broche de oro, nuestros postres de autor son irresistibles (puedes agregarlos directo aquí):',
      dishes: desserts,
      suggestions: ['Recomiéndame coctelería', '¿Qué cupones tienen hoy?'],
    };
  }

  // 9. Drinks / Cocktails / Pairing
  if (/bebida|coctel|trago|vino|maridaje|limonada|negroni|tomar/.test(q)) {
    const drinks = ctx.dishes
      .filter((d) => d.category === 'Coctelería')
      .slice(0, 3);
    return {
      text: 'Nuestra barra de autor prepara coctelería ahumada al momento y bebidas frescas del Huila:',
      dishes: drinks,
      suggestions: ['Recomiéndame un corte a la brasa', 'Reservar mesa'],
    };
  }

  // 10. Seafood / Fish
  if (/mar|pulpo|salmon|atun|ceviche|pescado|marisco/.test(q)) {
    const sea = ctx.dishes
      .filter((d) =>
        /pulpo|salmon|atun|ceviche/i.test(
          normalizeQuery(`${d.name} ${d.description}`),
        ),
      )
      .slice(0, 3);
    return {
      text: 'Si buscas sabores de mar con toque de brasa y cítricos frescos, te recomiendo:',
      dishes: sea,
      suggestions: ['Recomiéndame coctelería', '¿Qué cupones tienen hoy?'],
    };
  }

  // 11. Budget / Economical / Fast
  if (/economic|barat|menos precio|accesible|rapido|prisa/.test(q)) {
    const isFast = /rapido|prisa/.test(q);
    const sorted = [...ctx.dishes]
      .sort((a, b) =>
        isFast ? a.prepMinutes - b.prepMinutes : a.priceCop - b.priceCop,
      )
      .slice(0, 3);
    return {
      text: isFast
        ? 'Estos son los platos que salen más rápido desde nuestra cocina:'
        : 'Estas son las opciones más accesibles en precio para disfrutar hoy (y recuerda que puedes usar BRASA10):',
      dishes: sorted,
      suggestions: ['¿Qué cupones tienen hoy?', 'Recomiéndame lo mejor del chef'],
    };
  }

  // 12. Grill / Steaks / Chef favorites
  if (/brasa|carne|corte|parrilla|picanha|bife|costilla|chef|mejor|recomiend|suger/.test(q)) {
    const grill = ctx.dishes
      .filter((d) => d.category === 'Brasas' || d.featured)
      .slice(0, 3);
    return {
      text: 'Los imperdibles de nuestra parrilla de roble vivo recomendados por el chef:',
      dishes: grill,
      suggestions: ['Recomiéndame un postre', '¿Qué cupones tienen hoy?'],
    };
  }

  // 13. Direct search against live dish names / ingredients
  const directMatches = ctx.dishes
    .filter((d) => {
      const hay = normalizeQuery(
        `${d.name} ${d.subtitle} ${d.category} ${d.ingredients.join(' ')}`,
      );
      return q.length >= 3 && hay.includes(q);
    })
    .slice(0, 3);

  if (directMatches.length > 0) {
    return {
      text: `Encontré ${directMatches.length} ${directMatches.length === 1 ? 'plato que coincide' : 'platos que coinciden'} con "${rawInput.trim()}":`,
      dishes: directMatches,
      suggestions: ['¿Qué cupones tienen hoy?', 'Abrir carrito'],
    };
  }

  // 14. Greeting / Thanks / Fallback
  if (/^(hola|buenas|hey|saludos|que tal|gracias|muchas gracias)/.test(q)) {
    return {
      text: /gracias/.test(q)
        ? '¡Con mucho gusto! Aquí estaré si necesitas otra recomendación, un cupón o ayuda con tu pedido.'
        : `¡Hola! Pregúntame por cortes a la brasa, opciones sin gluten, postres, cupones de descuento, estado de tu pedido o cómo reservar.`,
      suggestions: [
        'Recomiéndame lo mejor del chef',
        '¿Qué cupones tienen hoy?',
        'Horarios y ubicación',
        '¿Cómo va mi pedido?',
      ],
    };
  }

  return {
    text: 'Puedo recomendarte platos de nuestra carta (brasas, mariscos, vegetarianos, postres o coctelería), darte cupones activos, consultar tus pedidos o ayudarte a reservar mesa. ¿Qué te gustaría explorar?',
    actions: [
      { id: 'scroll-menu', label: 'Ver la carta' },
      { id: 'open-reservation', label: 'Reservar mesa' },
    ],
    suggestions: [
      'Recomiéndame un corte a la brasa',
      'Platos más económicos',
      '¿Qué cupones tienen hoy?',
      'Olvidé mi contraseña',
    ],
  };
}
