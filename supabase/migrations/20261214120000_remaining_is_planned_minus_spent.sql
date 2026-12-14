-- Category remaining is planned minus spent, and can go below zero.
--
-- The previous formula was "unpaid fixed items + max(0, non-fixed planned - non-fixed
-- and unplanned spend)". Unplanned spend past the non-fixed budget, and any difference
-- on paid fixed items, did not reduce it, so categories and plans could not show overspend.
-- CREATE OR REPLACE keeps the existing grants and the get_plan_expense_summary wrapper.
create or replace function public.get_plan_overview_snapshots(p_plan_ids uuid[])
returns table (
  plan_id uuid,
  category_id uuid,
  category_name text,
  category_color text,
  category_icon text,
  planned_amount numeric,
  actual_amount numeric,
  remaining_amount numeric,
  expense_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with requested_plans as (
    select p.id
    from public.plans p
    where p.id = any(coalesce(p_plan_ids, array[]::uuid[]))
  ),
  item_totals as (
    select
      pi.plan_id,
      pi.category_id,
      sum(pi.amount)::numeric as planned_amount
    from public.plan_items pi
    join requested_plans rp on rp.id = pi.plan_id
    group by pi.plan_id, pi.category_id
  ),
  expense_totals as (
    select
      e.plan_id,
      e.category_id,
      sum(e.amount)::numeric as actual_amount,
      count(*)::bigint as expense_count
    from public.expenses e
    join requested_plans rp on rp.id = e.plan_id
    group by e.plan_id, e.category_id
  ),
  plan_categories as (
    select it.plan_id, it.category_id from item_totals it
    union
    select et.plan_id, et.category_id from expense_totals et
  )
  select
    pc.plan_id,
    pc.category_id,
    c.name as category_name,
    c.color as category_color,
    c.icon as category_icon,
    coalesce(it.planned_amount, 0)::numeric as planned_amount,
    coalesce(et.actual_amount, 0)::numeric as actual_amount,
    (coalesce(it.planned_amount, 0) - coalesce(et.actual_amount, 0))::numeric as remaining_amount,
    coalesce(et.expense_count, 0)::bigint as expense_count
  from plan_categories pc
  join public.categories c on c.id = pc.category_id
  left join item_totals it
    on it.plan_id = pc.plan_id
    and it.category_id = pc.category_id
  left join expense_totals et
    on et.plan_id = pc.plan_id
    and et.category_id = pc.category_id
  order by pc.plan_id, pc.category_id;
$$;
