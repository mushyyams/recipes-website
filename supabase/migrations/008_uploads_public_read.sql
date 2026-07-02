-- Allow public read for uploaded cover images awaiting review.
-- Run after 007_recipe_image_storage.sql.

create policy "Public read uploaded cover images"
  on storage.objects
  for select
  to public
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = 'uploads'
  );
