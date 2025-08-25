-- Clean old stock triggers/functions (safe no-ops if absent)
DROP TRIGGER IF EXISTS update_product_stock_after_insert ON public.order_items;
DROP TRIGGER IF EXISTS update_product_stock_after_update  ON public.order_items;
DROP TRIGGER IF EXISTS update_product_stock_after_delete  ON public.order_items;
DROP TRIGGER IF EXISTS trg_manage_stock_on_order_status   ON public.orders;

DROP FUNCTION IF EXISTS public.manage_product_stock();
DROP FUNCTION IF EXISTS public.manage_stock_on_order_status_change();

DROP TRIGGER  IF EXISTS update_product_stock_after_order            ON public.order_items;
DROP TRIGGER  IF EXISTS trg_decrease_stock_on_order_item            ON public.order_items;
DROP TRIGGER  IF EXISTS trg_increase_stock_on_order_item_delete     ON public.order_items;
DROP TRIGGER  IF EXISTS trg_update_stock_on_order_item_change       ON public.order_items;

DROP FUNCTION IF EXISTS public.update_product_stock_after_order();
DROP FUNCTION IF EXISTS public.decrease_stock_on_order_item();
DROP FUNCTION IF EXISTS public.increase_stock_on_order_item_delete();
DROP FUNCTION IF EXISTS public.update_stock_on_order_item_change();

-- Helpful index
CREATE INDEX IF NOT EXISTS idx_order_items_product_id
  ON public.order_items(product_id);

-- Which statuses are "committed" (affect stock)?
CREATE OR REPLACE FUNCTION public._is_committed_status(_status text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT $1 IN ('PROCESSING','DELIVERED')
$$;

-- Adjust stock for one line (+/- quantity).
--  - No variants -> products.in_stock
--  - With variants -> product_variants.in_stock for each option_value in jsonb[]
CREATE OR REPLACE FUNCTION public._adjust_stock(_product_id uuid, _variants jsonb[], _qty_delta numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v    jsonb;
  v_id uuid;
BEGIN
  IF _variants IS NULL OR cardinality(_variants) = 0 THEN
    UPDATE public.products
       SET in_stock = COALESCE(in_stock,0) + COALESCE(_qty_delta,0)
     WHERE id = _product_id;
  ELSE
    FOREACH v IN ARRAY _variants LOOP
      v_id := NULL;
      IF v ? 'option_value' THEN
        v_id := NULLIF(v->>'option_value','')::uuid;
      END IF;

      IF v_id IS NOT NULL THEN
        UPDATE public.product_variants
           SET in_stock = COALESCE(in_stock,0) + COALESCE(_qty_delta,0)
         WHERE id = v_id;
      END IF;
    END LOOP;
  END IF;
END;
$$;

-- order_items trigger: apply stock only if parent order is "committed"
CREATE OR REPLACE FUNCTION public.tg_order_items_apply_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  old_committed boolean := false;
  new_committed boolean := false;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT public._is_committed_status(o.status::text) INTO new_committed
    FROM public.orders o WHERE o.id = NEW.order_id;

    IF new_committed THEN
      PERFORM public._adjust_stock(NEW.product_id, NEW.variants, -NEW.quantity);
    END IF;
    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    SELECT public._is_committed_status(o.status::text) INTO old_committed
    FROM public.orders o WHERE o.id = OLD.order_id;

    IF old_committed THEN
      PERFORM public._adjust_stock(OLD.product_id, OLD.variants, +OLD.quantity);
    END IF;
    RETURN OLD;

  ELSE  -- UPDATE
    SELECT public._is_committed_status(o.status::text) INTO old_committed
    FROM public.orders o WHERE o.id = OLD.order_id;

    SELECT public._is_committed_status(o.status::text) INTO new_committed
    FROM public.orders o WHERE o.id = NEW.order_id;

    IF old_committed AND new_committed THEN
      PERFORM public._adjust_stock(OLD.product_id, OLD.variants, +OLD.quantity);
      PERFORM public._adjust_stock(NEW.product_id, NEW.variants, -NEW.quantity);
    ELSIF old_committed AND NOT new_committed THEN
      PERFORM public._adjust_stock(OLD.product_id, OLD.variants, +OLD.quantity);
    ELSIF NOT old_committed AND new_committed THEN
      PERFORM public._adjust_stock(NEW.product_id, NEW.variants, -NEW.quantity);
    END IF;

    RETURN NEW;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_apply_stock ON public.order_items;
CREATE TRIGGER trg_order_items_apply_stock
AFTER INSERT OR UPDATE OR DELETE ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.tg_order_items_apply_stock();

-- orders trigger: adjust whole order when status crosses committed boundary
CREATE OR REPLACE FUNCTION public.tg_orders_status_apply_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  became_committed boolean := public._is_committed_status(NEW.status::text)
                           AND NOT public._is_committed_status(OLD.status::text);
  left_committed   boolean := NOT public._is_committed_status(NEW.status::text)
                           AND public._is_committed_status(OLD.status::text);
  r RECORD;
BEGIN
  IF became_committed THEN
    FOR r IN SELECT product_id, variants, quantity FROM public.order_items WHERE order_id = NEW.id
    LOOP
      PERFORM public._adjust_stock(r.product_id, r.variants, -r.quantity);
    END LOOP;

  ELSIF left_committed THEN
    FOR r IN SELECT product_id, variants, quantity FROM public.order_items WHERE order_id = NEW.id
    LOOP
      PERFORM public._adjust_stock(r.product_id, r.variants, +r.quantity);
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_status_apply_stock ON public.orders;
CREATE TRIGGER trg_orders_status_apply_stock
AFTER UPDATE OF status ON public.orders
FOR EACH ROW
WHEN (NEW.status IS DISTINCT FROM OLD.status)
EXECUTE FUNCTION public.tg_orders_status_apply_stock();

