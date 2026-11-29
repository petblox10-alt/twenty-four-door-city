CREATE TABLE public.villa_journeys (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), secret_hash text UNIQUE NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.villa_journeys TO service_role;
ALTER TABLE public.villa_journeys ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.villa_discoveries (journey_id uuid NOT NULL REFERENCES public.villa_journeys(id) ON DELETE CASCADE, day integer NOT NULL CHECK (day BETWEEN 1 AND 24), discovered_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(journey_id, day));
GRANT ALL ON public.villa_discoveries TO service_role;
ALTER TABLE public.villa_discoveries ENABLE ROW LEVEL SECURITY;