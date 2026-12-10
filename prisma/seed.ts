import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.SEED_DATABASE_URL;

if (!connectionString) {
  throw new Error("SEED_DATABASE_URL is not configured");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const systemRoles = [
  {
    role_code: "SUPER_ADMIN",
    role_name: "Super Admin",
    description:
      "Protected system administrator with unrestricted application authority.",
    is_system: true,
  },
  {
    role_code: "SCHOOL_ADMIN",
    role_name: "School Admin",
    description: "Built-in school administrator with configurable permissions.",
    is_system: true,
  },
];

const permissions = [
  // Dashboard
  ["dashboard.view", "View Dashboard", "dashboard", true],

  // Administrator Users
  // Administrator Users
  ["admin_users.view", "View Administrators", "admin_users", false],
  ["admin_users.create", "Create Administrators", "admin_users", false],
  ["admin_users.update", "Update Administrators", "admin_users", false],
  ["admin_users.deactivate", "Deactivate Administrators", "admin_users", false],
  ["admin_users.activate", "Reactivate Administrators", "admin_users", false],
  [
    "admin_users.assign_roles",
    "Assign Roles to Administrators",
    "admin_users",
    false,
  ],
  [
    "admin_users.remove_roles",
    "Remove Roles from Administrators",
    "admin_users",
    false,
  ],
  [
    "admin_users.reset_password",
    "Reset Administrator Password",
    "admin_users",
    false,
  ],

  // Roles
  ["roles.view", "View Roles", "roles", true],
  ["roles.create", "Create Roles", "roles", false],
  ["roles.update", "Update Roles", "roles", false],
  ["roles.deactivate", "Deactivate Roles", "roles", false],
  ["roles.assign_permissions", "Assign Permissions to Roles", "roles", false],

  // Classes
  ["classes.view", "View Classes", "classes", true],
  ["classes.create", "Create Classes", "classes", true],
  ["classes.update", "Update Classes", "classes", true],
  ["classes.change_status", "Change Class Status", "classes", true],
  ["subjects.view", "View Subjects", "subjects", true],
  ["subjects.create", "Create Subjects", "subjects", true],
  ["subjects.update", "Update Subjects", "subjects", true],
  ["subjects.change_status", "Change Subject Status", "subjects", true],
  // Examination Types
  [
    "examination_types.view",
    "View Examination Types",
    "examination_types",
    true,
  ],
  [
    "examination_types.create",
    "Create Examination Types",
    "examination_types",
    true,
  ],
  [
    "examination_types.update",
    "Update Examination Types",
    "examination_types",
    true,
  ],
  [
    "examination_types.change_status",
    "Change Examination Type Status",
    "examination_types",
    true,
  ],

  // Examinations
  ["examinations.view", "View Examinations", "examinations", true],
  ["examinations.create", "Create Examinations", "examinations", true],
  ["examinations.update", "Update Examinations", "examinations", true],
  [
    "examinations.change_status",
    "Change Examination Status",
    "examinations",
    true,
  ],
  // Examination Classes
  [
    "examination_classes.view",
    "View Examination Classes",
    "examination_classes",
    true,
  ],
  [
    "examination_classes.create",
    "Add Examination Classes",
    "examination_classes",
    true,
  ],
  [
    "examination_classes.delete",
    "Remove Examination Classes",
    "examination_classes",
    true,
  ],
  // Examination Subjects
  [
    "examination_subjects.view",
    "View Examination Subjects",
    "examination_subjects",
    true,
  ],
  [
    "examination_subjects.create",
    "Add Examination Subjects",
    "examination_subjects",
    true,
  ],
  [
    "examination_subjects.delete",
    "Remove Examination Subjects",
    "examination_subjects",
    true,
  ],
  // Examination Components
  [
    "examination_components.view",
    "View Examination Components",
    "examination_components",
    true,
  ],
  [
    "examination_components.create",
    "Add Examination Components",
    "examination_components",
    true,
  ],
  [
    "examination_components.update",
    "Update Examination Components",
    "examination_components",
    true,
  ],
  [
    "examination_components.delete",
    "Remove Examination Components",
    "examination_components",
    true,
  ],

  // Examination Timetable
  [
    "examination_timetable.view",
    "View Examination Timetable",
    "examination_timetable",
    true,
  ],
  [
    "examination_timetable.create",
    "Create Examination Timetable",
    "examination_timetable",
    true,
  ],
  [
    "examination_timetable.reschedule",
    "Reschedule Examination Timetable",
    "examination_timetable",
    true,
  ],

  // Class Subjects
  ["class_subjects.view", "View Class Subjects", "class_subjects", true],
  ["class_subjects.create", "Create Class Subjects", "class_subjects", true],
  ["class_subjects.update", "Update Class Subjects", "class_subjects", true],
  [
    "class_subjects.change_status",
    "Change Class Subject Status",
    "class_subjects",
    true,
  ],

  // Class Subject Components
  [
    "class_subject_components.view",
    "View Class Subject Components",
    "class_subject_components",
    true,
  ],
  [
    "class_subject_components.create",
    "Create Class Subject Components",
    "class_subject_components",
    true,
  ],
  [
    "class_subject_components.update",
    "Update Class Subject Components",
    "class_subject_components",
    true,
  ],
  [
    "class_subject_components.change_status",
    "Change Class Subject Component Status",
    "class_subject_components",
    true,
  ],

  // Sections
  ["sections.view", "View Sections", "sections", true],
  ["sections.create", "Create Sections", "sections", true],
  ["sections.update", "Update Sections", "sections", true],
  ["sections.change_status", "Change Section Status", "sections", true],
  // Student Enrollments
  [
    "student_enrollments.view",
    "View Student Enrollments",
    "student_enrollments",
    true,
  ],
  [
    "student_enrollments.create",
    "Create Student Enrollments",
    "student_enrollments",
    true,
  ],
  [
    "student_enrollments.update",
    "Update Student Enrollments",
    "student_enrollments",
    true,
  ],
  // Student Subjects
  ["student_subjects.view", "View Student Subjects", "student_subjects", true],
  [
    "student_subjects.create",
    "Assign Student Subjects",
    "student_subjects",
    true,
  ],
  [
    "student_subjects.delete",
    "Remove Student Subjects",
    "student_subjects",
    true,
  ],
  // Students
  // Students
  ["students.view", "View Students", "students", true],
  ["students.create", "Create Students", "students", true],
  ["students.update", "Update Students", "students", true],
  ["students.deactivate", "Deactivate Students", "students", true],
  ["students.register", "Mark Students as Fully Registered", "students", true],
  ["students.restore", "Restore Students", "students", true],

  // Guardians
  ["guardians.view", "View Guardians", "guardians", true],
  ["guardians.create", "Create Guardians", "guardians", true],
  ["guardians.update", "Update Guardians", "guardians", true],
  ["guardians.deactivate", "Deactivate Guardians", "guardians", true],
  ["guardians.restore", "Restore Guardians", "guardians", true],
  // Student Documents
  [
    "student_documents.view",
    "View Student Documents",
    "student_documents",
    true,
  ],
  [
    "student_documents.upload",
    "Upload Student Documents",
    "student_documents",
    true,
  ],
  [
    "student_documents.replace",
    "Replace Student Documents",
    "student_documents",
    true,
  ],
  [
    "student_documents.delete",
    "Delete Student Documents",
    "student_documents",
    true,
  ],

  // School Profile
  ["school_profile.view", "View School Profile", "school_profile", false],
  ["school_profile.create", "Create School Profile", "school_profile", false],
  ["school_profile.update", "Update School Profile", "school_profile", false],
  // Admissions
  ["admissions.view", "View Admissions", "admissions", true],
  ["admissions.review", "Review Applications", "admissions", true],
  ["admissions.approve", "Approve Applications", "admissions", true],
  ["admissions.reject", "Reject Applications", "admissions", true],

  // Academics
  ["academics.view", "View Academic Information", "academics", true],
  ["academics.manage", "Manage Academics", "academics", true],

  // Academic Sessions
  [
    "academic_sessions.view",
    "View Academic Sessions",
    "academic_sessions",
    false,
  ],
  [
    "academic_sessions.create",
    "Create Academic Sessions",
    "academic_sessions",
    false,
  ],
  [
    "academic_sessions.update",
    "Update Academic Sessions",
    "academic_sessions",
    false,
  ],
  [
    "academic_sessions.change_status",
    "Change Academic Session Status",
    "academic_sessions",
    false,
  ],
  // Attendance
  ["attendance.view", "View Attendance", "attendance", true],
  ["attendance.mark", "Mark Attendance", "attendance", true],
  ["attendance.update", "Update Attendance", "attendance", true],

  // Fees
  ["fees.view", "View Fees", "fees", true],
  ["fees.collect", "Collect Fees", "fees", true],
  ["fees.manage", "Manage Fee Configuration", "fees", true],

  // Examinations
  ["examinations.view", "View Examinations", "examinations", true],
  ["examinations.manage", "Manage Examinations", "examinations", true],
  ["examinations.publish_results", "Publish Results", "examinations", true],

  // Reports
  ["reports.view", "View Reports", "reports", true],
  ["reports.export", "Export Reports", "reports", true],

  // Settings
  ["settings.view", "View Settings", "settings", false],
  ["settings.manage", "Manage Settings", "settings", false],

  // Audit Logs
  ["audit_logs.view", "View Audit Logs", "audit_logs", false],
] as const;

async function main() {
  await prisma.$transaction(async (tx) => {
    for (const role of systemRoles) {
      await tx.admin_roles.upsert({
        where: { role_code: role.role_code },
        update: {
          role_name: role.role_name,
          description: role.description,
          is_system: true,
          is_active: true,
        },
        create: {
          ...role,
          is_active: true,
        },
      });
    }

    for (const [
      permission_code,
      permission_name,
      module_code,
      is_assignable_by_school_admin,
    ] of permissions) {
      await tx.admin_permissions.upsert({
        where: { permission_code },
        update: {
          permission_name,
          module_code,
          is_system: true,
          is_assignable_by_school_admin,
          is_active: true,
        },
        create: {
          permission_code,
          permission_name,
          module_code,
          description: permission_name,
          is_system: true,
          is_assignable_by_school_admin,
          is_active: true,
        },
      });
    }

    const schoolAdminRole = await tx.admin_roles.findUniqueOrThrow({
      where: { role_code: "SCHOOL_ADMIN" },
      select: { id: true },
    });

    const academicSessionPermissions = await tx.admin_permissions.findMany({
      where: {
        permission_code: {
          in: [
            "academic_sessions.view",
            "academic_sessions.create",
            "academic_sessions.update",
            "academic_sessions.change_status",
          ],
        },
        is_active: true,
      },
      select: { id: true },
    });

    if (academicSessionPermissions.length !== 4) {
      throw new Error("Academic Sessions permissions are incomplete");
    }
    const studentDocumentPermissions = await tx.admin_permissions.findMany({
      where: {
        permission_code: {
          in: [
            "student_documents.view",
            "student_documents.upload",
            "student_documents.replace",
            "student_documents.delete",
          ],
        },
        is_active: true,
      },
      select: { id: true },
    });

    if (studentDocumentPermissions.length !== 4) {
      throw new Error("Student Documents permissions are incomplete");
    }

    const classPermissions = await tx.admin_permissions.findMany({
      where: {
        permission_code: {
          in: [
            "classes.view",
            "classes.create",
            "classes.update",
            "classes.change_status",
          ],
        },
        is_active: true,
      },
      select: { id: true },
    });

    const subjectPermissions = await tx.admin_permissions.findMany({
      where: {
        permission_code: {
          in: [
            "subjects.view",
            "subjects.create",
            "subjects.update",
            "subjects.change_status",
            "class_subjects.view",
            "class_subjects.create",
            "class_subjects.update",
            "class_subjects.change_status",
            "class_subject_components.view",
            "class_subject_components.create",
            "class_subject_components.update",
            "class_subject_components.change_status",
            "examination_types.view",
            "examination_types.create",
            "examination_types.update",
            "examination_types.change_status",
            "examinations.view",
            "examinations.create",
            "examinations.update",
            "examinations.change_status",
            "examination_classes.view",
            "examination_classes.create",
            "examination_classes.delete",
            "examination_subjects.view",
            "examination_subjects.create",
            "examination_subjects.delete",
            "examination_components.view",
            "examination_components.create",
            "examination_components.update",
            "examination_components.delete",
            "examination_timetable.view",
            "examination_timetable.create",
            "examination_timetable.reschedule",
          ],
        },
        is_active: true,
      },
      select: { id: true },
    });

    if (subjectPermissions.length !== 33) {
      throw new Error("Academic and examination permissions are incomplete");
    }
    await tx.admin_role_permissions.createMany({
      data: subjectPermissions.map((permission) => ({
        admin_role_id: schoolAdminRole.id,
        admin_permission_id: permission.id,
      })),
      skipDuplicates: true,
    });
    if (classPermissions.length !== 4) {
      throw new Error("Classes permissions are incomplete");
    }

    const sectionPermissions = await tx.admin_permissions.findMany({
      where: {
        permission_code: {
          in: [
            "sections.view",
            "sections.create",
            "sections.update",
            "sections.change_status",
          ],
        },
        is_active: true,
      },
      select: { id: true },
    });

    if (sectionPermissions.length !== 4) {
      throw new Error("Sections permissions are incomplete");
    }
    await tx.admin_role_permissions.createMany({
      data: classPermissions.map((permission) => ({
        admin_role_id: schoolAdminRole.id,
        admin_permission_id: permission.id,
      })),
      skipDuplicates: true,
    });

    const schoolProfilePermissions = await tx.admin_permissions.findMany({
      where: {
        permission_code: {
          in: [
            "school_profile.view",
            "school_profile.create",
            "school_profile.update",
          ],
        },
        is_active: true,
      },
      select: { id: true },
    });

    if (schoolProfilePermissions.length !== 3) {
      throw new Error("School Profile permissions are incomplete");
    }

    await tx.admin_role_permissions.createMany({
      data: schoolProfilePermissions.map((permission) => ({
        admin_role_id: schoolAdminRole.id,
        admin_permission_id: permission.id,
      })),
      skipDuplicates: true,
    });

    await tx.admin_role_permissions.createMany({
      data: sectionPermissions.map((permission) => ({
        admin_role_id: schoolAdminRole.id,
        admin_permission_id: permission.id,
      })),
      skipDuplicates: true,
    });

    const studentRegistrationPermission = await tx.admin_permissions.findMany({
      where: {
        permission_code: "students.register",
        is_active: true,
      },
      select: { id: true },
    });

    if (studentRegistrationPermission.length !== 1) {
      throw new Error("Student Registration permission is incomplete");
    }

    await tx.admin_role_permissions.createMany({
      data: studentRegistrationPermission.map((permission) => ({
        admin_role_id: schoolAdminRole.id,
        admin_permission_id: permission.id,
      })),
      skipDuplicates: true,
    });

    const studentEnrollmentPermissions = await tx.admin_permissions.findMany({
      where: {
        permission_code: {
          in: [
            "student_enrollments.view",
            "student_enrollments.create",
            "student_enrollments.update",
          ],
        },
        is_active: true,
      },
      select: { id: true },
    });

    if (studentEnrollmentPermissions.length !== 3) {
      throw new Error("Student Enrollment permissions are incomplete");
    }

    await tx.admin_role_permissions.createMany({
      data: studentEnrollmentPermissions.map((permission) => ({
        admin_role_id: schoolAdminRole.id,
        admin_permission_id: permission.id,
      })),
      skipDuplicates: true,
    });
    const studentSubjectPermissions = await tx.admin_permissions.findMany({
      where: {
        permission_code: {
          in: [
            "student_subjects.view",
            "student_subjects.create",
            "student_subjects.delete",
          ],
        },
        is_active: true,
      },
      select: { id: true },
    });

    if (studentSubjectPermissions.length !== 3) {
      throw new Error("Student Subject permissions are incomplete");
    }

    await tx.admin_role_permissions.createMany({
      data: studentSubjectPermissions.map((permission) => ({
        admin_role_id: schoolAdminRole.id,
        admin_permission_id: permission.id,
      })),
      skipDuplicates: true,
    });
  });

  console.log("System roles seeded:", systemRoles.length);
  console.log("System permissions seeded:", permissions.length);
  console.log("Seed completed successfully.");
}

try {
  await main();
} catch (error) {
  console.error("Seed failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
