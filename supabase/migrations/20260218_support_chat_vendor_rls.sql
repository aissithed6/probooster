-- Support chat: allow vendors to open a conversation with the Assistance (admin/super_admin)
-- Business rule update:
-- - Client can start a conversation with any vendor OR the assistance (admin/super_admin).
-- - Vendor can start a conversation with the assistance (admin/super_admin) only.
-- - Vendor still cannot start conversations with other vendors/clients.

drop policy if exists "user_chats_insert_client_to_vendor" on public.user_chats;
create policy "user_chats_insert_client_to_vendor"
on public.user_chats
for insert
with check (
  auth.role() = 'service_role'
  or (
    auth.uid() is not null
    and participant1_id = auth.uid()
    and (
      -- Client -> vendor ou assistance
      (public.is_client_uid(auth.uid()) and public.is_vendor_or_super_admin_uid(participant2_id))
      -- Vendor -> assistance uniquement
      or (public.is_vendor_uid(auth.uid()) and public.is_super_admin_uid(participant2_id))
    )
  )
);
