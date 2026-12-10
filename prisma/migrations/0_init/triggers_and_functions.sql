CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    NEW.updated_at = NOW();    RETURN NEW; END; $function$


CREATE OR REPLACE FUNCTION public.prevent_inactive_primary_guardian()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF NEW.is_primary = TRUE       AND NOT EXISTS (           SELECT 1           FROM guardians g           WHERE g.id = NEW.guardian_id             AND g.is_active = TRUE       )    THEN        RAISE EXCEPTION            'An inactive guardian cannot be assigned as primary guardian.';    END IF;    RETURN NEW; END; $function$


CREATE OR REPLACE FUNCTION public.prevent_primary_guardian_deactivation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF OLD.is_active = TRUE       AND NEW.is_active = FALSE       AND EXISTS (           SELECT 1           FROM student_guardians sg           WHERE sg.guardian_id = OLD.id             AND sg.is_primary = TRUE       )    THEN        RAISE EXCEPTION            'A primary guardian cannot be deactivated. Assign another active primary guardian first.';    END IF;    RETURN NEW;END;$function$


CREATE OR REPLACE FUNCTION public.check_registered_student_guardian()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    affected_student_id UUID; BEGIN    IF TG_TABLE_NAME = 'students' THEN        IF TG_OP <> 'DELETE' THEN            PERFORM validate_registered_student_guardian(NEW.id);        END IF;    ELSIF TG_TABLE_NAME = 'student_guardians' THEN        IF TG_OP = 'DELETE' THEN            PERFORM validate_registered_student_guardian(OLD.student_id);        ELSIF TG_OP = 'INSERT' THEN            PERFORM validate_registered_student_guardian(NEW.student_id);        ELSE            PERFORM validate_registered_student_guardian(OLD.student_id);            IF NEW.student_id <> OLD.student_id THEN                PERFORM validate_registered_student_guardian(NEW.student_id);            END IF;        END IF;    ELSIF TG_TABLE_NAME = 'guardians' THEN        FOR affected_student_id IN            SELECT DISTINCT student_id            FROM student_guardians            WHERE guardian_id = NEW.id        LOOP            PERFORM validate_registered_student_guardian(                affected_student_id            );        END LOOP;    END IF;    RETURN NULL; END; $function$


CREATE OR REPLACE FUNCTION public.check_registered_student_address()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    affected_student_id UUID; BEGIN    IF TG_TABLE_NAME = 'students' THEN        PERFORM validate_registered_student_address(NEW.id);    ELSIF TG_TABLE_NAME = 'student_addresses' THEN        IF TG_OP = 'DELETE' THEN            PERFORM validate_registered_student_address(                OLD.student_id            );        ELSIF TG_OP = 'INSERT' THEN            PERFORM validate_registered_student_address(                NEW.student_id            );        ELSE            PERFORM validate_registered_student_address(                OLD.student_id            );            IF NEW.student_id <> OLD.student_id THEN                PERFORM validate_registered_student_address(                    NEW.student_id                );            END IF;        END IF;    END IF;    RETURN NULL;END;$function$


CREATE OR REPLACE FUNCTION public.validate_application_field_setting()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    v_core_required BOOLEAN; BEGIN    SELECT is_core_required    INTO v_core_required    FROM admission_application_fields    WHERE id = NEW.field_id;    IF NOT FOUND THEN        RAISE EXCEPTION 'Invalid application field';    END IF;    IF v_core_required       AND (NOT NEW.is_enabled OR NOT NEW.is_required) THEN        RAISE EXCEPTION 'Core-required fields must remain enabled and required';    END IF;    RETURN NEW; END; $function$


