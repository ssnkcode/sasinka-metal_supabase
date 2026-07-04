-- ============================================================
-- SASINKA METAL - Configuración completa de Supabase
-- ============================================================
-- Ejecutá TODO este script en el SQL Editor de tu proyecto Supabase.
-- Crea la tabla de datos del CMS Y el usuario administrador.
-- ============================================================

-- ═══════════════════════════════════════════════════════════════
-- 1. CREAR TABLA PRINCIPAL DEL CMS
-- ═══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS cms_data (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1), -- única fila
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════════
-- 2. INSERTAR DATOS PREDETERMINADOS
-- ═══════════════════════════════════════════════════════════════
INSERT INTO cms_data (id, data)
SELECT 1, '{
  "hero": {
    "title": "SASINKA \nMETALES",
    "subtitle": "Compramos chatarra, cobre, aluminio y más en el acto."
  },
  "prices": [
    { "id": "acero", "name": "ACERO", "price": 200 },
    { "id": "aluminio", "name": "ALUMINIO", "price": 1200 },
    { "id": "bateria", "name": "BATERIA", "price": 350 },
    { "id": "bateria-moto", "name": "BATERIA MOTO", "price": 300 },
    { "id": "bocha-heladera", "name": "BOCHA HELADERA", "price": 5000 },
    { "id": "bronce", "name": "BRONCE", "price": 4500 },
    { "id": "cobre", "name": "COBRE", "price": 12500 },
    { "id": "plomo", "name": "PLOMO", "price": 600 },
    { "id": "radiador", "name": "RADIADOR", "price": 3000 },
    { "id": "calefon", "name": "CALEFON", "price": 3000 }
  ],
  "materials": [
    { "id": "acero", "name": "Acero", "image": "assets/materiales/acero.jpeg", "alt": "Planchas y piezas de acero", "price": 200, "isFlip": true, "offers": [{ "condition": "30 kilos o más", "price": 250 }] },
    { "id": "aluminio", "name": "Aluminio", "image": "assets/materiales/aluminio.jpeg", "alt": "Perfiles y piezas de aluminio", "price": 1200, "isFlip": false, "offers": [] },
    { "id": "bateria", "name": "Batería", "image": "assets/materiales/bateria.jpeg", "alt": "Baterías en desuso", "price": 350, "isFlip": false, "offers": [] },
    { "id": "bateria-moto", "name": "Batería Moto", "image": "assets/materiales/bateria-moto.jpeg", "alt": "Baterías de moto en desuso", "price": 300, "isFlip": false, "offers": [] },
    { "id": "bocha-heladera", "name": "Bocha Heladera", "image": "assets/materiales/bocha-heladera.jpeg", "alt": "Bocha de heladera", "price": 5000, "isFlip": false, "offers": [] },
    { "id": "bronce", "name": "Bronce", "image": "assets/materiales/bronce.jpeg", "alt": "Piezas de bronce", "price": 4500, "isFlip": true, "offers": [{ "condition": "30 kilo o más", "price": 5000 }] },
    { "id": "cobre", "name": "Cobre", "image": "assets/materiales/cobre.jpeg", "alt": "Cables y piezas de cobre", "price": 12500, "isFlip": true, "offers": [{ "condition": "50 kilo o más", "price": 13000 }] },
    { "id": "plomo", "name": "Plomo", "image": "assets/materiales/plomo.jpeg", "alt": "Piezas y bloques de plomo", "price": 600, "isFlip": true, "offers": [{ "condition": "30 kilo o más", "price": 800 }] },
    { "id": "radiador", "name": "Radiador", "image": "assets/materiales/radiador.jpeg", "alt": "Radiadores en desuso", "price": 3000, "isFlip": false, "offers": [] },
    { "id": "calefon", "name": "Calefón", "image": "assets/materiales/calefon.jpeg", "alt": "Calefones en desuso", "price": 3000, "isFlip": false, "offers": [] }
  ],
  "contact": {
    "address": "Santa María de Punilla, Córdoba.",
    "phone": "543541682310",
    "whatsappMessage": "Hola SASINKA Metal, quiero información sobre la venta de materiales.",
    "ctaText": "¿Querés una página como esta?",
    "ctaWhatsApp": "543541682310"
  },
  "site": {
    "title": "SASINKA Metal - Compra de Chatarra, Cobre, Aluminio",
    "description": "Compramos chatarra, cobre, aluminio y más en el acto. Planta de reciclaje en Santa María de Punilla, Córdoba. Consultanos sin compromiso.",
    "footerBrand": "SASINKA METALES"
  }
}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM cms_data WHERE id = 1);

