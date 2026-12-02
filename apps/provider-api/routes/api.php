<?php

use App\Modules\Appointment\Interfaces\Http\AppointmentController;
use App\Modules\Billing\Interfaces\Http\BillingController;
use App\Modules\FrontWebsite\Interfaces\Http\FrontWebsiteController;
use App\Modules\Identity\Interfaces\Http\IdentityController;
use App\Modules\Ipd\Interfaces\Http\IpdController;
use App\Modules\Notification\Interfaces\Http\NotificationController;
use App\Modules\Opd\Interfaces\Http\OpdController;
use App\Modules\Pathology\Interfaces\Http\PathologyController;
use App\Modules\Patient\Interfaces\Http\PatientController;
use App\Modules\Pharmacy\Interfaces\Http\PharmacyAuditLogController;
use App\Modules\Pharmacy\Interfaces\Http\PharmacyController;
use App\Modules\Pharmacy\Interfaces\Http\PharmacyPermissionController;
use App\Modules\Pharmacy\Interfaces\Http\PharmacyRoleController;
use App\Modules\Pharmacy\Interfaces\Http\PharmacyStaffController;
use App\Modules\Radiology\Interfaces\Http\RadiologyController;
use App\Modules\Staff\Interfaces\Http\DoctorController;
use App\Modules\Staff\Interfaces\Http\StaffController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->group(function () {
    // Authentication Endpoints
    Route::get('/auth/demo-credentials', [IdentityController::class, 'demoCredentials']);
    Route::post('/auth/login', [IdentityController::class, 'login']);

    Route::post('/auth/logout', [IdentityController::class, 'logout'])->middleware('auth:sanctum');
    Route::middleware(['auth:sanctum', 'can:active-doctor-profile'])->group(function () {
        Route::get('/auth/me', [IdentityController::class, 'me']);

        // Doctor Workstation Endpoints
        Route::prefix('doctor')->middleware('can:doctor-workstation')->group(function () {
            Route::get('/dashboard', [OpdController::class, 'status']);
            Route::get('/appointments', [AppointmentController::class, 'doctorIndex']);
            Route::get('/patients', [PatientController::class, 'status']);
            Route::post('/queue/call-next', [AppointmentController::class, 'callNext']);
            Route::get('/queue', [OpdController::class, 'status']);
            Route::get('/consultations', [OpdController::class, 'doctorIndex']);
            Route::post('/consultations', [OpdController::class, 'doctorStore']);
            Route::delete('/consultations/{id}', [OpdController::class, 'doctorDestroy']);
            Route::get('/prescriptions', [OpdController::class, 'doctorPrescriptionsIndex']);
            Route::post('/prescriptions', [OpdController::class, 'doctorPrescriptionsStore']);
            Route::delete('/prescriptions/{id}', [OpdController::class, 'doctorPrescriptionsDestroy']);
            Route::get('/lab-investigations', [PathologyController::class, 'status']);
            Route::get('/radiology-results', [RadiologyController::class, 'status']);
            Route::get('/schedules', [DoctorController::class, 'mySchedules']);
            Route::post('/schedules', [DoctorController::class, 'storeSchedule']);
            Route::patch('/schedules/{id}', [DoctorController::class, 'updateSchedule']);
            Route::delete('/schedules/{id}', [DoctorController::class, 'destroySchedule']);
            Route::get('/schedule', [StaffController::class, 'status']);
            Route::get('/reports', [OpdController::class, 'status']);
        });

        // Patient Portal Appointments
        Route::get('/patient/appointments', [AppointmentController::class, 'patientIndex']);

        // Shared Appointments & Queue Ticket Endpoints
        Route::prefix('appointments')->group(function () {
            Route::get('/', [AppointmentController::class, 'index']);
            Route::post('/', [AppointmentController::class, 'store']);
            Route::patch('/{id}/status', [AppointmentController::class, 'updateStatus']);
            Route::patch('/{id}/precheck', [AppointmentController::class, 'updateStatus']);
            Route::delete('/{id}', [AppointmentController::class, 'destroy']);
        });

        // Dynamic Doctors & Doctor Accounts Management
        Route::prefix('doctors')->middleware('can:review-doctors')->group(function () {
            Route::get('/', [DoctorController::class, 'index']);
            Route::post('/', [DoctorController::class, 'store'])->middleware('can:manage-doctors');
            Route::get('/{id}/documents/{kind}', [DoctorController::class, 'document'])
                ->whereIn('kind', ['bmdc_certificate', 'degree_certificate']);
            Route::post('/{id}/verify', [DoctorController::class, 'verify']);
            Route::post('/{id}/reject', [DoctorController::class, 'reject']);
            Route::patch('/{id}', [DoctorController::class, 'update'])->middleware('can:manage-doctors');
            Route::delete('/{id}', [DoctorController::class, 'destroy'])->middleware('can:manage-doctors');
        });

        // Pharmacist Workstation & Multi-Branch SCM Endpoints
        Route::prefix('pharmacy')->group(function () {
            Route::get('/dashboard', [PharmacyController::class, 'status']);
            Route::get('/pos/items', [PharmacyController::class, 'status']);
            Route::post('/pos/checkout', [PharmacyController::class, 'status']);
            Route::get('/dispense-queue', [PharmacyController::class, 'status']);
            Route::post('/dispense', [PharmacyController::class, 'status']);
            Route::get('/inventory', [PharmacyController::class, 'status']);
            Route::get('/batches', [PharmacyController::class, 'status']);
            Route::get('/ward-indents', [PharmacyController::class, 'status']);
            Route::get('/transfers', [PharmacyController::class, 'status']);
            Route::post('/transfers', [PharmacyController::class, 'status']);
            Route::get('/purchases', [PharmacyController::class, 'status']);
            Route::post('/purchases', [PharmacyController::class, 'status']);
            Route::post('/purchases/{id}/approve', [PharmacyController::class, 'approvePurchaseOrder'])
                ->middleware('pharmacy.permission:purchases.approve');
            Route::get('/suppliers', [PharmacyController::class, 'getSuppliers']);
            Route::post('/suppliers', [PharmacyController::class, 'storeSupplier'])
                ->middleware('pharmacy.permission:purchases.create');
            Route::get('/returns', [PharmacyController::class, 'status']);
            Route::get('/narcotics-register', [PharmacyController::class, 'status']);
            Route::get('/reports', [PharmacyController::class, 'status']);

            // Pharmacy Staff Management & RBAC Endpoints
            Route::prefix('staff')->group(function () {
                Route::get('/', [PharmacyStaffController::class, 'index'])
                    ->middleware('pharmacy.permission:staff.view');
                Route::post('/', [PharmacyStaffController::class, 'store'])
                    ->middleware('pharmacy.permission:staff.create');
                Route::get('/branches', [PharmacyStaffController::class, 'branches']);
                Route::get('/{id}', [PharmacyStaffController::class, 'show'])
                    ->middleware('pharmacy.permission:staff.view');
                Route::put('/{id}', [PharmacyStaffController::class, 'update'])
                    ->middleware('pharmacy.permission:staff.update');
                Route::patch('/{id}/status', [PharmacyStaffController::class, 'toggleStatus'])
                    ->middleware('pharmacy.permission:staff.deactivate');
                Route::post('/{id}/reset-password', [PharmacyStaffController::class, 'resetPassword'])
                    ->middleware('pharmacy.permission:staff.update');
            });

            // Roles Management Endpoints
            Route::prefix('roles')->group(function () {
                Route::get('/', [PharmacyRoleController::class, 'index'])
                    ->middleware('pharmacy.permission:staff.view');
                Route::post('/', [PharmacyRoleController::class, 'store'])
                    ->middleware('pharmacy.permission:permissions.manage');
                Route::get('/{id}', [PharmacyRoleController::class, 'show'])
                    ->middleware('pharmacy.permission:staff.view');
                Route::put('/{id}', [PharmacyRoleController::class, 'update'])
                    ->middleware('pharmacy.permission:permissions.manage');
                Route::delete('/{id}', [PharmacyRoleController::class, 'destroy'])
                    ->middleware('pharmacy.permission:permissions.manage');
            });

            // Granular Permissions Endpoints
            Route::prefix('permissions')->group(function () {
                Route::get('/', [PharmacyPermissionController::class, 'index']);
                Route::get('/my-permissions', [PharmacyPermissionController::class, 'myPermissions']);
            });

            // Pharmacy Audit Logs Endpoint
            Route::get('/audit-logs', [PharmacyAuditLogController::class, 'index'])
                ->middleware('pharmacy.permission:staff.view');
        });
    });

    // Public Doctor Directory & Self-Registration
    Route::get('/doctors/public', [DoctorController::class, 'publicList']);
    Route::post('/doctors/register', [DoctorController::class, 'publicRegister']);

    // Public Appointment Booking & Ticket Lookup Endpoints
    Route::prefix('appointments')->group(function () {
        Route::get('/slots', [AppointmentController::class, 'bookedSlots']);
        Route::post('/book', [AppointmentController::class, 'bookPublic']);
        Route::get('/lookup', [AppointmentController::class, 'lookupTicket']);
        Route::get('/ticket/{ticketNo}', [AppointmentController::class, 'lookupTicket']);
    });

    Route::get('/identity/status', [IdentityController::class, 'status']);
    Route::get('/staff/status', [StaffController::class, 'status']);
    Route::get('/patient/status', [PatientController::class, 'status']);
    Route::get('/appointment/status', [AppointmentController::class, 'status']);
    Route::get('/opd/status', [OpdController::class, 'status']);
    Route::get('/ipd/status', [IpdController::class, 'status']);
    Route::get('/pharmacy/status', [PharmacyController::class, 'status']);
    Route::get('/pathology/status', [PathologyController::class, 'status']);
    Route::get('/radiology/status', [RadiologyController::class, 'status']);
    Route::get('/billing/status', [BillingController::class, 'status']);
    Route::get('/notification/status', [NotificationController::class, 'status']);
    Route::get('/front-website/status', [FrontWebsiteController::class, 'status']);
});
