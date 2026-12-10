CREATE UNIQUE INDEX unique_subject_name_per_setting ON public.admission_subjects USING btree (admission_setting_id, lower(btrim((subject_name)::text)));
