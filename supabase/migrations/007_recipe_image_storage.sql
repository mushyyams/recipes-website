-- Storage bucket for recipe images (drafts, published, TikTok cache).
-- Run after 006_profiles_and_user_links.sql.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recipe-images',
  'recipe-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public read published and TikTok images"
  on storage.objects
  for select
  to public
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] in ('recipes', 'tiktok')
  );

create policy "Users read own draft images"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = 'drafts'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "Users upload own draft images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = 'drafts'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "Users update own draft images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = 'drafts'
    and (storage.foldername(name))[2] = auth.uid()::text
  )
  with check (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = 'drafts'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "Users delete own draft images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = 'drafts'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
