CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 display_name text NOT NULL DEFAULT '',
 school text NOT NULL DEFAULT '',
 avatar_url text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_read_own ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE FUNCTION public.create_study_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 INSERT INTO public.profiles(id, display_name) VALUES (NEW.id, left(coalesce(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'name', ''), 100)) ON CONFLICT (id) DO NOTHING;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.create_study_profile() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER study_profile_on_signup AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_study_profile();
INSERT INTO public.profiles(id, display_name) SELECT id, left(coalesce(raw_user_meta_data->>'display_name', raw_user_meta_data->>'name', ''), 100) FROM auth.users ON CONFLICT (id) DO NOTHING;
CREATE TABLE public.study_workspaces (
 user_id uuid PRIMARY KEY,
 data jsonb NOT NULL DEFAULT '{"decks":[],"history":[]}'::jsonb,
 revision integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.study_workspaces TO authenticated;
GRANT ALL ON public.study_workspaces TO service_role;
ALTER TABLE public.study_workspaces ENABLE ROW LEVEL SECURITY;
CREATE POLICY workspace_read_own ON public.study_workspaces FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY workspace_insert_own ON public.study_workspaces FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY workspace_update_own ON public.study_workspaces FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE FUNCTION public.save_study_workspace(expected_revision integer, workspace_data jsonb) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE saved_revision integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
 INSERT INTO public.study_workspaces(user_id, data, revision) VALUES (auth.uid(), workspace_data, 1)
 ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, revision = study_workspaces.revision + 1, updated_at = now()
 WHERE study_workspaces.revision = expected_revision
 RETURNING revision INTO saved_revision;
 IF saved_revision IS NULL THEN RAISE EXCEPTION 'SYNC_CONFLICT'; END IF;
 RETURN saved_revision;
END;
$$;
REVOKE ALL ON FUNCTION public.save_study_workspace(integer,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_study_workspace(integer,jsonb) TO authenticated, service_role;