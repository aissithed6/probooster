-- =====================================================
-- MIGRATION : 20261205000000_default_country_benin.sql
--
-- OBJECTIF :
--   Tout nouveau compte créé doit avoir le pays « Bénin » par défaut.
--   L'utilisateur pourra le modifier ensuite depuis son profil.
--
-- CONTEXTE :
--   La fonction public.handle_new_user() renseignait « Côte d'Ivoire »
--   lorsque le pays n'était pas fourni dans les métadonnées (cas des
--   comptes créés par l'admin, invitations, OAuth...).
--
--   On remplace la fonction en conservant la gestion d'exceptions
--   (un échec sur les tables secondaires ne doit pas bloquer la
--   création du compte dans auth.users).
-- =====================================================

-- =====================================================
-- 1. SUPPRIMER L'ANCIEN TRIGGER
-- =====================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- =====================================================
-- 2. RECONSTRUIRE LA FONCTION handle_new_user()
--    (pays par défaut : Bénin)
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
    -- Pays par défaut : Bénin (modifiable ensuite par l'utilisateur)
    country_val    := COALESCE(NULLIF(user_metadata->>'country', ''), 'Bénin');

    -- -------------------------------------------------
    -- INSERT 1 : public.users
    -- -------------------------------------------------
    INSERT INTO public.users (id, email, role, status, account_type)
    VALUES (
        NEW.id,
        NEW.email,
        user_role,
        'pending',
        CASE WHEN user_role = 'vendor' THEN 'seller' ELSE 'buyer' END
    );

    -- -------------------------------------------------
    -- INSERT 2 : public.user_profiles
    -- -------------------------------------------------
    INSERT INTO public.user_profiles
        (user_id, first_name, last_name, phone, country)
    VALUES
        (NEW.id, first_name_val, last_name_val, phone_val, country_val);

    -- -------------------------------------------------
    -- INSERT 3 : public.loyalty_points
    -- -------------------------------------------------
    INSERT INTO public.loyalty_points
        (user_id, points_balance, fcfa_value, is_frozen, frozen_points)
    VALUES
        (NEW.id, 0, 0.00, false, 0);

    RAISE NOTICE 'Nouvel utilisateur créé: ID=%, Email=%, Rôle=%, Pays=%', NEW.id, NEW.email, user_role, country_val;

    RETURN NEW;

EXCEPTION
    -- En cas d'erreur sur l'une des INSERT secondaires, on ne bloque
    -- PAS la création du compte dans auth.users.
    WHEN OTHERS THEN
        RAISE WARNING 'handle_new_user: échec pour % (%) — le compte auth.users est conservé. Détail: %',
            NEW.email, NEW.id, SQLERRM;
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
-- 4. (OPTIONNEL) PAYS PAR DÉFAUT DE LA COLONNE
--    Aligne le DEFAULT de la table pour les insertions directes.
-- =====================================================
ALTER TABLE public.user_profiles
    ALTER COLUMN country SET DEFAULT 'Bénin';
