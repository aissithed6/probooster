-- Reserve role, permission, and account privilege changes for super administrators.

CREATE OR REPLACE FUNCTION public.caller_is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    WHERE u.id = auth.uid()
      AND u.role = 'super_admin'
  );
$$;

REVOKE ALL ON FUNCTION public.caller_is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.caller_is_super_admin() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.enforce_super_admin_user_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  IF COALESCE(auth.role(), '') = 'service_role' OR public.caller_is_super_admin() THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role NOT IN ('client', 'vendor') THEN
      RAISE EXCEPTION 'Seul un super administrateur peut créer un compte avec ce rôle.';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD.role = 'super_admin' OR NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Seul un super administrateur peut modifier le rôle de ce compte.';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' AND OLD.role = 'super_admin' THEN
    RAISE EXCEPTION 'Seul un super administrateur peut supprimer un compte super administrateur.';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS protect_super_admin_user_trigger ON public.users;
CREATE TRIGGER protect_super_admin_user_trigger
  BEFORE INSERT OR UPDATE OR DELETE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.enforce_super_admin_user_changes();

CREATE OR REPLACE FUNCTION public.enforce_super_admin_role_writes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' AND NOT public.caller_is_super_admin() THEN
    RAISE EXCEPTION 'Seul un super administrateur peut modifier les rôles et permissions.';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_super_admin_role_trigger ON public.role_definitions;
CREATE TRIGGER protect_super_admin_role_trigger
  BEFORE INSERT OR UPDATE OR DELETE ON public.role_definitions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_super_admin_role_writes();

DROP TRIGGER IF EXISTS protect_super_admin_assignments_trigger ON public.user_role_code_assignments;
CREATE TRIGGER protect_super_admin_assignments_trigger
  BEFORE INSERT OR UPDATE OR DELETE ON public.user_role_code_assignments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_super_admin_role_writes();

-- Remove older permissive policies before reinstalling a minimal RBAC policy set.
DO $$
DECLARE
  policy_row RECORD;
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'role_definitions',
    'user_role_code_assignments',
    'user_features',
    'user_custom_permissions'
  ] LOOP
    IF to_regclass(format('public.%I', table_name)) IS NULL THEN
      CONTINUE;
    END IF;

    FOR policy_row IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = table_name
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', policy_row.policyname, table_name);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
  END LOOP;
END;
$$;

CREATE POLICY role_definitions_read_authenticated
  ON public.role_definitions FOR SELECT TO authenticated
  USING (true);
CREATE POLICY role_definitions_manage_super_admin
  ON public.role_definitions FOR ALL TO authenticated
  USING (public.caller_is_super_admin())
  WITH CHECK (public.caller_is_super_admin());

CREATE POLICY user_role_assignments_read_own
  ON public.user_role_code_assignments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.caller_is_super_admin());
CREATE POLICY user_role_assignments_manage_super_admin
  ON public.user_role_code_assignments FOR ALL TO authenticated
  USING (public.caller_is_super_admin())
  WITH CHECK (public.caller_is_super_admin());

CREATE POLICY user_features_read_own
  ON public.user_features FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.caller_is_super_admin());
CREATE POLICY user_features_manage_super_admin
  ON public.user_features FOR ALL TO authenticated
  USING (public.caller_is_super_admin())
  WITH CHECK (public.caller_is_super_admin());

CREATE POLICY user_custom_permissions_read_own
  ON public.user_custom_permissions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.caller_is_super_admin());
CREATE POLICY user_custom_permissions_manage_super_admin
  ON public.user_custom_permissions FOR ALL TO authenticated
  USING (public.caller_is_super_admin())
  WITH CHECK (public.caller_is_super_admin());

-- Legacy role tables are also used by older screens; keep reads available while
-- preventing direct client writes outside the API's super-admin checks.
DO $$
DECLARE
  policy_row RECORD;
  v_table_name TEXT;
  has_user_id BOOLEAN;
