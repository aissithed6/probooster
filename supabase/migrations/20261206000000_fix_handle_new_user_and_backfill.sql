-- =====================================================
-- MIGRATION : 20261206000000_fix_handle_new_user_and_backfill.sql
--
-- PROBLÈME :
--   Des comptes existent dans auth.users mais n'ont AUCUNE ligne dans
--   public.users. Le contrôle de rôle (assertVendor) échoue alors avec
--   « Impossible de vérifier le rôle de l'utilisateur. » et les sections
--   vendeur (statistiques, analyses...) renvoient une erreur 500.
--
-- CAUSE :
--   handle_new_user() effectuait ses 3 INSERT (public.users,
--   public.user_profiles, public.loyalty_points) dans un SEUL bloc
--   protégé par un unique EXCEPTION WHEN OTHERS. En PL/pgSQL, une
--   exception annule TOUTES les modifications du bloc : si l'INSERT du
--   profil ou des points échouait, la ligne public.users insérée juste
--   avant était supprimée elle aussi, alors que le compte auth.users
--   restait créé.
--
-- SOLUTION :
--   1. Isoler chaque INSERT dans son propre sous-bloc BEGIN ... EXCEPTION
--      afin qu'un échec secondaire (profil / points) n'annule plus la
--      création de la ligne public.users.
--   2. Rattraper les comptes déjà concernés (lignes manquantes).
-- =====================================================

-- =====================================================
-- 1. SUPPRIMER L'ANCIEN TRIGGER
-- =====================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- =====================================================
-- 2. RECONSTRUIRE LA FONCTION handle_new_user()
--    avec des blocs d'exception ISOLÉS par INSERT
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    user_role       TEXT;
    user_metadata   JSONB;
    first_name_val  TEXT;
    last_name_val   TEXT;
    phone_val       TEXT;
    country_val     TEXT;
BEGIN
    -- Récupérer les métadonnées envoyées par le client (options.data du signUp)
    user_metadata := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);

    -- Extraire le rôle (par défaut 'client')
    user_role := COALESCE(user_metadata->>'role', 'client');

    -- Normaliser le rôle pour respecter la contrainte users_role_check
    IF user_role NOT IN (
        'client', 'vendor', 'admin', 'super_admin',
        'driver', 'ops', 'order_manager', 'delivery_supervisor',
        'marketing_manager', 'finance_manager'
    ) THEN
        user_role := 'client';
    END IF;

    -- Valeurs par défaut sûres pour les colonnes NOT NULL de user_profiles
    first_name_val := COALESCE(NULLIF(user_metadata->>'first_name', ''), 'Prénom');
    last_name_val  := COALESCE(NULLIF(user_metadata->>'last_name', ''), 'Nom');
    phone_val      := NULLIF(user_metadata->>'phone', '');
    country_val    := COALESCE(NULLIF(user_metadata->>'country', ''), 'Bénin');

    -- -------------------------------------------------
    -- INSERT 1 : public.users (critique, bloqué isolément)
    -- -------------------------------------------------
    BEGIN
        INSERT INTO public.users (id, email, role, status, account_type)
        VALUES (
            NEW.id,
            NEW.email,
            user_role,
            'pending',
            CASE WHEN user_role = 'vendor' THEN 'seller' ELSE 'buyer' END
        )
        ON CONFLICT (id) DO NOTHING;
    EXCEPTION
        WHEN OTHERS THEN
            RAISE WARNING 'handle_new_user: échec INSERT public.users pour % (%) : %',
                NEW.email, NEW.id, SQLERRM;
    END;

    -- -------------------------------------------------
    -- INSERT 2 : public.user_profiles (isolé)
    -- -------------------------------------------------
    BEGIN
        INSERT INTO public.user_profiles
            (user_id, first_name, last_name, phone, country)
        VALUES
            (NEW.id, first_name_val, last_name_val, phone_val, country_val);
    EXCEPTION
        WHEN OTHERS THEN
            RAISE WARNING 'handle_new_user: échec INSERT public.user_profiles pour % (%) : %',
                NEW.email, NEW.id, SQLERRM;
    END;

    -- -------------------------------------------------
    -- INSERT 3 : public.loyalty_points (isolé)
    -- -------------------------------------------------
    BEGIN
        INSERT INTO public.loyalty_points
            (user_id, points_balance, fcfa_value, is_frozen, frozen_points)
        VALUES
            (NEW.id, 0, 0.00, false, 0);
    EXCEPTION
        WHEN OTHERS THEN
            RAISE WARNING 'handle_new_user: échec INSERT public.loyalty_points pour % (%) : %',
                NEW.email, NEW.id, SQLERRM;
    END;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 3. RECRÉER LE TRIGGER SUR auth.users
-- =====================================================
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 4. RATTRAPAGE : comptes auth.users sans ligne public.users
--    (rôle repris des métadonnées, normalisé, 'client' par défaut)
-- =====================================================
WITH comptes_manquants AS (
    SELECT
        u.id,
        u.email,
        CASE
            WHEN COALESCE(u.raw_user_meta_data->>'role', 'client') IN (
                'client', 'vendor', 'admin', 'super_admin',
                'driver', 'ops', 'order_manager', 'delivery_supervisor',
                'marketing_manager', 'finance_manager'
            )
            THEN u.raw_user_meta_data->>'role'
            ELSE 'client'
        END AS role
    FROM auth.users u
    LEFT JOIN public.users pu ON pu.id = u.id
    WHERE pu.id IS NULL
)
INSERT INTO public.users (id, email, role, status, account_type)
SELECT
    id,
    email,
    role,
    'pending',
    CASE WHEN role = 'vendor' THEN 'seller' ELSE 'buyer' END
FROM comptes_manquants
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 5. RATTRAPAGE : profils et points manquants
-- =====================================================
INSERT INTO public.user_profiles (user_id, first_name, last_name, country)
SELECT
    u.id,
    COALESCE(NULLIF(u.raw_user_meta_data->>'first_name', ''), 'Prénom'),
    COALESCE(NULLIF(u.raw_user_meta_data->>'last_name', ''), 'Nom'),
    COALESCE(NULLIF(u.raw_user_meta_data->>'country', ''), 'Bénin')
FROM auth.users u
LEFT JOIN public.user_profiles p ON p.user_id = u.id
WHERE p.user_id IS NULL;

INSERT INTO public.loyalty_points (user_id, points_balance, fcfa_value, is_frozen, frozen_points)
SELECT u.id, 0, 0.00, false, 0
FROM auth.users u
LEFT JOIN public.loyalty_points lp ON lp.user_id = u.id
WHERE lp.user_id IS NULL;

-- =====================================================
-- 6. VÉRIFICATION (à exécuter séparément si besoin)
-- =====================================================
-- Comptes auth sans ligne public.users (doit retourner 0 après migration) :
--   SELECT count(*) FROM auth.users u
--   LEFT JOIN public.users pu ON pu.id = u.id WHERE pu.id IS NULL;