-- ═══════════════════════════════════════════════════════════════
-- 3. TRIGGER: actualizar updated_at automáticamente
-- ═══════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION update_cms_data_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_cms_data_timestamp ON cms_data;
CREATE TRIGGER trigger_cms_data_timestamp
    BEFORE UPDATE ON cms_data
    FOR EACH ROW
    EXECUTE FUNCTION update_cms_data_timestamp();

-- ═══════════════════════════════════════════════════════════════
-- 4. SEGURIDAD (RLS)
-- ═══════════════════════════════════════════════════════════════
ALTER TABLE cms_data ENABLE ROW LEVEL SECURITY;

-- Lectura pública: la página web necesita leer los datos
CREATE POLICY "Lectura pública - cualquiera puede leer"
    ON cms_data
    FOR SELECT
    USING (true);

-- Escritura solo para usuarios autenticados (admin)
CREATE POLICY "Escritura solo admin autenticado"
    ON cms_data
    FOR UPDATE
    USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

-- ═══════════════════════════════════════════════════════════════
-- 5. CREAR USUARIO ADMIN EN SUPABASE AUTH (VERSIÓN CORREGIDA)
-- ═══════════════════════════════════════════════════════════════

-- 5a. Crear el usuario en auth.users
--     Email: ssnkcode@gmail.com
--     Contraseña: 846054S@si
DO $$
DECLARE
    _user_id uuid;
    _email text := 'ssnkcode@gmail.com';
    _password text := '846054S@si';
BEGIN
    -- Solo crear si no existe ya
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = _email) THEN
        _user_id := gen_random_uuid();

        INSERT INTO auth.users (
            instance_id, id, aud, role,
            email, encrypted_password,
            email_confirmed_at,
            raw_app_meta_data, raw_user_meta_data,
            created_at, updated_at,
            is_super_admin, is_sso_user
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            _user_id,
            'authenticated',
            'authenticated',
            _email,
            crypt(_password, gen_salt('bf', 10)), -- hashea la contraseña con bcrypt
            now(),     -- email ya confirmado (no necesita verificación)
            '{"provider":"email","providers":["email"]}',
            '{}',
            now(),
            now(),
            false,
            false
        );

        -- Crear la identidad vinculada (necesaria para que Supabase Auth funcione)
        INSERT INTO auth.identities (
            id, user_id, identity_data, provider, provider_id,
            last_sign_in_at, created_at, updated_at
        ) VALUES (
            gen_random_uuid(),
            _user_id,
            jsonb_build_object(
                'sub', _user_id,
                'email', _email
            ),
            'email',
            _email,
            now(),
            now(),
            now()
        );

        RAISE NOTICE '✅ Usuario admin creado: % / Contraseña: %', _email, _password;
    ELSE
        RAISE NOTICE 'ℹ️ El usuario % ya existe, se omitió la creación.', _email;
    END IF;
END;
$$;

-- ═══════════════════════════════════════════════════════════════
-- FIN DEL SCRIPT
-- ═══════════════════════════════════════════════════════════════
--
-- INSTRUCCIONES POST-EJECUCIÓN:
--
-- 1. Ejecutá todo el script en el SQL Editor.
--
-- 2. Andá a Authentication > Settings y asegurate que:
--    - "Enable email confirmations" esté DESACTIVADO (para que no
--      pida verificar el email cada vez que alguien se loguea).
--
-- 3. En tu proyecto, configurá js/supabase-config.js con:
--    - SUPABASE_URL: https://[tu-proyecto].supabase.co
--    - SUPABASE_ANON_KEY: la anon key pública
--    (Ambos valores están en Project Settings → API)
--
-- 4. Cuando entrés al CMS, usá:
--    Email: ssnkcode@gmail.com
--    Contraseña: 846054S@si
--
-- 5. IMPORTANTE sobre la SEGURIDAD de la contraseña:
--    La contraseña queda hasheada con bcrypt en auth.users.
--    NADIE, ni siquiera vos desde Supabase, puede ver la
--    contraseña original.
--
-- 6. Para cambiar la contraseña después:
--    Opción A: desde el mismo panel Admin CMS (cambio de contraseña)
--    Opción B: desde Supabase > Authentication > Users > (user) > Reset password
--    Opción C: ejecutando:
--        UPDATE auth.users
--        SET encrypted_password = crypt('nueva-pass', gen_salt('bf', 10))
--        WHERE email = 'ssnkcode@gmail.com';
-- ═══════════════════════════════════════════════════════════════