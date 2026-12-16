-- Brasa & Olivo (Proyect-Restaurant) — PostgreSQL Relational Schema
-- Compatible with PostgreSQL 15+ (Docker local, Neon, Supabase, Vercel Postgres)

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Users & Roles
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          VARCHAR(80) NOT NULL,
  email         VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'cliente' CHECK (role IN ('cliente', 'admin')),
  avatar        TEXT,
  created_label VARCHAR(40) NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 2. Password Reset OTP Tokens (Real Recovery Flow)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         BIGSERIAL PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email      VARCHAR(160) NOT NULL,
  code_hash  TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reset_tokens_email_active
  ON password_reset_tokens (LOWER(email), expires_at)
  WHERE used_at IS NULL;

-- 3. Menu Dishes Catalog (CRUD)
CREATE TABLE IF NOT EXISTS dishes (
  id           TEXT PRIMARY KEY,
  name         VARCHAR(140) NOT NULL,
  subtitle     VARCHAR(220) NOT NULL DEFAULT '',
  description  TEXT NOT NULL DEFAULT '',
  category     VARCHAR(40) NOT NULL CHECK (category IN ('Brasas', 'Entradas', 'Fuertes', 'Postres', 'Coctelería')),
  price_cop    INTEGER NOT NULL CHECK (price_cop >= 1000),
  prep_minutes INTEGER NOT NULL DEFAULT 15 CHECK (prep_minutes >= 1),
  calories     INTEGER NOT NULL DEFAULT 450 CHECK (calories >= 10),
  image        TEXT NOT NULL,
  aspect       VARCHAR(16) NOT NULL DEFAULT 'square' CHECK (aspect IN ('tall', 'square', 'wide')),
  tags         JSONB NOT NULL DEFAULT '[]'::jsonb,
  ingredients  JSONB NOT NULL DEFAULT '[]'::jsonb,
  pairing      VARCHAR(220) NOT NULL DEFAULT '',
  featured     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dishes_category ON dishes (category);

DROP TRIGGER IF EXISTS trg_dishes_updated_at ON dishes;
CREATE TRIGGER trg_dishes_updated_at
  BEFORE UPDATE ON dishes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 4. Orders & Admin Confirmation Workflow (CRUD)
CREATE TABLE IF NOT EXISTS orders (
  code             VARCHAR(32) PRIMARY KEY,
  mode             VARCHAR(20) NOT NULL CHECK (mode IN ('mesa', 'domicilio')),
  table_or_address VARCHAR(200) NOT NULL,
  customer_name    VARCHAR(120) NOT NULL,
  customer_email   VARCHAR(160),
  items            JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal         INTEGER NOT NULL DEFAULT 0,
  tip              INTEGER NOT NULL DEFAULT 0,
  delivery_fee     INTEGER NOT NULL DEFAULT 0,
  total            INTEGER NOT NULL DEFAULT 0,
  status           VARCHAR(20) NOT NULL DEFAULT 'recibido' CHECK (status IN ('recibido', 'en_brasas', 'listo')),
  admin_decision   VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (admin_decision IN ('pendiente', 'confirmado', 'rechazado')),
  admin_note       TEXT,
  created_label    VARCHAR(40) NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_decision ON orders (admin_decision);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5. Table Reservations (CRUD)
CREATE TABLE IF NOT EXISTS reservations (
  code             VARCHAR(32) PRIMARY KEY,
  guest_name       VARCHAR(120) NOT NULL,
  guest_email      VARCHAR(160),
  reservation_date DATE NOT NULL,
  reservation_time VARCHAR(20) NOT NULL,
  guests           INTEGER NOT NULL CHECK (guests BETWEEN 1 AND 20),
  zone             VARCHAR(60) NOT NULL,
  occasion         VARCHAR(140) NOT NULL DEFAULT '',
  status           VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmada', 'cancelada')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_reservations_updated_at ON reservations;
CREATE TRIGGER trg_reservations_updated_at
  BEFORE UPDATE ON reservations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 6. Brand Identity (Singleton Row)
CREATE TABLE IF NOT EXISTS brand_settings (
  id         SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name       VARCHAR(120) NOT NULL,
  tagline    VARCHAR(180) NOT NULL DEFAULT '',
  logo_url   TEXT NOT NULL,
  logo_shape VARCHAR(20) NOT NULL DEFAULT 'circle' CHECK (logo_shape IN ('circle', 'rounded')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_brand_settings_updated_at ON brand_settings;
CREATE TRIGGER trg_brand_settings_updated_at
  BEFORE UPDATE ON brand_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 7. Marketing & Section Promo Banners (CRUD)
CREATE TABLE IF NOT EXISTS promo_banners (
  id              TEXT PRIMARY KEY,
  eyebrow         VARCHAR(140) NOT NULL,
  title           VARCHAR(200) NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  promo_code      VARCHAR(40),
  cta_label       VARCHAR(80) NOT NULL,
  action_type     VARCHAR(30) NOT NULL CHECK (action_type IN ('scroll-menu', 'open-reservation', 'open-cart')),
  target_category VARCHAR(40),
  placement       VARCHAR(30) NOT NULL CHECK (placement IN ('hero-below', 'menu-mid', 'pre-footer')),
  theme           VARCHAR(20) NOT NULL DEFAULT 'ember' CHECK (theme IN ('ember', 'olive', 'basil')),
  image           TEXT NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_banners_placement_active ON promo_banners (placement, active);

DROP TRIGGER IF EXISTS trg_promo_banners_updated_at ON promo_banners;
CREATE TRIGGER trg_promo_banners_updated_at
  BEFORE UPDATE ON promo_banners
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
