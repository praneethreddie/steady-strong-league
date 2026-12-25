CREATE FUNCTION public.add_trial_credits(amount integer, request_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF amount IS NULL OR amount NOT IN (50000,100000,250000) OR request_id IS NULL THEN RAISE EXCEPTION 'Choose a valid simulated credit amount'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profile required'; END IF;
 INSERT INTO public.wallet_transactions(user_id,amount_paise,kind,description,reference)
 VALUES(uid,amount,'demo_credit','Simulated trial credits · no real payment',uid::text||':trial:'||request_id::text)
 ON CONFLICT (reference) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.add_trial_credits(integer,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.add_trial_credits(integer,uuid) TO authenticated;