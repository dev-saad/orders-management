-- Helpful index
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id
  ON public.product_variants(product_id);

-- ========= Variant Profit =========

-- Column (once)
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS profit numeric NOT NULL DEFAULT 0;

-- Profit = (base sell + delta) - (base buy + delta) - packaging - extra
CREATE OR REPLACE FUNCTION public._pv_profit (
  _product_id uuid,
  _buy_delta numeric,
  _sell_delta numeric
) RETURNS numeric LANGUAGE sql STABLE AS $$
  SELECT
    (COALESCE(p.selling_price,0) + COALESCE(_sell_delta,0))
  - (COALESCE(p.buying_price,0)  + COALESCE(_buy_delta,0))
  -  COALESCE(p.packaging_cost,0)
  -  COALESCE(p.extra_cost,0)
  FROM public.products p
  WHERE p.id = _product_id
$$;

-- BEFORE: compute variant profit
CREATE OR REPLACE FUNCTION public.tg_pv_compute_profit() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.profit := public._pv_profit(NEW.product_id,
                                  NEW.buying_price_delta,
                                  NEW.selling_price_delta);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pv_compute_profit ON public.product_variants;
CREATE TRIGGER trg_pv_compute_profit
BEFORE INSERT OR UPDATE OF product_id, buying_price_delta, selling_price_delta
ON public.product_variants
FOR EACH ROW
EXECUTE FUNCTION public.tg_pv_compute_profit();

-- AFTER: when product base prices/costs change, refresh all variant profit
CREATE OR REPLACE FUNCTION public.tg_products_update_variant_profit() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.product_variants pv
     SET profit = public._pv_profit(NEW.id,
                                    pv.buying_price_delta,
                                    pv.selling_price_delta)
   WHERE pv.product_id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_update_variant_profit ON public.products;
CREATE TRIGGER trg_products_update_variant_profit
AFTER UPDATE OF selling_price, buying_price, packaging_cost, extra_cost
ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.tg_products_update_variant_profit();

-- Backfill variant profit once
UPDATE public.product_variants pv
SET profit = public._pv_profit(pv.product_id,
                               pv.buying_price_delta,
                               pv.selling_price_delta);

-- ========= Variant Price Deltas (absolute -> deltas) =========

-- One-time sync absolute prices to deltas for current rows
UPDATE public.product_variants pv
SET
  buying_price_delta  = COALESCE(pv.buying_price, 0)  - COALESCE(p.buying_price, 0),
  selling_price_delta = COALESCE(pv.selling_price, 0) - COALESCE(p.selling_price, 0)
FROM public.products p
WHERE p.id = pv.product_id;

-- BEFORE: always keep deltas in sync with absolute + base
CREATE OR REPLACE FUNCTION public.tg_pv_sync_deltas()
RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  base_buy  numeric := 0;
  base_sell numeric := 0;
BEGIN
  SELECT COALESCE(buying_price,0), COALESCE(selling_price,0)
    INTO base_buy, base_sell
  FROM public.products
  WHERE id = NEW.product_id;

  NEW.buying_price_delta  := COALESCE(NEW.buying_price, 0)  - base_buy;
  NEW.selling_price_delta := COALESCE(NEW.selling_price, 0) - base_sell;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pv_sync_deltas ON public.product_variants;
CREATE TRIGGER trg_pv_sync_deltas
BEFORE INSERT OR UPDATE OF product_id, buying_price, selling_price
ON public.product_variants
FOR EACH ROW
EXECUTE FUNCTION public.tg_pv_sync_deltas();

-- AFTER Product base price change: push re-calc to variants
CREATE OR REPLACE FUNCTION public.tg_products_push_delta_recalc()
RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.product_variants pv
  SET
    buying_price_delta  = COALESCE(pv.buying_price, 0)  - COALESCE(NEW.buying_price, 0),
    selling_price_delta = COALESCE(pv.selling_price, 0) - COALESCE(NEW.selling_price, 0)
  WHERE pv.product_id = NEW.id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_push_delta_recalc ON public.products;
CREATE TRIGGER trg_products_push_delta_recalc
AFTER UPDATE OF buying_price, selling_price
ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.tg_products_push_delta_recalc();

-- ========= Variant Total Cost =========

-- Column (once)
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS total_cost numeric NOT NULL DEFAULT 0;

-- total_cost = variant.buying_price + product.packaging_cost + product.extra_cost
CREATE OR REPLACE FUNCTION public._pv_total_cost(_product_id uuid, _buy numeric)
RETURNS numeric
LANGUAGE sql STABLE
AS $$
  SELECT COALESCE(_buy,0)
       + COALESCE(p.packaging_cost,0)
       + COALESCE(p.extra_cost,0)
  FROM public.products p
  WHERE p.id = _product_id
$$;

-- BEFORE: set NEW.total_cost when product_id or buying_price changes
CREATE OR REPLACE FUNCTION public.tg_pv_compute_total_cost()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.total_cost := public._pv_total_cost(NEW.product_id, NEW.buying_price);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pv_compute_total_cost ON public.product_variants;
CREATE TRIGGER trg_pv_compute_total_cost
BEFORE INSERT OR UPDATE OF product_id, buying_price
ON public.product_variants
FOR EACH ROW
EXECUTE FUNCTION public.tg_pv_compute_total_cost();

-- AFTER: when packaging/extra change on product, refresh all its variants
CREATE OR REPLACE FUNCTION public.tg_products_push_total_cost()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.product_variants pv
     SET total_cost = public._pv_total_cost(NEW.id, pv.buying_price)
   WHERE pv.product_id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_push_total_cost ON public.products;
CREATE TRIGGER trg_products_push_total_cost
AFTER UPDATE OF packaging_cost, extra_cost
ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.tg_products_push_total_cost();

-- Backfill variant total_cost once
UPDATE public.product_variants pv
SET total_cost = public._pv_total_cost(pv.product_id, pv.buying_price);


-- Fast ilike index
create extension if not exists pg_trgm;
create index if not exists products_name_trgm on public.products using gin (name gin_trgm_ops);