BEGIN
  FOREACH v_table_name IN ARRAY ARRAY[
    'roles', 'permissions', 'role_permissions', 'user_roles', 'user_role_assignments'
  ] LOOP
    IF to_regclass(format('public.%I', v_table_name)) IS NULL THEN
      CONTINUE;
    END IF;

    FOR policy_row IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = v_table_name
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', policy_row.policyname, v_table_name);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_table_name);

    IF v_table_name IN ('roles', 'permissions', 'role_permissions') THEN
      EXECUTE format(
        'CREATE POLICY rbac_read_authenticated ON public.%I FOR SELECT TO authenticated USING (true)',
        v_table_name
      );
    ELSE
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND information_schema.columns.table_name = v_table_name
          AND column_name = 'user_id'
      ) INTO has_user_id;

      IF has_user_id THEN
        EXECUTE format(
          'CREATE POLICY rbac_read_own ON public.%I FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.caller_is_super_admin())',
          v_table_name
        );
      END IF;
    END IF;

    EXECUTE format(
      'CREATE POLICY rbac_manage_super_admin ON public.%I FOR ALL TO authenticated USING (public.caller_is_super_admin()) WITH CHECK (public.caller_is_super_admin())',
      v_table_name
    );
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  user_role TEXT;
  user_metadata JSONB;
  first_name_val TEXT;
  last_name_val TEXT;
  phone_val TEXT;
  country_val TEXT;
BEGIN
  user_metadata := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);

  -- Public sign-up metadata may select only non-privileged account types.
  user_role := COALESCE(user_metadata->>'role', 'client');
  IF user_role NOT IN ('client', 'vendor') THEN
    user_role := 'client';
  END IF;

  first_name_val := COALESCE(NULLIF(user_metadata->>'first_name', ''), 'Prénom');
  last_name_val := COALESCE(NULLIF(user_metadata->>'last_name', ''), 'Nom');
  phone_val := NULLIF(user_metadata->>'phone', '');
  country_val := COALESCE(NULLIF(user_metadata->>'country', ''), 'Bénin');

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
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user: échec INSERT public.users pour % (%) : %',
      NEW.email, NEW.id, SQLERRM;
  END;

  BEGIN
    INSERT INTO public.user_profiles
      (user_id, first_name, last_name, phone, country)
    VALUES
      (NEW.id, first_name_val, last_name_val, phone_val, country_val);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user: échec INSERT public.user_profiles pour % (%) : %',
      NEW.email, NEW.id, SQLERRM;
  END;

  BEGIN
    INSERT INTO public.loyalty_points
      (user_id, points_balance, fcfa_value, is_frozen, frozen_points)
    VALUES
      (NEW.id, 0, 0.00, false, 0);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user: échec INSERT public.loyalty_points pour % (%) : %',
      NEW.email, NEW.id, SQLERRM;
  END;

  RETURN NEW;
END;
$$;

WITH missing_accounts AS (
  SELECT
    auth_user.id,
    auth_user.email,
    CASE
      WHEN auth_user.raw_user_meta_data->>'role' IN ('client', 'vendor')
        THEN auth_user.raw_user_meta_data->>'role'
      ELSE 'client'
    END AS role
  FROM auth.users auth_user
  LEFT JOIN public.users app_user ON app_user.id = auth_user.id
  WHERE app_user.id IS NULL
)
INSERT INTO public.users (id, email, role, status, account_type)
SELECT
  id,
  email,
  role,
  'pending',
  CASE WHEN role = 'vendor' THEN 'seller' ELSE 'buyer' END
FROM missing_accounts
ON CONFLICT (id) DO NOTHING;

-- Audit existing privileged accounts before making any manual remediation:
-- SELECT u.id, u.email, u.role, a.raw_user_meta_data->>'role' AS signup_role
-- FROM public.users u JOIN auth.users a ON a.id = u.id
-- WHERE u.role IN ('admin', 'super_admin', 'ops', 'finance_manager')
--   AND a.raw_user_meta_data->>'role' = u.role;