CREATE OR REPLACE FUNCTION public.validate_application_bonus_claim()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$DECLARE    v_app_setting UUID;    v_config_setting UUID;    v_enabled BOOLEAN;    v_max_marks INTEGER;BEGIN    SELECT admission_setting_id    INTO v_app_setting    FROM admission_applications    WHERE id = NEW.application_id;    SELECT admission_setting_id, is_enabled, bonus_marks    INTO v_config_setting, v_enabled, v_max_marks    FROM admission_bonus_config    WHERE id = NEW.bonus_config_id;    IF v_app_setting IS NULL OR v_config_setting IS NULL THEN        RAISE EXCEPTION 'Invalid application or bonus configuration';    END IF;    IF v_app_setting <> v_config_setting THEN        RAISE EXCEPTION 'Bonus configuration does not belong to this application';    END IF;    IF NOT v_enabled THEN        RAISE EXCEPTION 'Bonus category is not enabled';    END IF;    IF NEW.approved_bonus_marks > v_max_marks THEN        RAISE EXCEPTION 'Approved bonus marks exceed configured marks';    END IF;    RETURN NEW;END;$function$


CREATE OR REPLACE FUNCTION public.validate_payment_gateway_provider()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    v_provider_code VARCHAR(30); BEGIN    SELECT provider_code    INTO v_provider_code    FROM payment_gateway_configs    WHERE id = NEW.gateway_config_id;    IF NOT FOUND OR v_provider_code <> NEW.provider_code THEN        RAISE EXCEPTION 'Payment provider does not match gateway configuration';    END IF;    RETURN NEW;END; $function$


CREATE OR REPLACE FUNCTION public.validate_admission_exam_marks()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    v_app_setting UUID;    v_subject_setting UUID;    v_max_marks INTEGER; BEGIN    SELECT admission_setting_id    INTO v_app_setting    FROM admission_applications    WHERE id = NEW.application_id;    SELECT admission_setting_id, maximum_marks    INTO v_subject_setting, v_max_marks    FROM admission_subjects    WHERE id = NEW.admission_subject_id;    IF v_app_setting IS NULL OR v_subject_setting IS NULL THEN        RAISE EXCEPTION 'Invalid application or examination subject';    END IF;    IF v_app_setting <> v_subject_setting THEN        RAISE EXCEPTION 'Subject does not belong to this application';    END IF;    IF NEW.marks_obtained > v_max_marks THEN        RAISE EXCEPTION 'Marks exceed the subject maximum';    END IF;    RETURN NEW;END;$function$


CREATE OR REPLACE FUNCTION public.validate_admission_interview_marks()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ DECLARE    v_setting_id UUID;    v_status VARCHAR(20);    v_enabled BOOLEAN;    v_max_marks INTEGER; BEGIN    SELECT admission_setting_id, application_status    INTO v_setting_id, v_status    FROM admission_applications    WHERE id = NEW.application_id;    IF NOT FOUND OR v_status <> 'Submitted' THEN        RAISE EXCEPTION 'Interview marks require a submitted application';    END IF;    SELECT interview_enabled, interview_max_marks    INTO v_enabled, v_max_marks    FROM session_class_admission_settings    WHERE id = v_setting_id;    IF NOT v_enabled THEN        RAISE EXCEPTION 'Interview is not enabled for this class';    END IF;    IF NEW.marks_obtained > v_max_marks THEN        RAISE EXCEPTION 'Interview marks exceed configured maximum';    END IF;    RETURN NEW;END;$function$


CREATE OR REPLACE FUNCTION public.prevent_gateway_provider_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$BEGIN    IF NEW.provider_code IS DISTINCT FROM OLD.provider_code       AND (           EXISTS (SELECT 1 FROM admission_payment_attempts WHERE gateway_config_id = OLD.id)           OR EXISTS (SELECT 1 FROM payment_webhook_events WHERE gateway_config_id = OLD.id)       )    THEN        RAISE EXCEPTION 'Provider code cannot be changed after payment history exists';    END IF;    RETURN NEW;END;$function$


CREATE OR REPLACE FUNCTION public.prevent_completed_payment_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF OLD.payment_status <> 'Pending' THEN        RAISE EXCEPTION 'Completed payment attempts cannot be modified';    END IF;    RETURN NEW; END; $function$


CREATE OR REPLACE FUNCTION public.prevent_payment_attempt_delete()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    RAISE EXCEPTION 'Payment attempts cannot be deleted';END;$function$


