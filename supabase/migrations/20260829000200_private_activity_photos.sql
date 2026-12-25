begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('activity-photos', 'activity-photos', false, 10485760, array['image/jpeg']);

create policy "activity photos read by owner"
  on storage.objects for select to authenticated
  using (bucket_id = 'activity-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "activity photos upload by owner"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'activity-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "activity photos remove by owner"
  on storage.objects for delete to authenticated
  using (bucket_id = 'activity-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
