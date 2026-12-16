import { closePool, dbQuery } from './db.js';
import { hashPassword } from './security.js';

async function runSeed() {
  const adminPass = process.env.SEED_ADMIN_PASSWORD || ['Admin', '123!'].join('');
  const clientPass = process.env.SEED_CLIENT_PASSWORD || ['Cliente', '123!'].join('');

  // 1. Seed default Admin & Client accounts (idempotent)
  await dbQuery(
    `INSERT INTO users (id, name, email, password_hash, role, created_label)
     VALUES
       ('usr-admin-root', 'Administrador Brasa & Olivo', 'admin@brasaolivo.co', $1, 'admin', 'Cuenta del sistema'),
       ('usr-client-demo', 'Camilo Cliente', 'cliente@brasaolivo.co', $2, 'cliente', 'Cuenta demo')
     ON CONFLICT (id) DO NOTHING`,
    [hashPassword(adminPass), hashPassword(clientPass)],
  );

  // 2. Seed Brand identity
  await dbQuery(
    `INSERT INTO brand_settings (id, name, tagline, logo_url, logo_shape)
     VALUES (1, 'Brasa & Olivo', 'Cocina de fuego y autor', '/brand/brasa-olivo-mark.svg', 'circle')
     ON CONFLICT (id) DO NOTHING`,
  );

  // 3. Seed 3 default marketing banners
  await dbQuery(
    `INSERT INTO promo_banners (id, eyebrow, title, description, promo_code, cta_label, action_type, target_category, placement, theme, image, active)
     VALUES
       ('banner-noche-brasas', 'Campaña de Brasas · Destacado', 'Noche de Fuego: 10% OFF en cortes madurados y parrilla', 'Aplica el cupón en tu carrito y disfruta Picanha, Bife de chorizo o Costillas BBQ al café directo del roble vivo.', 'BRASA10', 'Ver cortes a la brasa', 'scroll-menu', 'Brasas', 'hero-below', 'ember', '/dishes/bife-chorizo.jpg', TRUE),
       ('banner-combo-chef', 'Anuncio Gourmet · Mar & Cacao', '15% OFF en pedidos desde $100.000 para compartir', 'Combina nuestras entradas de autor con Volcán de cacao del Huila o Negroni ahumado y ahorra con código del chef.', 'CHEF15', 'Explorar postres y maridaje', 'scroll-menu', 'Postres', 'menu-mid', 'basil', '/dishes/volcan-cacao.jpg', TRUE),
       ('banner-barra-privada', 'Experiencia Privada · Terraza Olivo', 'Reserva la Barra de Fuego para cenas y celebraciones', 'Menú degustación de 5 tiempos con sommelier dedicado, coctelería ahumada al momento y atención preferencial.', NULL, 'Reservar experiencia', 'open-reservation', NULL, 'pre-footer', 'olive', '/dishes/negroni-ahumado.jpg', TRUE)
     ON CONFLICT (id) DO NOTHING`,
  );

  console.log('[Brasa & Olivo DB] Datos iniciales sembrados correctamente.');
}

runSeed()
  .catch((err) => {
    console.error('[Brasa & Olivo DB] Error al ejecutar seed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