CREATE OR REPLACE FUNCTION public.prevent_webhook_event_delete()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    RAISE EXCEPTION 'Payment webhook events cannot be deleted';END;$function$


CREATE OR REPLACE FUNCTION public.prevent_completed_webhook_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF OLD.processing_status IN ('Processed', 'Failed') THEN        RAISE EXCEPTION 'Completed webhook events cannot be modified';    END IF;    RETURN NEW;END;$function$


CREATE OR REPLACE FUNCTION public.validate_application_submission_addresses()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    IF NEW.application_status = 'Submitted' THEN        IF (            SELECT COUNT(*)            FROM application_addresses            WHERE application_id = NEW.id              AND address_type IN ('Correspondence', 'Permanent')              AND NULLIF(BTRIM(house_flat_street), '') IS NOT NULL              AND NULLIF(BTRIM(village_locality), '') IS NOT NULL              AND NULLIF(BTRIM(post_office), '') IS NOT NULL              AND NULLIF(BTRIM(district), '') IS NOT NULL              AND NULLIF(BTRIM(state), '') IS NOT NULL              AND pin_code ~ '^[0-9]{6}$'        ) <> 2 THEN            RAISE EXCEPTION                'Both complete Correspondence and Permanent addresses are required before submission';        END IF;    END IF;    RETURN NEW;END;$function$


CREATE OR REPLACE FUNCTION public.prevent_admission_audit_modification()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN    RAISE EXCEPTION 'Admission audit logs cannot be modified or deleted';END;$function$


