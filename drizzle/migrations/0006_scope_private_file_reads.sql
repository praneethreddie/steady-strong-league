ALTER POLICY private_read ON storage.objects
  USING (
    bucket_id IN ('attendance-evidence', 'avatars')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY evidence_reviewer_read ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'attendance-evidence'
    AND EXISTS (
      SELECT 1
      FROM public.attendance_evidence e
      JOIN public.attendance_sessions s ON s.id = e.session_id
      JOIN public.gyms g ON g.id = s.gym_id
      WHERE e.photo_path = objects.name
        AND e.user_id::text = (storage.foldername(objects.name))[1]
        AND (
          public.has_role((SELECT auth.uid()), 'admin')
          OR (
            g.owner_id = (SELECT auth.uid())
            AND public.has_role((SELECT auth.uid()), 'gym_owner')
          )
        )
    )
  );