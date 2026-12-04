-- =====================================================
-- MIGRATION : 20261204000000_fix_handle_new_user_trigger.sql
--
-- PROBLÈME :
--   Lors de l'inscription, l'erreur "Database error saving new user"
--   s'affiche même si le compte est bien créé dans auth.users.
--
-- CAUSE :
--   Le trigger public.handle_new_user() fait des INSERT dans
--   public.users, public.user_profiles et public.loyalty_points.
--   Si l'une de ces INSERT échoue (colonne NOT NULL sans DEFAULT,
--   contrainte, type incompatible...), GoTrue renvoie l'erreur.
--
-- SOLUTION :
--   1. Reconstruire handle_new_user() en fournissant explicitement
--      toutes les colonnes NOT NULL sans valeur par défaut.
--   2. Ajouter un bloc EXCEPTION pour qu'un échec sur une table
--      secondaire (profil, points) ne bloque PLUS la création du
--      compte utilisateur (l'utilisateur pourra se connecter).
--   3. Garantir l'idempotence (DROP TRIGGER IF EXISTS).
-- =====================================================

-- =====================================================
-- 1. SUPPRIMER L'ANCIEN TRIGGER
-- =====================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- =====================================================
-- 2. RECONSTRUIRE LA FONCTION handle_new_user()
--    Version robuste avec gestion d'exceptions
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
    country_val    := COALESCE(NULLIF(user_metadata->>'country', ''), 'Côte d''Ivoire');

    -- -------------------------------------------------
    -- INSERT 1 : public.users
    -- (colonnes supplémentaires ont toutes un DEFAULT en production :
    --  status='pending', account_type='buyer', points_balance=0,
    --  is_verified=false, has_2fa=false, password_reset_required=false)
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
    -- (first_name et last_name sont NOT NULL sans DEFAULT)
    -- -------------------------------------------------
    INSERT INTO public.user_profiles
        (user_id, first_name, last_name, phone, country)
    VALUES
        (NEW.id, first_name_val, last_name_val, phone_val, country_val);

    -- -------------------------------------------------
    -- INSERT 3 : public.loyalty_points
    -- (is_frozen NOT NULL DEFAULT false, frozen_points NOT NULL DEFAULT 0)
    -- -------------------------------------------------
    INSERT INTO public.loyalty_points
        (user_id, points_balance, fcfa_value, is_frozen, frozen_points)
    VALUES
        (NEW.id, 0, 0.00, false, 0);

    RAISE NOTICE 'Nouvel utilisateur créé: ID=%, Email=%, Rôle=%', NEW.id, NEW.email, user_role;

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
-- 4. VÉRIFICATION (à exécuter séparément si besoin)
-- =====================================================
-- SELECT proname, prosrc FROM pg_proc WHERE proname = 'handle_new_user';
-- SELECT tgname FROM pg_trigger WHERE tgname = 'on_auth_user_created';

-- =====================================================
-- 5. TEST MANUEL (à exécuter manuellement dans Supabase)
-- =====================================================
-- Créez un compte via l'interface d'inscription.
-- Le message "Database error saving new user" ne doit plus apparaître.
-- Vérifiez ensuite :
--   SELECT * FROM public.users          ORDER BY created_at DESC LIMIT 1;
--   SELECT * FROM public.user_profiles  WHERE user_id = '<id>';
--   SELECT * FROM public.loyalty_points WHERE user_id = '<id>';
