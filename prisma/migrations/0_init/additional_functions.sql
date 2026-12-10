CREATE OR REPLACE FUNCTION public.has_one_active_primary_guardian(p_student_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$    SELECT COUNT(*) = 1    FROM student_guardians sg    JOIN guardians g        ON g.id = sg.guardian_id    WHERE sg.student_id = p_student_id      AND sg.is_primary = TRUE      AND g.is_active = TRUE; $function$


CREATE OR REPLACE FUNCTION public.has_required_student_addresses(p_student_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$    SELECT        COUNT(*) = 2        AND COUNT(*) FILTER (            WHERE address_type = 'Current'        ) = 1        AND COUNT(*) FILTER (            WHERE address_type = 'Permanent'        ) = 1        AND BOOL_AND(            BTRIM(street_locality) <> ''            AND BTRIM(district) <> ''            AND BTRIM(state) <> ''            AND BTRIM(pin_code) <> ''        )    FROM student_addresses    WHERE student_id = p_student_id;$function$


CREATE OR REPLACE FUNCTION public.validate_registered_student_address(p_student_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$ BEGIN    IF EXISTS (        SELECT 1        FROM students        WHERE id = p_student_id          AND registration_status = 'Registered'    )    AND NOT has_required_student_addresses(p_student_id)    THEN        RAISE EXCEPTION            'A registered student must have exactly one valid Current Address and one valid Permanent Address.';    END IF;END;$function$


CREATE OR REPLACE FUNCTION public.validate_registered_student_guardian(p_student_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$ BEGIN    IF EXISTS (        SELECT 1        FROM students        WHERE id = p_student_id          AND registration_status = 'Registered'    )    AND NOT has_one_active_primary_guardian(p_student_id)    THEN        RAISE EXCEPTION            'A registered student must have exactly one active primary guardian.';    END IF; END; $function$


