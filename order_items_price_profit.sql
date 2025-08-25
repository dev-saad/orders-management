-- Helpful index
CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON public.order_items(order_id);

-- ===== Columns (once) =====
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS selling_price numeric NOT NULL DEFAULT 0;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS total numeric NOT NULL DEFAULT 0;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS profit numeric NOT NULL DEFAULT 0;

-- ===== BEFORE: set unit selling_price and total from product + variant deltas =====
CREATE OR REPLACE FUNCTION public.tg_oi_set_selling_and_total_jsonb_array()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  base_sell  numeric := 0;
  sum_delta  numeric := 0;
  unit_sell  numeric := 0;
BEGIN
  SELECT COALESCE(p.selling_price,0) INTO base_sell
  FROM public.products p WHERE p.id = NEW.product_id;

  IF NEW.variants IS NOT NULL AND cardinality(NEW.variants) > 0 THEN
    SELECT COALESCE(SUM(pv.selling_price_delta),0) INTO sum_delta
    FROM unnest(NEW.variants) AS e(item)
    JOIN public.product_variants pv
      ON pv.id = NULLIF(e.item->>'option_value','')::uuid;
  END IF;

  unit_sell := base_sell + sum_delta;

  NEW.selling_price := unit_sell;                                        -- per unit
  NEW.total         := COALESCE(unit_sell,0) * COALESCE(NEW.quantity,0); -- line total
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_oi_set_selling_and_total ON public.order_items;
CREATE TRIGGER trg_oi_set_selling_and_total
BEFORE INSERT OR UPDATE OF product_id, quantity, variants
ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.tg_oi_set_selling_and_total_jsonb_array();

-- ===== BEFORE: compute total (duplicates the total calc; kept for compatibility) =====
CREATE OR REPLACE FUNCTION public.compute_order_item_total()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  base_price  numeric := 0;
  delta_sum   numeric := 0;
BEGIN
  SELECT p.selling_price INTO base_price
  FROM public.products p
  WHERE p.id = NEW.product_id;

  IF NEW.variants IS NULL OR cardinality(NEW.variants) = 0 THEN
    NEW.total := COALESCE(base_price, 0) * COALESCE(NEW.quantity, 0);
    RETURN NEW;
  END IF;

  SELECT COALESCE(SUM(pv.selling_price_delta), 0)
    INTO delta_sum
  FROM unnest(NEW.variants) AS elt(item)
  JOIN public.product_variants pv
    ON pv.id = (elt.item->>'option_value')::uuid;

  NEW.total := (COALESCE(base_price, 0) + COALESCE(delta_sum, 0))
               * COALESCE(NEW.quantity, 0);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_compute_total ON public.order_items;
CREATE TRIGGER trg_order_items_compute_total
BEFORE INSERT OR UPDATE OF product_id, quantity, variants
ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.compute_order_item_total();

-- ===== BEFORE: compute profit per order_item =====
CREATE OR REPLACE FUNCTION public.tg_oi_compute_profit_jsonb_array()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  unit_profit         numeric := 0;
  sum_variant_profit  numeric := 0;
BEGIN
  IF NEW.variants IS NULL OR cardinality(NEW.variants) = 0 THEN
    SELECT COALESCE(p.profit, 0)
      INTO unit_profit
      FROM public.products p
     WHERE p.id = NEW.product_id;
  ELSE
    SELECT COALESCE(SUM(pv.profit), 0)
      INTO sum_variant_profit
      FROM unnest(NEW.variants) AS e(item)
      JOIN public.product_variants pv
        ON pv.id = NULLIF(e.item->>'option_value','')::uuid;

    unit_profit := sum_variant_profit;
  END IF;

  NEW.profit := COALESCE(unit_profit, 0) * COALESCE(NEW.quantity, 0);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_oi_compute_profit ON public.order_items;
CREATE TRIGGER trg_oi_compute_profit
BEFORE INSERT OR UPDATE OF product_id, quantity, variants
ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.tg_oi_compute_profit_jsonb_array();

-- ===== Orders: totals =====
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS total numeric NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.recompute_order_total(p_order_id uuid)
RETURNS void
LANGUAGE sql
AS $$
  UPDATE public.orders o
     SET total = COALESCE((
       SELECT SUM(oi.total)::numeric
       FROM public.order_items oi
       WHERE oi.order_id = p_order_id
     ), 0)
   WHERE o.id = p_order_id;
$$;

CREATE OR REPLACE FUNCTION public.tg_order_items_bump_parent_total()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.recompute_order_total(NEW.order_id);
    RETURN NEW;

  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.order_id IS DISTINCT FROM OLD.order_id THEN
      IF EXISTS (SELECT 1 FROM public.orders WHERE id = OLD.order_id) THEN
        PERFORM public.recompute_order_total(OLD.order_id);
      END IF;
      IF EXISTS (SELECT 1 FROM public.orders WHERE id = NEW.order_id) THEN
        PERFORM public.recompute_order_total(NEW.order_id);
      END IF;
    ELSE
      PERFORM public.recompute_order_total(NEW.order_id);
    END IF;
    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    IF EXISTS (SELECT 1 FROM public.orders WHERE id = OLD.order_id) THEN
      PERFORM public.recompute_order_total(OLD.order_id);
    END IF;
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_bump_parent_total ON public.order_items;
CREATE TRIGGER trg_order_items_bump_parent_total
AFTER INSERT OR UPDATE OF order_id, quantity, variants, total OR DELETE
ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.tg_order_items_bump_parent_total();

-- ===== Orders: profit =====
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS profit numeric NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.recompute_order_profit(p_order_id uuid)
RETURNS void
LANGUAGE sql
AS $$
  UPDATE public.orders o
     SET profit = COALESCE((
       SELECT SUM(oi.profit)::numeric
       FROM public.order_items oi
       WHERE oi.order_id = p_order_id
     ), 0)
   WHERE o.id = p_order_id;
$$;

CREATE OR REPLACE FUNCTION public.tg_order_items_bump_parent_profit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.recompute_order_profit(NEW.order_id);
    RETURN NEW;

  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.order_id IS DISTINCT FROM OLD.order_id THEN
      IF EXISTS (SELECT 1 FROM public.orders WHERE id = OLD.order_id) THEN
        PERFORM public.recompute_order_profit(OLD.order_id);
      END IF;
      IF EXISTS (SELECT 1 FROM public.orders WHERE id = NEW.order_id) THEN
        PERFORM public.recompute_order_profit(NEW.order_id);
      END IF;
    ELSE
      PERFORM public.recompute_order_profit(NEW.order_id);
    END IF;
    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    IF EXISTS (SELECT 1 FROM public.orders WHERE id = OLD.order_id) THEN
      PERFORM public.recompute_order_profit(OLD.order_id);
    END IF;
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_bump_parent_profit ON public.order_items;
CREATE TRIGGER trg_order_items_bump_parent_profit
AFTER INSERT OR UPDATE OR DELETE ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.tg_order_items_bump_parent_profit();

-- ===== Backfill (fires BEFORE triggers to populate item totals/profit) =====
UPDATE public.order_items SET product_id = product_id;

-- Recompute existing orders once
UPDATE public.orders o
SET total = COALESCE((SELECT SUM(oi.total)::numeric FROM public.order_items oi WHERE oi.order_id = o.id), 0),
    profit = COALESCE((SELECT SUM(oi.profit)::numeric FROM public.order_items oi WHERE oi.order_id = o.id), 0);