CREATE TRIGGER set_students_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_guardians_updated_at BEFORE UPDATE ON public.guardians FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_student_guardians_updated_at BEFORE UPDATE ON public.student_guardians FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER check_active_primary_guardian BEFORE INSERT OR UPDATE OF is_primary, guardian_id ON public.student_guardians FOR EACH ROW EXECUTE FUNCTION prevent_inactive_primary_guardian();
CREATE TRIGGER check_primary_guardian_deactivation BEFORE UPDATE OF is_active ON public.guardians FOR EACH ROW EXECUTE FUNCTION prevent_primary_guardian_deactivation();
CREATE CONSTRAINT TRIGGER validate_student_guardian_registration AFTER INSERT OR UPDATE OF registration_status ON public.students DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_guardian();
CREATE CONSTRAINT TRIGGER validate_student_guardian_relationship AFTER INSERT OR DELETE OR UPDATE ON public.student_guardians DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_guardian();
CREATE CONSTRAINT TRIGGER validate_guardian_active_status AFTER UPDATE OF is_active ON public.guardians DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_guardian();
CREATE TRIGGER set_student_addresses_updated_at BEFORE UPDATE ON public.student_addresses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE CONSTRAINT TRIGGER validate_student_address_registration AFTER INSERT OR UPDATE OF registration_status ON public.students DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_address();
CREATE CONSTRAINT TRIGGER validate_student_address_changes AFTER INSERT OR DELETE OR UPDATE ON public.student_addresses DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_registered_student_address();
CREATE TRIGGER set_student_previous_school_updated_at BEFORE UPDATE ON public.student_previous_school FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_academic_sessions_updated_at BEFORE UPDATE ON public.academic_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_classes_updated_at BEFORE UPDATE ON public.classes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_session_class_admission_settings_updated_at BEFORE UPDATE ON public.session_class_admission_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_subjects_updated_at BEFORE UPDATE ON public.admission_subjects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_bonus_config_updated_at BEFORE UPDATE ON public.admission_bonus_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_document_checklist_updated_at BEFORE UPDATE ON public.admission_document_checklist FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_applicant_accounts_updated_at BEFORE UPDATE ON public.applicant_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_applicant_otp_updated_at BEFORE UPDATE ON public.applicant_otp_verifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_applicant_profiles_updated_at BEFORE UPDATE ON public.applicant_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_applicant_sessions_updated_at BEFORE UPDATE ON public.applicant_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_applications_updated_at BEFORE UPDATE ON public.admission_applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_addresses_updated_at BEFORE UPDATE ON public.application_addresses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_application_fields_updated_at BEFORE UPDATE ON public.admission_application_fields FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_field_settings_updated_at BEFORE UPDATE ON public.application_field_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_bonus_claims_updated_at BEFORE UPDATE ON public.application_bonus_claims FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_duplicate_reviews_updated_at BEFORE UPDATE ON public.application_duplicate_reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_validate_application_field_setting BEFORE INSERT OR UPDATE OF field_id, is_enabled, is_required ON public.application_field_settings FOR EACH ROW EXECUTE FUNCTION validate_application_field_setting();
CREATE TRIGGER trg_validate_application_bonus_claim BEFORE INSERT OR UPDATE OF application_id, bonus_config_id, verification_status, approved_bonus_marks ON public.application_bonus_claims FOR EACH ROW EXECUTE FUNCTION validate_application_bonus_claim();
CREATE TRIGGER trg_payment_gateway_configs_updated_at BEFORE UPDATE ON public.payment_gateway_configs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_payment_attempts_updated_at BEFORE UPDATE ON public.admission_payment_attempts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_payment_webhook_events_updated_at BEFORE UPDATE ON public.payment_webhook_events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_validate_payment_attempt_provider BEFORE INSERT OR UPDATE OF gateway_config_id, provider_code ON public.admission_payment_attempts FOR EACH ROW EXECUTE FUNCTION validate_payment_gateway_provider();
CREATE TRIGGER trg_validate_webhook_provider BEFORE INSERT OR UPDATE OF gateway_config_id, provider_code ON public.payment_webhook_events FOR EACH ROW EXECUTE FUNCTION validate_payment_gateway_provider();
CREATE TRIGGER trg_admission_exam_settings_updated_at BEFORE UPDATE ON public.admission_exam_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_number_sequences_updated_at BEFORE UPDATE ON public.admission_number_sequences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_validate_admission_exam_marks BEFORE INSERT OR UPDATE OF application_id, admission_subject_id, marks_obtained ON public.admission_exam_marks FOR EACH ROW EXECUTE FUNCTION validate_admission_exam_marks();
CREATE TRIGGER trg_admission_exam_marks_updated_at BEFORE UPDATE ON public.admission_exam_marks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_validate_admission_interview_marks BEFORE INSERT OR UPDATE OF application_id, marks_obtained ON public.admission_interview_marks FOR EACH ROW EXECUTE FUNCTION validate_admission_interview_marks();
CREATE TRIGGER trg_admission_interview_marks_updated_at BEFORE UPDATE ON public.admission_interview_marks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_admission_results_updated_at BEFORE UPDATE ON public.admission_results FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_application_transfers_updated_at BEFORE UPDATE ON public.admission_application_transfers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_prevent_gateway_provider_change BEFORE UPDATE OF provider_code ON public.payment_gateway_configs FOR EACH ROW EXECUTE FUNCTION prevent_gateway_provider_change();
CREATE TRIGGER trg_prevent_completed_payment_change BEFORE UPDATE ON public.admission_payment_attempts FOR EACH ROW EXECUTE FUNCTION prevent_completed_payment_change();
CREATE TRIGGER trg_prevent_payment_attempt_delete BEFORE DELETE ON public.admission_payment_attempts FOR EACH ROW EXECUTE FUNCTION prevent_payment_attempt_delete();
CREATE TRIGGER trg_prevent_webhook_event_delete BEFORE DELETE ON public.payment_webhook_events FOR EACH ROW EXECUTE FUNCTION prevent_webhook_event_delete();
CREATE TRIGGER trg_prevent_completed_webhook_change BEFORE UPDATE ON public.payment_webhook_events FOR EACH ROW EXECUTE FUNCTION prevent_completed_webhook_change();
CREATE TRIGGER trg_validate_application_submission_addresses BEFORE INSERT OR UPDATE OF application_status ON public.admission_applications FOR EACH ROW EXECUTE FUNCTION validate_application_submission_addresses();
CREATE TRIGGER trg_prevent_admission_audit_modification BEFORE DELETE OR UPDATE ON public.admission_audit_logs FOR EACH ROW EXECUTE FUNCTION prevent_admission_audit_modification();
