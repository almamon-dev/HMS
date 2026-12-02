<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Appointment\Infrastructure\Persistence\AppointmentModel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppointmentTicketTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
        $this->seed(\Database\Seeders\DoctorSeeder::class);
    }

    public function test_public_booking_generates_ticket_and_sequential_token(): void
    {
        $date = now()->addDays(3)->toDateString();

        $first = $this->postJson('/api/v1/appointments/book', [
            'patient_name' => 'Amina Khatun',
            'phone' => '+8801700112233',
            'gender' => 'Female',
            'age' => 31,
            'visit_type' => 'In-Person OPD',
            'branch_name' => 'Dhaka Main Campus',
            'department' => 'Cardiology',
            'doctor_name' => 'Dr. Nusrat Jahan',
            'appointment_date' => $date,
            'slot_time' => '10:00 AM',
            'notes' => 'Palpitations check',
        ]);

        $first->assertStatus(201)
            ->assertJsonPath('appointment.token_serial', 'TK-01')
            ->assertJsonPath('appointment.patient_name', 'Amina Khatun');

        $ticketNo = $first->json('appointment.ticket_no');
        $this->assertStringStartsWith('APT-', $ticketNo);

        // Second booking for same doctor & date gets TK-02
        $second = $this->postJson('/api/v1/appointments/book', [
            'patient_name' => 'Tariqul Islam',
            'phone' => '+8801700445566',
            'department' => 'Cardiology',
            'doctor_name' => 'Dr. Nusrat Jahan',
            'appointment_date' => $date,
            'slot_time' => '10:30 AM',
        ]);

        $second->assertStatus(201)
            ->assertJsonPath('appointment.token_serial', 'TK-02');

        // Duplicate slot for same doctor & date is rejected
        $duplicate = $this->postJson('/api/v1/appointments/book', [
            'patient_name' => 'Duplicate Patient',
            'phone' => '+8801700998877',
            'department' => 'Cardiology',
            'doctor_name' => 'Dr. Nusrat Jahan',
            'appointment_date' => $date,
            'slot_time' => '10:00 AM',
        ]);

        $duplicate->assertStatus(422);

        // Lookup by ticket_no works publicly
        $lookup = $this->getJson("/api/v1/appointments/ticket/{$ticketNo}");
        $lookup->assertStatus(200)
            ->assertJsonPath('appointment.ticket_no', $ticketNo)
            ->assertJsonPath('appointment.token_serial', 'TK-01');
    }

    public function test_booked_slots_endpoint_returns_taken_times(): void
    {
        $today = now()->toDateString();

        $res = $this->getJson('/api/v1/appointments/slots?doctor_name=' . urlencode('Prof. Dr. Tanvir Ahmed') . '&appointment_date=' . $today);
        $res->assertStatus(200)
            ->assertJsonFragment(['09:30 AM'])
            ->assertJsonFragment(['10:00 AM']);
    }

    public function test_authenticated_doctor_and_superadmin_can_list_and_update_status(): void
    {
        $doctor = User::where('email', 'doctor@hospital.local')->firstOrFail();
        $token = $doctor->createToken('test-doctor')->plainTextToken;

        $list = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/v1/doctor/appointments');

        $list->assertStatus(200)
            ->assertJsonStructure(['appointments', 'summary']);

        $firstId = $list->json('appointments.0.id');
        $this->assertNotNull($firstId);

        $update = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->patchJson("/api/v1/appointments/{$firstId}/status", [
                'status' => 'Completed',
            ]);

        $update->assertStatus(200)
            ->assertJsonPath('appointment.status', 'Completed');
    }

    public function test_call_next_persists_the_current_doctors_queue_and_rejects_a_stale_token(): void
    {
        $doctor = User::where('email', 'doctor@hospital.local')->firstOrFail();
        $this->actingAs($doctor, 'sanctum');
        $waiting = AppointmentModel::where('doctor_staff_id', 'DOC-CARD-01')->where('status', 'Waiting')->firstOrFail();
        $current = AppointmentModel::where('doctor_staff_id', 'DOC-CARD-01')->where('status', 'In Chamber')->firstOrFail();
        foreach ([$waiting, $current] as $appointment) {
            $appointment->update(['appointment_date' => now('Asia/Dhaka')->toDateString()]);
        }
        $this->getJson('/api/v1/doctor/appointments')->assertOk()->assertJsonPath('doctor.staff_id', 'DOC-CARD-01')
            ->assertJsonMissing(['doctor_staff_id' => 'DOC-NEUR-02']);
        $this->postJson('/api/v1/doctor/queue/call-next', ['next_id' => $waiting->id])->assertOk();
        $this->assertSame('In Chamber', $waiting->fresh()->status);
        $this->assertSame('Completed', $current->fresh()->status);
        $this->postJson('/api/v1/doctor/queue/call-next', ['next_id' => $waiting->id])->assertConflict();
    }

    public function test_patient_portal_lists_own_appointments_and_creates_ticket(): void
    {
        $patient = User::where('email', 'patient@hospital.local')->firstOrFail();
        $token = $patient->createToken('test-patient')->plainTextToken;

        $create = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/v1/appointments', [
                'patient_name' => $patient->name,
                'phone' => $patient->phone ?? '+8801711-000101',
                'department' => 'Medicine',
                'doctor_name' => 'Dr. Mahbubur Rahman',
                'appointment_date' => now()->addDays(5)->toDateString(),
                'slot_time' => '05:00 PM',
                'visit_type' => 'In-Person OPD',
            ]);

        $create->assertStatus(201);

        $list = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/v1/patient/appointments');

        $list->assertStatus(200);
        $this->assertGreaterThanOrEqual(2, count($list->json('appointments')));
        $this->assertSame(
            $patient->id,
            AppointmentModel::where('ticket_no', $create->json('appointment.ticket_no'))->value('patient_user_id')
        );
    }
}

